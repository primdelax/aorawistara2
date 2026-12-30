// ================================================
// Entry point Vercel Serverless Function (Opsi B — satu domain)
// untuk backend Aora Wistara.
//
// Semua request /api/* diarahkan ke file ini oleh vercel.json di root.
// App Express diekspor langsung tanpa app.listen.
// ================================================

const app = require("../backend/server");

module.exports = app;
