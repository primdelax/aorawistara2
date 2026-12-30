const bcrypt = require("bcryptjs");
const { pool } = require("../config/database");
const { sendSuccess, sendError } = require("../utils/response");
const {
  normalizePermissions,
  isFullAccess,
  getUserPermissions,
  setUserPermissions,
  deleteUserPermissions,
  getPermissionsMapForUsers,
  countActiveFullAccessAdmins,
} = require("../utils/permissions");

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

const sanitizeUser = (user, permissions = []) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  role: user.role,
  is_active: Boolean(user.is_active),
  permissions,
  created_at: user.created_at,
});

const normalizeUsername = (raw) => String(raw || "").trim().toLowerCase();

const validateUsername = (username) => {
  if (!username) return "Username wajib diisi.";
  if (username.includes("@")) {
    return "Username tidak boleh berupa email (tanpa tanda @).";
  }
  if (!USERNAME_RE.test(username)) {
    return "Username harus 3-32 karakter dan hanya boleh berisi huruf, angka, titik, underscore, atau strip.";
  }
  return null;
};

const ensureUniqueUsername = async (username, ignoreId = null) => {
  const [rows] = await pool.query(
    "SELECT id FROM users WHERE LOWER(username) = LOWER(?)",
    [username]
  );
  return rows.length === 0 || Number(rows[0].id) === Number(ignoreId);
};

/**
 * GET /api/dashboard/stats
 * Bisa diakses semua admin aktif; ringkasan akun hanya disertakan jika Full Access.
 */
const getStats = async (req, res, next) => {
  try {
    const [[programStats]] = await pool.query(`
      SELECT
        COUNT(*)::int as total,
        COALESCE(SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END), 0)::int as active_count,
        COALESCE(SUM(CASE WHEN status = 'tidak_aktif' THEN 1 ELSE 0 END), 0)::int as inactive_count
      FROM programs
    `);

    const [[galleryStats]] = await pool.query(
      "SELECT COUNT(*)::int as total FROM galleries"
    );

    const payload = {
      programs: {
        total: programStats.total,
        active: programStats.active_count,
        inactive: programStats.inactive_count,
      },
      galleries: {
        total: galleryStats.total,
      },
    };

    if (isFullAccess(req.user.permissions)) {
      const [admins] = await pool.query(
        "SELECT id, name, username, role, is_active, created_at FROM users WHERE role = 'admin' AND is_active = true ORDER BY id ASC"
      );
      const permMap = await getPermissionsMapForUsers();
      payload.accounts = admins.map((u) =>
        sanitizeUser(u, permMap[String(u.id)] || [])
      );
      payload.users = {
        total: admins.length,
        active: admins.length,
      };
    }

    return sendSuccess(res, "Statistik dashboard berhasil diambil.", payload);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/users (Full Access only)
 * Tidak pernah mengembalikan password maupun email.
 */
const getUsers = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, username, role, is_active, created_at FROM users WHERE role = 'admin' AND is_active = true ORDER BY id ASC"
    );
    const permMap = await getPermissionsMapForUsers();
    return sendSuccess(
      res,
      "Data akun berhasil diambil.",
      rows.map((r) => sanitizeUser(r, permMap[String(r.id)] || []))
    );
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/dashboard/users (Full Access only)
 */
const createUser = async (req, res, next) => {
  try {
    const username = normalizeUsername(req.body.username);
    const usernameErr = validateUsername(username);
    if (usernameErr) return sendError(res, usernameErr, 400);

    const password = String(req.body.password || "");
    if (!password) return sendError(res, "Password wajib diisi.", 400);
    if (password.length < 6) return sendError(res, "Password minimal 6 karakter.", 400);

    const perms = normalizePermissions(req.body.permissions);
    if (!perms) {
      return sendError(res, "Pilih minimal satu hak akses yang valid.", 400);
    }

    if (!(await ensureUniqueUsername(username))) {
      return sendError(res, "Username sudah dipakai. Gunakan username lain.", 409);
    }

    const displayName = String(req.body.name || username).trim().slice(0, 100);
    const internalEmail = `${username}@aora.local`;
    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await pool.query(
      "INSERT INTO users (name, username, email, password, role, is_active) VALUES (?, ?, ?, ?, ?, ?)",
      [displayName, username, internalEmail, passwordHash, "admin", true]
    );

    const savedPerms = await setUserPermissions(result.insertId, perms);
    const [rows] = await pool.query(
      "SELECT id, name, username, role, is_active, created_at FROM users WHERE id = ?",
      [result.insertId]
    );

    return sendSuccess(
      res,
      "Akun berhasil ditambahkan.",
      sanitizeUser(rows[0], savedPerms),
      201
    );
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/dashboard/users/:id (Full Access only)
 */
const updateUser = async (req, res, next) => {
  try {
    const [existingRows] = await pool.query(
      "SELECT id, name, username, role, is_active FROM users WHERE id = ?",
      [req.params.id]
    );
    if (existingRows.length === 0) {
      return sendError(res, "Akun tidak ditemukan.", 404);
    }
    const existing = existingRows[0];
    const currentPerms = await getUserPermissions(existing.id);

    const hasUsername = req.body.username !== undefined;
    const hasName = req.body.name !== undefined;
    const hasPassword = req.body.password !== undefined && String(req.body.password) !== "";
    const hasPermissions = req.body.permissions !== undefined;
    const hasIsActive = req.body.is_active !== undefined;

    if (!hasUsername && !hasName && !hasPassword && !hasPermissions && !hasIsActive) {
      return sendError(res, "Tidak ada data yang diubah.", 400);
    }

    const updates = {};

    if (hasUsername) {
      const nextUsername = normalizeUsername(req.body.username);
      const usernameErr = validateUsername(nextUsername);
      if (usernameErr) return sendError(res, usernameErr, 400);
      if (!(await ensureUniqueUsername(nextUsername, existing.id))) {
        return sendError(res, "Username sudah dipakai. Gunakan username lain.", 409);
      }
      updates.username = nextUsername;
    }

    if (hasName) {
      const nextName = String(req.body.name || "").trim();
      if (!nextName) return sendError(res, "Nama tidak boleh kosong.", 400);
      updates.name = nextName.slice(0, 100);
    }

    if (hasPassword) {
      const nextPass = String(req.body.password);
      if (nextPass.length < 6) {
        return sendError(res, "Password baru minimal 6 karakter.", 400);
      }
      updates.password = await bcrypt.hash(nextPass, 12);
    }

    let nextPerms = currentPerms;
    if (hasPermissions) {
      const normalized = normalizePermissions(req.body.permissions);
      if (!normalized) {
        return sendError(res, "Pilih minimal satu hak akses yang valid.", 400);
      }
      nextPerms = normalized;
    }

    const nextActive = hasIsActive ? Boolean(req.body.is_active) : Boolean(existing.is_active);
    if (hasIsActive) {
      if (Number(existing.id) === Number(req.user.id) && !nextActive) {
        return sendError(res, "Tidak bisa menonaktifkan akun sendiri.", 400);
      }
      updates.is_active = nextActive;
    }

    // Cegah terkunci dari sistem: lindungi akun Full Access aktif terakhir
    const wasActiveFullAccess =
      existing.role === "admin" && Boolean(existing.is_active) && isFullAccess(currentPerms);
    const willStayActiveFullAccess = nextActive && isFullAccess(nextPerms);

    if (wasActiveFullAccess && !willStayActiveFullAccess) {
      const remaining = await countActiveFullAccessAdmins(existing.id);
      if (remaining < 1) {
        return sendError(
          res,
          "Tidak bisa menurunkan hak akses atau menonaktifkan akun Full Access terakhir.",
          400
        );
      }
    }

    if (Object.keys(updates).length > 0) {
      const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
      await pool.query(
        `UPDATE users SET ${setClauses}, updated_at = now() WHERE id = ?`,
        [...Object.values(updates), existing.id]
      );
    }

    if (hasPermissions) {
      nextPerms = await setUserPermissions(existing.id, nextPerms);
    }

    if (hasIsActive && !nextActive) {
      await pool.query("DELETE FROM sessions WHERE user_id = ?", [existing.id]);
    }

    const [rows] = await pool.query(
      "SELECT id, name, username, role, is_active, created_at FROM users WHERE id = ?",
      [existing.id]
    );
    return sendSuccess(
      res,
      "Akun berhasil diperbarui.",
      sanitizeUser(rows[0], nextPerms)
    );
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/dashboard/users/:id (Full Access only)
 * Soft-delete agar FK programs/galleries/articles (ON DELETE CASCADE) TIDAK ikut terhapus!
 */
const deleteUser = async (req, res, next) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) {
      return sendError(res, "Tidak bisa menghapus akun yang sedang login.", 400);
    }

    const [existingRows] = await pool.query(
      "SELECT id, role, is_active FROM users WHERE id = ?",
      [req.params.id]
    );
    if (existingRows.length === 0) {
      return sendError(res, "Akun tidak ditemukan.", 404);
    }
    const existing = existingRows[0];
    const currentPerms = await getUserPermissions(existing.id);

    if (
      existing.role === "admin" &&
      Boolean(existing.is_active) &&
      isFullAccess(currentPerms)
    ) {
      const remaining = await countActiveFullAccessAdmins(existing.id);
      if (remaining < 1) {
        return sendError(
          res,
          "Tidak bisa menghapus akun Full Access terakhir agar sistem tidak terkunci.",
          400
        );
      }
    }

    const deletedUsername = `deleted_${existing.id}_${Date.now()}`;
    await pool.query(
      "UPDATE users SET username = ?, email = ?, role = 'user', is_active = false, updated_at = now() WHERE id = ?",
      [deletedUsername, `${deletedUsername}@aora.local`, existing.id]
    );
    await pool.query("DELETE FROM sessions WHERE user_id = ?", [existing.id]);
    await deleteUserPermissions(existing.id);

    return sendSuccess(res, "Akun berhasil dihapus. Konten yang pernah dibuat akun ini tetap aman.");
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/dashboard/users/:id/toggle-status (Full Access only)
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, role, is_active FROM users WHERE id = ?",
      [req.params.id]
    );
    if (rows.length === 0) {
      return sendError(res, "Akun tidak ditemukan.", 404);
    }

    if (Number(rows[0].id) === Number(req.user.id)) {
      return sendError(res, "Tidak bisa mengubah status akun sendiri.", 400);
    }

    const newStatus = !rows[0].is_active;
    if (!newStatus && rows[0].role === "admin") {
      const perms = await getUserPermissions(rows[0].id);
      if (isFullAccess(perms)) {
        const remaining = await countActiveFullAccessAdmins(rows[0].id);
        if (remaining < 1) {
          return sendError(
            res,
            "Tidak bisa menonaktifkan akun Full Access terakhir.",
            400
          );
        }
      }
    }

    await pool.query(
      "UPDATE users SET is_active = ?, updated_at = now() WHERE id = ?",
      [newStatus, rows[0].id]
    );
    if (!newStatus) {
      await pool.query("DELETE FROM sessions WHERE user_id = ?", [rows[0].id]);
    }

    return sendSuccess(
      res,
      `Akun berhasil ${newStatus ? "diaktifkan" : "dinonaktifkan"}.`,
      {
        id: rows[0].id,
        is_active: Boolean(newStatus),
      }
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
};
