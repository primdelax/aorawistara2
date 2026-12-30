// ================================================
// Lapisan database PostgreSQL (Supabase) untuk Aora Wistara
// -----------------------------------------------
// File ini menggantikan koneksi mysql2 lama. Supaya controller yang
// sudah ada tidak perlu ditulis ulang, antarmukanya dibuat semirip
// mungkin dengan mysql2/promise:
//
//   const [rows]   = await pool.query("SELECT ... WHERE id = ?", [id]);
//   const [result] = await pool.query("INSERT INTO ... VALUES (?, ?)", [...]);
//   result.insertId     -> id baris baru (dari RETURNING id)
//   result.affectedRows -> jumlah baris terpengaruh (rowCount pg)
//
// Placeholder "?" diterjemahkan otomatis menjadi $1, $2, ... termasuk:
//   - WHERE id IN (?)        dengan parameter array nilai
//   - INSERT ... VALUES ?    dengan parameter array-of-array (bulk insert)
//
// Koneksi membaca DATABASE_URL dari environment. Di Supabase gunakan
// connection string mode "Transaction pooler" (tombol Connect di dashboard).
// Nilai DATABASE_URL adalah rahasia: jangan ditulis di kode/chat.
// ================================================

require("dotenv").config();
const { Pool, types } = require("pg");

// PostgreSQL mengembalikan BIGINT (int8, termasuk semua kolom id di Supabase)
// sebagai string. Ubah menjadi number agar respons JSON sama seperti MySQL.
types.setTypeParser(20, (value) => parseInt(value, 10));

const connectionString = process.env.DATABASE_URL;

const needsSsl =
  !!connectionString &&
  (connectionString.includes("supabase.co") ||
    connectionString.includes("supabase.com") ||
    /sslmode=(require|verify-ca|verify-full)/.test(connectionString));

const pgPool = new Pool({
  connectionString,
  // Di Vercel (serverless) tiap instance cukup memegang sedikit koneksi;
  // penampung koneksi sesungguhnya adalah pooler Supabase.
  max: parseInt(process.env.PG_POOL_MAX, 10) || (process.env.VERCEL ? 3 : 10),
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

pgPool.on("error", (err) => {
  // Error pada client idle tidak boleh mematikan proses/function.
  console.error("PostgreSQL pool error:", err.message);
});

/**
 * Terjemahkan placeholder "?" ala MySQL menjadi $1, $2, ... ala PostgreSQL.
 * Tanda "?" di dalam string literal ('...') tidak disentuh.
 */
const translateQuery = (sql, params = []) => {
  const values = [];
  let text = "";
  let paramIndex = 0;
  let inString = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];

    if (ch === "'") {
      // '' di dalam string adalah escape tanda kutip, bukan akhir string.
      if (inString && sql[i + 1] === "'") {
        text += "''";
        i++;
        continue;
      }
      inString = !inString;
      text += ch;
      continue;
    }

    if (ch === "?" && !inString) {
      const param = params[paramIndex++];

      if (Array.isArray(param) && param.length > 0 && param.every(Array.isArray)) {
        // Bulk insert: VALUES ? dengan [[a, b], [c, d]]
        const rowsSql = param.map((row) => {
          const placeholders = row.map((value) => {
            values.push(value);
            return `$${values.length}`;
          });
          return `(${placeholders.join(", ")})`;
        });
        text += rowsSql.join(", ");
      } else if (Array.isArray(param)) {
        // Daftar nilai: IN (?) dengan [1, 2, 3] -> IN ($1, $2, $3)
        // Array kosong diganti NULL agar query tetap valid dan tidak
        // mengembalikan baris apa pun.
        const list = param.length > 0 ? param : [null];
        const placeholders = list.map((value) => {
          values.push(value);
          return `$${values.length}`;
        });
        text += placeholders.join(", ");
      } else {
        values.push(param === undefined ? null : param);
        text += `$${values.length}`;
      }
      continue;
    }

    text += ch;
  }

  return { text, values };
};

const isInsert = (sql) => /^\s*insert\s/i.test(sql);
const hasReturning = (sql) => /\breturning\b/i.test(sql);

/**
 * Jalankan query dan kembalikan hasil dengan pola mysql2:
 * - SELECT            -> [rows]
 * - INSERT/UPDATE/DEL -> [{ insertId, affectedRows }]
 * Semua tabel Aora punya kolom id, jadi INSERT otomatis ditambah
 * RETURNING id untuk mengisi insertId.
 */
const runQuery = async (executor, sql, params = []) => {
  let { text, values } = translateQuery(sql, params);

  if (isInsert(text) && !hasReturning(text)) {
    text = `${text.replace(/;\s*$/, "")} RETURNING id`;
  }

  const result = await executor.query(text, values);

  if (result.command === "SELECT" || result.command === "WITH") {
    return [result.rows];
  }

  return [
    {
      insertId:
        result.rows && result.rows[0] && result.rows[0].id !== undefined
          ? result.rows[0].id
          : null,
      affectedRows: result.rowCount,
      rowCount: result.rowCount,
    },
  ];
};

const pool = {
  query: (sql, params) => runQuery(pgPool, sql, params),
  execute: (sql, params) => runQuery(pgPool, sql, params),

  // Padanan mysql2 getConnection() untuk transaksi.
  getConnection: async () => {
    const client = await pgPool.connect();
    return {
      query: (sql, params) => runQuery(client, sql, params),
      execute: (sql, params) => runQuery(client, sql, params),
      beginTransaction: () => client.query("BEGIN"),
      commit: () => client.query("COMMIT"),
      rollback: () => client.query("ROLLBACK"),
      release: () => client.release(),
    };
  },

  end: () => pgPool.end(),
};

const connectDB = async () => {
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL belum diisi. Isi environment variable DATABASE_URL dengan connection string Supabase (mode Transaction pooler)."
    );
  }
  await pgPool.query("SELECT 1");
  console.log("PostgreSQL Connected (Supabase)");
};

module.exports = { pool, connectDB, pgPool, translateQuery };
