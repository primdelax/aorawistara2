// ================================================
// Entry point Vercel Serverless Function untuk backend Aora Wistara.
//
// Semua request /api/* diarahkan ke file ini oleh vercel.json.
// App Express diekspor apa adanya; tidak ada app.listen di Vercel.
// Koneksi database + pemeriksaan skema berjalan malas pada request
// /api pertama (lihat ensureInitialized di server.js).
//
// Catatan penempatan: file ini mengasumsikan folder api/ berada
// sejajar dengan server.js. Bila nanti struktur project akhir adalah
// root berisi frontend/ + backend/ + api/, ubah require di bawah
// menjadi require("../backend/server").
// ================================================

const app = require("../server");

module.exports = app;
