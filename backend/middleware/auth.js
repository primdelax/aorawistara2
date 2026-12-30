const jwt = require("jsonwebtoken");
const { pool } = require("../config/database");
const { sendUnauthorized, sendForbidden } = require("../utils/response");
const {
  getUserPermissions,
  hasPermission,
  isFullAccess,
} = require("../utils/permissions");

const PERMISSION_LABELS = {
  all_access: "Full Access",
  program: "Program",
  galeri: "Galeri",
  foto_homepage: "Foto Homepage",
  program_unggulan: "Program Unggulan",
  testimoni: "Testimoni",
  pengaturan: "Pengaturan Website",
};

/**
 * Middleware: Verifikasi JWT Token + muat status aktif & izin terbaru dari DB.
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
      return sendUnauthorized(
        res,
        "Token tidak ditemukan. Silakan login terlebih dahulu."
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return sendUnauthorized(
          res,
          "Token sudah kadaluarsa. Silakan login ulang."
        );
      }
      return sendUnauthorized(res, "Token tidak valid.");
    }

    const [rows] = await pool.query(
      "SELECT id, name, username, role, is_active FROM users WHERE id = ?",
      [decoded.id]
    );

    if (rows.length === 0) {
      return sendUnauthorized(res, "User tidak ditemukan.");
    }

    const user = rows[0];
    if (!user.is_active) {
      return sendForbidden(res, "Akun Anda telah dinonaktifkan.");
    }

    const permissions = await getUserPermissions(user.id);
    req.user = {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      is_active: Boolean(user.is_active),
      permissions,
    };
    next();
  } catch (error) {
    return sendUnauthorized(res, "Autentikasi gagal.");
  }
};

/**
 * Middleware: Cek Role Admin
 */
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return sendUnauthorized(res, "Tidak terautentikasi.");
  }
  if (req.user.role !== "admin") {
    return sendForbidden(res, "Hanya admin yang bisa mengakses fitur ini.");
  }
  next();
};

/**
 * Middleware: Pastikan user memiliki hak akses menu tertentu (atau all_access).
 */
const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) {
    return sendUnauthorized(res, "Tidak terautentikasi.");
  }
  if (req.user.role !== "admin") {
    return sendForbidden(res, "Hanya admin yang bisa mengakses fitur ini.");
  }
  if (!hasPermission(req.user.permissions, permission)) {
    const label = PERMISSION_LABELS[permission] || permission;
    return sendForbidden(
      res,
      `Akses ditolak. Akun Anda tidak memiliki izin untuk mengelola ${label}.`
    );
  }
  next();
};

/**
 * Middleware: Khusus akun Full Access (manajemen akun, aksi kritikal).
 */
const requireFullAccess = (req, res, next) => {
  if (!req.user) {
    return sendUnauthorized(res, "Tidak terautentikasi.");
  }
  if (req.user.role !== "admin" || !isFullAccess(req.user.permissions)) {
    return sendForbidden(
      res,
      "Akses ditolak. Fitur ini hanya tersedia untuk akun Full Access."
    );
  }
  next();
};

/**
 * Middleware: Opsional auth (tidak wajib login)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.query(
      "SELECT id, name, username, role, is_active FROM users WHERE id = ?",
      [decoded.id]
    );

    if (rows.length > 0 && rows[0].is_active) {
      const permissions = await getUserPermissions(rows[0].id);
      req.user = { ...rows[0], is_active: true, permissions };
    } else {
      req.user = null;
    }
    next();
  } catch {
    req.user = null;
    next();
  }
};

module.exports = {
  verifyToken,
  isAdmin,
  requirePermission,
  requireFullAccess,
  optionalAuth,
};
