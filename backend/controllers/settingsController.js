const { pool } = require("../config/database");
const { DEFAULT_SETTINGS, ALLOWED_KEYS } = require("../config/siteContentDefaults");

const loadPublicSettings = async () => {
  const [rows] = await pool.query(
    "SELECT setting_key, setting_value FROM settings WHERE setting_key IN (?)",
    [ALLOWED_KEYS]
  );
  const data = { ...DEFAULT_SETTINGS };
  rows.forEach((r) => {
    if (ALLOWED_KEYS.includes(r.setting_key)) {
      data[r.setting_key] = r.setting_value ?? DEFAULT_SETTINGS[r.setting_key];
    }
  });
  return data;
};

const getSettings = async (req, res, next) => {
  try {
    const data = await loadPublicSettings();
    res.json({ success: true, message: "Pengaturan berhasil diambil.", data });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const entries = Object.entries(req.body || {}).filter(([k]) =>
      ALLOWED_KEYS.includes(k)
    );
    if (!entries.length) {
      return res
        .status(400)
        .json({ success: false, message: "Tidak ada data valid." });
    }

    for (const [key, value] of entries) {
      const normalized = value === null || value === undefined ? "" : String(value);
      await pool.query(
        `INSERT INTO settings (setting_key, setting_value)
         VALUES (?, ?)
         ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = now()`,
        [key, normalized]
      );
    }

    const data = await loadPublicSettings();
    res.json({ success: true, message: "Pengaturan berhasil disimpan.", data });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings, ALLOWED_KEYS, DEFAULT_SETTINGS };
