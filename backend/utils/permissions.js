const { pool } = require("../config/database");

const MENU_PERMISSIONS = [
  "program",
  "galeri",
  "foto_homepage",
  "program_unggulan",
  "testimoni",
  "pengaturan",
];

const VALID_PERMISSIONS = ["all_access", ...MENU_PERMISSIONS];

const PRESETS = {
  full_access: ["all_access"],
  program: ["program"],
  galeri: ["galeri"],
};

const normalizePermissions = (raw) => {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return null;
    }
  } else {
    return null;
  }

  const cleaned = Array.from(
    new Set(
      list
        .map((p) => String(p || "").trim().toLowerCase())
        .filter((p) => VALID_PERMISSIONS.includes(p))
    )
  );

  if (cleaned.length === 0) return null;
  if (cleaned.includes("all_access")) return ["all_access"];
  return cleaned;
};

const parseStoredPermissions = (raw) => {
  const normalized = normalizePermissions(raw);
  // Akun admin lama tanpa entri izin dianggap tidak punya izin jika tidak ter-migrate,
  // namun migrasi awal sudah menetapkan semua akun lama ke ["all_access"].
  return normalized || [];
};

const isFullAccess = (permissions) =>
  Array.isArray(permissions) && permissions.includes("all_access");

const hasPermission = (permissions, required) => {
  if (!Array.isArray(permissions)) return false;
  if (permissions.includes("all_access")) return true;
  if (required === "all_access") return false;
  return permissions.includes(required);
};

const getUserPermissions = async (userId) => {
  if (!userId) return [];
  const key = `user_permissions_${userId}`;
  const [rows] = await pool.query(
    "SELECT setting_value FROM settings WHERE setting_key = ?",
    [key]
  );
  if (rows.length === 0 || !rows[0].setting_value) {
    return [];
  }
  return parseStoredPermissions(rows[0].setting_value);
};

const setUserPermissions = async (userId, permissions) => {
  const normalized = normalizePermissions(permissions);
  if (!normalized) {
    const err = new Error("Minimal satu hak akses valid wajib dipilih.");
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  const key = `user_permissions_${userId}`;
  await pool.query(
    `INSERT INTO settings (setting_key, setting_value)
     VALUES (?, ?)
     ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = now()`,
    [key, JSON.stringify(normalized)]
  );
  return normalized;
};

const deleteUserPermissions = async (userId) => {
  const key = `user_permissions_${userId}`;
  await pool.query("DELETE FROM settings WHERE setting_key = ?", [key]);
};

const getPermissionsMapForUsers = async () => {
  const [rows] = await pool.query(
    "SELECT setting_key, setting_value FROM settings WHERE setting_key LIKE 'user_permissions_%'"
  );
  const map = {};
  for (const row of rows) {
    const uid = row.setting_key.replace("user_permissions_", "");
    map[uid] = parseStoredPermissions(row.setting_value);
  }
  return map;
};

const countActiveFullAccessAdmins = async (excludeUserId = null) => {
  const [admins] = await pool.query(
    "SELECT id FROM users WHERE role = 'admin' AND is_active = true"
  );
  const permMap = await getPermissionsMapForUsers();
  return admins.filter((u) => {
    if (excludeUserId !== null && Number(u.id) === Number(excludeUserId)) {
      return false;
    }
    return isFullAccess(permMap[String(u.id)]);
  }).length;
};

module.exports = {
  MENU_PERMISSIONS,
  VALID_PERMISSIONS,
  PRESETS,
  normalizePermissions,
  parseStoredPermissions,
  isFullAccess,
  hasPermission,
  getUserPermissions,
  setUserPermissions,
  deleteUserPermissions,
  getPermissionsMapForUsers,
  countActiveFullAccessAdmins,
};
