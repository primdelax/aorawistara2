# AORA Wistara Backend API

Backend Express untuk **AORA Wistara** (Lembaga Kursus), versi PostgreSQL
(Supabase) dan siap jalan sebagai Vercel Serverless Function satu domain
dengan frontend.

Panduan pemasangan langkah demi langkah ada di file
`Panduan-Pasang-Backend-PostgreSQL.md` yang menyertai paket ini.

## Ringkasan

- **Runtime**: Node.js >= 18, Express 4
- **Database**: PostgreSQL di Supabase, diakses lewat `pg` Pool dan
  environment variable `DATABASE_URL` (connection string mode
  Transaction pooler dari tombol Connect di dashboard Supabase)
- **Auth**: JWT (`JWT_SECRET`, masa berlaku `JWT_EXPIRE`, bawaan `7d`)
- **Lokal**: `npm install` lalu `node server.js` (port `PORT`, bawaan 5000)
- **Vercel**: `api/index.js` mengekspor app Express; `vercel.json`
  mengarahkan `/api/*` ke function tersebut. Tidak ada `app.listen`
  di Vercel.

## Environment variable (nama saja, isi sendiri)

| Nama | Keterangan |
| --- | --- |
| `DATABASE_URL` | Connection string Supabase (Transaction pooler). Rahasia. |
| `JWT_SECRET` | Kunci penandatangan token login. Rahasia. |
| `JWT_EXPIRE` | Masa berlaku token, contoh `7d`. |
| `FRONTEND_URL` | Origin frontend untuk CORS lokal; boleh beberapa, pisah koma. |
| `NODE_ENV` | `development` di laptop, `production` di Vercel. |
| `PORT` | Port lokal, bawaan 5000. Di Vercel tidak dipakai. |
| `SEED_ADMIN_PASSWORD` | Hanya untuk `config/seeder.js` / `update_admin.js`. Rahasia. |

Jangan menulis nilai rahasia apa pun ke kode, dokumen, atau chat.

## Route API

- `GET /api/health`
- `/api/auth` — register, login, logout, me
- `/api/programs`, `/api/galleries`, `/api/articles`, `/api/categories`
- `/api/dashboard`, `/api/settings`
- `/api/homepage-photos`, `/api/featured-programs`, `/api/testimonials`

## Catatan penting

- Skema 11 tabel sudah ada dan berisi data di Supabase.
  `config/migrations.js` hanya memeriksa/menambah yang belum ada dan
  tidak menghapus data.
- `config/seeder.js` hanya untuk database kosong. Jangan jalankan ke
  database Supabase yang sudah berisi data nyata.
- Upload foto masih memakai multer disk storage lokal
  (`utils/upload.js`). Di Vercel file itu tidak persisten; migrasi ke
  Supabase Storage adalah tahap berikutnya.
