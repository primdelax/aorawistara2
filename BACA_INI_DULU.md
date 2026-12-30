# BACA INI DULU — AORA WISTARA

Panduan singkat untuk menjalankan dan mengelola website Aora Wistara di komputer lokal.

## Sebelum mulai

- Pasang Node.js versi **26.15.1**. Versi ini dipakai saat pemeriksaan project.
- Siapkan akses ke project Supabase milik Aora Wistara.
- Pastikan pemilik project memberikan pengaturan rahasia untuk `backend/.env`. Jangan kirim isi file itu lewat chat atau membagikannya.

## Folder project

- `backend/` — layanan API Express dan koneksi ke database.
- `backend/uploads/` — foto yang diunggah melalui website saat ini.
- `frontend/` — website Vite dan React.

## Pengaturan lingkungan

Isi file `backend/.env` dengan bantuan pemilik project. Nama variabel yang dipakai:

- `DATABASE_URL` — ambil connection string PostgreSQL dari dashboard Supabase pada bagian Connect. Pilih koneksi Transaction Pooler.
- `JWT_SECRET` — kunci pribadi untuk keamanan login. Buat secara acak dan simpan dengan aman.
- `JWT_EXPIRE` — lama masa berlaku sesi login; ikuti kebijakan pemilik project.
- `FRONTEND_URL` — alamat website yang dipakai saat lokal atau setelah domain ditetapkan.
- `NODE_ENV` — penanda mode lokal atau mode hosting.
- `PORT` — port untuk backend lokal; project memakai port 5000.

Jangan menaruh nilai rahasia di kode, dokumen publik, atau pesan.

## Menjalankan website lokal

1. Buka terminal di folder project, lalu jalankan backend:

   ```powershell
   cd backend
   npm install
   node server.js
   ```

   Biarkan terminal backend tetap berjalan. Backend memakai port 5000.

2. Buka terminal kedua di folder project, lalu jalankan frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Vite menampilkan alamat lokal pada port 5173. Buka alamat yang ditampilkan di browser.

Untuk mengubah konten yang tersedia di panel admin, gunakan akun admin yang diberikan secara terpisah oleh pemilik project.

## Build frontend

Untuk membuat hasil build produksi lokal:

```powershell
cd frontend
npm run build
```

## Catatan

- Database menggunakan PostgreSQL di Supabase.
- Deploy ke Vercel direncanakan menyusul; belum dilakukan.
- Foto upload masih disimpan di `backend/uploads/`. Folder ini harus tetap tersedia sampai foto dipindahkan ke Supabase Storage.
