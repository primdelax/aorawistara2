# Panduan Pasang Backend Aora Wistara — PostgreSQL (Supabase) + Vercel

Paket ini adalah backend Aora Wistara yang sudah dikonversi dari MySQL ke
PostgreSQL (Supabase) dan dibungkus agar bisa jalan sebagai Vercel
Serverless Function satu domain dengan frontend (Opsi B).

**Yang tidak berubah:** alamat API (`/api/...`), bentuk respons JSON, pesan
Bahasa Indonesia, dan cara frontend memanggil backend. Frontend tidak
diubah sama sekali pada tahap ini.

**Yang berubah:** cara backend menyambung ke database (sekarang Supabase),
beberapa sintaks query khas MySQL, dan cara backend dijalankan di Vercel
(tanpa `app.listen`).

---

## 1. File apa saja yang berubah dan kenapa

| File | Perubahan |
| --- | --- |
| `config/database.js` | Ditulis ulang. Koneksi `mysql2` diganti pool `pg` yang membaca `DATABASE_URL`. Ada penerjemah placeholder `?` menjadi `$1, $2, ...` (termasuk `IN (?)` dan bulk insert `VALUES ?`), dan hasil query dibuat mirip mysql2 (`insertId` dari `RETURNING id`, `affectedRows` dari `rowCount`), supaya controller hampir tidak perlu diubah. |
| `config/migrations.js` | Versi PostgreSQL. Aman untuk Supabase yang skemanya sudah ada dan berisi data: `CREATE TABLE IF NOT EXISTS`, baris bawaan `ON CONFLICT DO NOTHING`, tidak ada penghapusan data. |
| `config/seeder.js` | Versi PostgreSQL, idempoten, **hanya untuk database kosong**. Password admin dibaca dari `SEED_ADMIN_PASSWORD`, tidak lagi tertulis di kode. |
| `config/schema.sql` | Referensi skema PostgreSQL 11 tabel, tanpa kredensial. Tidak perlu dijalankan ke Supabase yang sudah jadi. |
| `controllers/dashboardController.js` | `SUM(kondisi)` diganti `SUM(CASE WHEN ...)` (bentuk lama tidak valid di PostgreSQL), `DATE_FORMAT`/`DATE_SUB` diganti `to_char`/`now() - INTERVAL`, toggle status user memakai boolean. |
| `controllers/settingsController.js` | Upsert `ON DUPLICATE KEY UPDATE` diganti `ON CONFLICT (setting_key) DO UPDATE`. |
| `controllers/featuredProgramController.js` | Kolom `accent` dikirim sebagai boolean `true/false` (di Supabase tipenya boolean), bukan `1/0`. |
| 6 controller pencarian | `LIKE` diganti `ILIKE` agar pencarian tetap tidak peka huruf besar/kecil seperti di MySQL. |
| 4 controller + `middleware/errorHandler.js` | Kode error MySQL diganti kode PostgreSQL: tabel tidak ada `42P01`, duplikat `23505`, foreign key `23503`, input tidak valid `22P02`. |
| `server.js` | `app.listen` hanya saat dijalankan langsung (`node server.js`). Koneksi + pemeriksaan skema berjalan sekali per proses/instance pada request `/api` pertama, sehingga aman di serverless. `FRONTEND_URL` boleh berisi beberapa origin dipisah koma. |
| `api/index.js` | **Baru.** Entry point Vercel Serverless Function, mengekspor app Express. |
| `vercel.json` | **Baru.** Mengarahkan `/api/*` ke `api/index.js`. |
| `utils/upload.js` | Aman di serverless: tidak crash saat folder project read-only, upload sementara ke `/tmp`. **Foto belum persisten di Vercel** — pindah ke Supabase Storage adalah tahap berikutnya. |
| `update_admin.js` | Password baru dibaca dari `SEED_ADMIN_PASSWORD`, tidak lagi tertulis di kode, dan tidak dicetak ke layar. |
| `package.json` | `mysql2` dihapus, `pg` ditambah. |
| `README.md` | Ditulis ulang versi PostgreSQL, tanpa contoh password. |

Controller lain, semua route, validator, dan middleware auth tidak berubah.

---

## 2. Langkah pasang di laptop (per bagian)

Kerjakan berurutan, berhenti dan screenshot bila ada yang berbeda dari
panduan ini.

### Bagian A — Ganti folder backend

1. Pastikan backup `aora wistara final-backup` masih ada. Jangan diutak-atik.
2. Di folder `aorawistara2`, ganti nama folder `backend` lama menjadi
   `backend-mysql-lama` (jangan dihapus, ini jalan pulang kita).
3. Salin folder `backend-pg` dari paket ini ke dalam `aorawistara2`,
   lalu ganti namanya menjadi `backend`.
4. Salin folder `uploads` dari `backend-mysql-lama` ke `backend` yang baru,
   supaya foto lama tetap tampil saat pengujian lokal.
5. Buka folder `aorawistara2` di VS Code.

### Bagian B — Isi environment variable

Backend baru tidak lagi memakai `DB_HOST`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`.
Buat file `.env` **baru** di dalam folder `backend` (file `.env` lama ada di
`backend-mysql-lama`, biarkan saja di sana), isinya nama-nama berikut.
Nilai rahasianya kamu isi sendiri, **jangan kirim ke chat mana pun**:

| Nama | Isi |
| --- | --- |
| `DATABASE_URL` | Connection string Supabase, cara mengambilnya di Bagian C. |
| `JWT_SECRET` | Kunci acak panjang untuk token login. Buat sendiri, jangan pakai kata yang mudah ditebak. |
| `JWT_EXPIRE` | `7d` (perhatikan ejaannya: tanpa huruf D. Nama lama `JWT_EXPIRED` tidak dibaca kode.) |
| `FRONTEND_URL` | `http://localhost:5173` untuk pengujian lokal. |
| `NODE_ENV` | `development` |
| `PORT` | `5000` |
| `SEED_ADMIN_PASSWORD` | Hanya bila perlu reset password admin (Bagian E). Boleh dikosongkan/tidak ditulis. |

### Bagian C — Ambil connection string dari Supabase

1. Buka dashboard Supabase, masuk project **aora wistara**.
2. Klik tombol **Connect** di bagian atas.
3. Pilih mode **Transaction pooler** (ini yang cocok untuk Vercel
   serverless), lalu salin connection string-nya.
4. Di dalam string itu ada penanda password database yang harus kamu ganti
   dengan password database project-mu sendiri (password yang kamu buat
   saat project Supabase dibuat; bila lupa, reset lewat
   **Settings → Database**).
5. Tempel hasil akhirnya sebagai nilai `DATABASE_URL` di `.env` lokal.
   String ini setara kunci gudang: jangan dikirim ke chat, jangan
   di-commit ke Git.

### Bagian D — Install dan jalankan lokal

Di terminal VS Code:

```
cd backend
npm install
node server.js
```

Tanda berhasil: muncul tulisan `PostgreSQL Connected (Supabase)`,
`Database schema checked and migrated.`, lalu banner Aora Backend API.
Biarkan terminal itu menyala, buka terminal kedua untuk frontend seperti
biasa (`cd frontend`, `npm run dev`), lalu buka web-nya di browser.

Bila muncul `DATABASE_URL belum diisi` atau gagal konek, berhenti di situ
dan screenshot pesan errornya (tanpa menampilkan isi `.env`).

### Bagian E — Login admin

Login memakai akun admin yang **sudah ada di Supabase**. Bila passwordnya
lupa, reset dengan cara ini di terminal folder `backend` (PowerShell):

```
$env:SEED_ADMIN_PASSWORD = 'password-baru-pilihanmu'
node update_admin.js
```

Perhatian: script itu mengganti password **semua** akun ber-role admin.
Setelah selesai, tutup terminalnya agar variabel itu hilang.

**Jangan jalankan `node config/seeder.js`** ke Supabase ini — seeder hanya
untuk database kosong, sedangkan database ini sudah berisi data nyata.

---

## 3. Daftar cek pengujian lokal

Centang satu per satu; catat yang gagal beserta screenshot-nya.

- [ ] `http://localhost:5000/api/health` membalas `Server sehat!`
- [ ] Halaman depan tampil dengan data asli dari Supabase (program, galeri, testimoni, foto homepage, program unggulan)
- [ ] Pencarian program dengan huruf besar semua tetap menemukan hasil (uji `ILIKE`)
- [ ] Login admin berhasil; login password salah ditolak dengan pesan Bahasa Indonesia
- [ ] Dashboard admin: angka statistik tampil (total user/program/artikel/galeri, grafik bulanan)
- [ ] Buat program baru lengkap dengan jadwal, lalu edit jadwalnya, lalu hapus program uji itu
- [ ] Simpan pengaturan (mis. tagline) lalu muat ulang halaman: perubahan bertahan
- [ ] Daftar galeri tampil; upload foto baru di lokal berhasil (di Vercel foto belum persisten, itu tahap Storage)
- [ ] Logout berhasil

---

## 4. Penempatan untuk deploy Vercel (tahap berikutnya)

Struktur akhir satu project Vercel:

```
(root project)
├── frontend/          <- Vite + React, hasil build: frontend/dist
├── backend/           <- isi paket ini
├── api/index.js       <- dipindah dari backend/api/index.js
└── vercel.json        <- gabungan aturan di bawah
```

- Bila `api/` dipindah ke root, ubah baris di `api/index.js` menjadi
  `require("../backend/server")`.
- Pengaturan build di Vercel: build command
  `cd frontend && npm install && npm run build`, output directory
  `frontend/dist`.
- `vercel.json` di root perlu dua aturan: `/api/(.*)` ke function, dan
  fallback SPA ke `index.html` untuk route selain `/api` dan file statis.
  Contohnya:

```json
{
  "functions": { "api/index.js": { "maxDuration": 30 } },
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ]
}
```

- Environment variable di dashboard Vercel (Settings → Environment
  Variables): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRE` (`7d`),
  `NODE_ENV` (`production`), dan `FRONTEND_URL` (alamat domain Vercel-nya).
  `PORT` tidak perlu di Vercel.
- Setelah deploy terbukti jalan, boleh tambah `SKIP_SCHEMA_CHECK=true`
  di Vercel agar pemeriksaan skema tidak berjalan di tiap cold start.

---

## 5. Audit keamanan Supabase (hanya membaca, tidak mengubah)

Jalankan di Supabase **SQL Editor**, satu per satu, lalu screenshot
hasilnya. Ketiganya hanya `SELECT`, tidak mengubah apa pun.

```sql
-- 1) Apakah Row Level Security aktif di tiap tabel?
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2) Policy apa saja yang ada?
SELECT tablename, policyname, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 3) Apakah peran publik (anon/authenticated) punya hak akses tabel?
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'authenticated')
ORDER BY table_name, grantee, privilege_type;
```

Cara membaca: backend menyambung sebagai pemilik database lewat
`DATABASE_URL`, jadi backend tidak terpengaruh RLS. Yang perlu dipastikan
adalah pihak luar tidak bisa membaca/menulis tabel lewat API publik
Supabase. Bila query 1 menunjukkan `rowsecurity = false` dan query 3
menunjukkan hak untuk `anon`, itu perlu dibereskan pada tahap keamanan
berikutnya — **jangan diubah dulu sebelum kita bahas hasil screenshot-nya**.

---

## 6. Hal yang perlu diketahui

- **Foto belum persisten di Vercel.** Upload admin di web hasil deploy akan
  hilang saat instance berganti, dan foto lama di folder `uploads` tidak
  ikut ter-deploy. Ini dibereskan pada tahap Supabase Storage berikutnya.
  Di laptop, upload tetap bekerja seperti sebelumnya.
- Nilai boolean di JSON sekarang `true/false` (dulu `1/0` dari MySQL),
  misalnya `is_active` dan `accent`. Frontend yang memeriksa kebenaran
  nilai tidak terpengaruh.
- Kolom `id` tetap angka, kolom harga (`price`) tetap dikirim sebagai
  teks angka seperti sebelumnya.
- Pemeriksaan skema berjalan sekali per instance pada request `/api`
  pertama; request pertama setelah lama sepi bisa sedikit lebih lambat.
- Supabase paket gratis bisa pause bila lama tidak ada akses; nanti
  diakali ping berkala ke `/api/health` pada tahap deploy.
