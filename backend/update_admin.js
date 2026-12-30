// ================================================
// Reset / buat akun admin di PostgreSQL (Supabase).
//
// Password TIDAK ditulis di kode. Isi environment variable
// SEED_ADMIN_PASSWORD dengan password admin yang baru, lalu jalankan:
//   node update_admin.js
// Jangan mengirim nilai SEED_ADMIN_PASSWORD ke chat mana pun.
// ================================================

require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool } = require("./config/database");

async function run() {
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.error(
      "SEED_ADMIN_PASSWORD belum diisi. Isi environment variable itu dengan password admin baru, lalu jalankan lagi."
    );
    process.exit(1);
  }

  try {
    const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);

    // Cek apakah ada admin
    const [users] = await pool.query("SELECT * FROM users WHERE role = 'admin'");

    if (users.length > 0) {
      // Update password semua akun admin yang ada
      await pool.query("UPDATE users SET password = ? WHERE role = 'admin'", [passwordHash]);
      console.log(
        `Password untuk ${users.length} akun admin berhasil diupdate (termasuk ${users[0].email}).`
      );
    } else {
      // Buat admin baru
      const defaultEmail = "admin@aorawistara.id";
      await pool.query(
        "INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, ?)",
        ["Administrator", defaultEmail, passwordHash, "admin", true]
      );
      console.log(`Admin baru berhasil dibuat! Email: ${defaultEmail}`);
    }
  } catch (error) {
    console.error("Terjadi kesalahan:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();
