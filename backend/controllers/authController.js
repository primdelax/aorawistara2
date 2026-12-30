const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { pool } = require("../config/database");
const {
  sendSuccess,
  sendError,
  sendUnauthorized,
  sendForbidden,
} = require("../utils/response");
const { getUserPermissions } = require("../utils/permissions");

const publicUser = (user, permissions = []) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  role: user.role,
  is_active: Boolean(user.is_active),
  permissions,
});

const parseExpireMs = (expireStr) => {
  const raw = String(expireStr || "7d").trim().toLowerCase();
  const m = raw.match(/^(\d+)([smhd])$/);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = m[2];
  if (unit === "s") return n * 1000;
  if (unit === "m") return n * 60 * 1000;
  if (unit === "h") return n * 60 * 60 * 1000;
  return n * 24 * 60 * 60 * 1000;
};

/**
 * POST /api/auth/register
 * Registrasi publik dinonaktifkan demi keamanan; pembuatan akun hanya lewat
 * panel Admin → Pengaturan → Manajemen Akun oleh Full Access.
 */
const register = async (req, res) => {
  return sendForbidden(
    res,
    "Registrasi publik dinonaktifkan. Hubungi admin Full Access untuk membuat akun baru."
  );
};

/**
 * POST /api/auth/login
 * Login wajib menggunakan username + password (bukan email).
 */
const login = async (req, res, next) => {
  try {
    const rawUsername = String(req.body.username || "").trim();
    const { password } = req.body;

    if (!rawUsername && req.body.email) {
      return sendError(
        res,
        "Login sekarang menggunakan username, bukan email. Masukkan username akun Anda.",
        400
      );
    }
    if (rawUsername.includes("@")) {
      return sendError(
        res,
        "Login sekarang menggunakan username, bukan email. Masukkan username akun Anda.",
        400
      );
    }

    const normalizedUsername = rawUsername.toLowerCase();
    const [rows] = await pool.query(
      "SELECT id, name, username, password, role, is_active FROM users WHERE LOWER(username) = ?",
      [normalizedUsername]
    );

    if (rows.length === 0) {
      return sendUnauthorized(res, "Username atau password salah.");
    }

    const user = rows[0];
    if (!user.is_active) {
      return sendUnauthorized(res, "Akun Anda telah dinonaktifkan.");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendUnauthorized(res, "Username atau password salah.");
    }

    const permissions = await getUserPermissions(user.id);
    const expireSpec = process.env.JWT_EXPIRE || "7d";
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: expireSpec }
    );

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + parseExpireMs(expireSpec));
    await pool.query(
      "INSERT INTO sessions (user_id, token_hash, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)",
      [user.id, tokenHash, req.ip, req.headers["user-agent"] || "", expiresAt]
    );

    return sendSuccess(res, "Login berhasil.", {
      token,
      user: publicUser(user, permissions),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    const token =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    if (token) {
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      await pool.query("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);
    }

    return sendSuccess(res, "Logout berhasil.");
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, username, role, avatar, is_active, created_at FROM users WHERE id = ?",
      [req.user.id]
    );

    if (rows.length === 0) {
      return sendUnauthorized(res, "User tidak ditemukan.");
    }

    const permissions = await getUserPermissions(req.user.id);
    return sendSuccess(res, "Profil berhasil diambil.", {
      ...publicUser(rows[0], permissions),
      avatar: rows[0].avatar,
      created_at: rows[0].created_at,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, logout, getMe };
