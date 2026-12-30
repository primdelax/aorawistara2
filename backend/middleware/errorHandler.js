const { sendError } = require("../utils/response");
const { MAX_FILE_SIZE } = require("../utils/upload");

const maxMbLabel = Math.round((MAX_FILE_SIZE / (1024 * 1024)) * 10) / 10;

/**
 * Middleware: Handle Multer errors dan global errors
 */
const errorHandler = (err, req, res, next) => {
  console.error("❌ Error:", err.message);

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    return sendError(res, `Ukuran file terlalu besar. Maksimal ${maxMbLabel}MB.`, 413);
  }

  // Multer unexpected field error
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return sendError(res, "Field file tidak dikenali.", 400);
  }

  // Custom multer message
  if (err.message && err.message.includes("Format file")) {
    return sendError(res, err.message, 400);
  }

  // PostgreSQL unique violation (duplikat)
  if (err.code === "23505") {
    return sendError(res, "Data sudah ada. Gunakan nilai yang berbeda.", 409);
  }

  // PostgreSQL foreign key violation
  if (err.code === "23503") {
    return sendError(res, "Referensi data tidak ditemukan.", 400);
  }

  // PostgreSQL invalid input (mis. id bukan angka)
  if (err.code === "22P02") {
    return sendError(res, "Permintaan tidak valid.", 400);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return sendError(res, "Token tidak valid.", 401);
  }

  if (err.name === "TokenExpiredError") {
    return sendError(res, "Token sudah kadaluarsa.", 401);
  }

  // Default
  const statusCode = err.statusCode || err.status || 500;
  const message =
    process.env.NODE_ENV === "production" && !err.expose
      ? "Terjadi kesalahan pada server."
      : err.message || "Terjadi kesalahan pada server.";

  return sendError(res, message, statusCode);
};

/**
 * Middleware: 404 Not Found
 */
const notFound = (req, res) => {
  return sendError(res, `Endpoint '${req.originalUrl}' tidak ditemukan.`, 404);
};

module.exports = { errorHandler, notFound };
