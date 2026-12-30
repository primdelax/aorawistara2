const { body } = require("express-validator");

const registerValidator = [
  body("name")
    .trim()
    .notEmpty().withMessage("Nama wajib diisi.")
    .isLength({ min: 2, max: 100 }).withMessage("Nama harus antara 2-100 karakter."),

  body("username")
    .trim()
    .notEmpty().withMessage("Username wajib diisi.")
    .matches(/^[A-Za-z0-9._-]+$/).withMessage("Username hanya boleh berisi huruf, angka, titik, underscore, atau strip.")
    .isLength({ min: 3, max: 32 }).withMessage("Username harus antara 3-32 karakter."),

  body("password")
    .notEmpty().withMessage("Password wajib diisi.")
    .isLength({ min: 6 }).withMessage("Password minimal 6 karakter."),
];

const loginValidator = [
  body("username").custom((value, { req }) => {
    const raw = String(value ?? "").trim();
    if (!raw && req.body && req.body.email) {
      throw new Error("Login sekarang menggunakan username, bukan email. Masukkan username akun Anda.");
    }
    if (!raw) {
      throw new Error("Username wajib diisi.");
    }
    if (raw.includes("@")) {
      throw new Error("Login sekarang menggunakan username, bukan email. Masukkan username akun Anda.");
    }
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(raw)) {
      throw new Error("Format username tidak valid (3-32 karakter: huruf, angka, titik, _, -).");
    }
    return true;
  }),

  body("password")
    .notEmpty().withMessage("Password wajib diisi."),
];

module.exports = { registerValidator, loginValidator };
