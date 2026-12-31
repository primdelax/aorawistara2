const { pool } = require("../config/database");
const { sendSuccess, sendCreated, sendPaginated, sendError, sendNotFound } = require("../utils/response");
const { generateSlug, getPagination, buildPaginationMeta } = require("../utils/helpers");
const { buildImageUrl, uploadImageToStorage, deleteImageFromStorage } = require("../utils/upload");

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;

const formatIndonesianDate = (isoDate) => {
  if (!isoDate || !DATE_RE.test(isoDate)) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
};

const normalizeTimeHHMM = (raw) => {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (TIME_RE.test(s)) return s.slice(0, 5);
  return "";
};

const formatDisplayTimeRange = (startTime, endTime, fallback = "") => {
  const s = normalizeTimeHHMM(startTime);
  const e = normalizeTimeHHMM(endTime);
  if (s && e) return `${s.replace(":", ".")}–${e.replace(":", ".")}`;
  if (s) return s.replace(":", ".");
  return String(fallback || "").trim();
};

const toIsoDateString = (val) => {
  if (!val) return null;
  if (val instanceof Date) {
    // Gunakan komponen lokal agar tidak bergeser -1 hari pada timezone positif (UTC+7)
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(val).slice(0, 10);
  return DATE_RE.test(s) ? s : null;
};

const parseSchedules = (value) => {
  if (!value) return [];

  let parsed;
  try {
    parsed = typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    const err = new Error("Format jadwal tidak valid.");
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  if (!Array.isArray(parsed)) {
    const err = new Error("Jadwal harus berupa daftar.");
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  const out = [];
  for (let index = 0; index < parsed.length && out.length < 20; index++) {
    const item = parsed[index] || {};
    const scheduleDate = toIsoDateString(item.schedule_date);
    const startTime = normalizeTimeHHMM(item.start_time);
    const endTime = normalizeTimeHHMM(item.end_time);
    const legacyDay = String(item.day || "").trim();
    const legacyTime = String(item.time || "").trim();
    const note = String(item.note || "").trim();

    if (!scheduleDate && !legacyDay && !startTime && !endTime && !legacyTime && !note) {
      continue;
    }

    if (item.schedule_date && !scheduleDate) {
      const err = new Error("Format tanggal jadwal harus YYYY-MM-DD.");
      err.statusCode = 400;
      err.expose = true;
      throw err;
    }

    if (startTime && endTime && endTime <= startTime) {
      const err = new Error("Jam selesai harus lebih besar dari jam mulai.");
      err.statusCode = 400;
      err.expose = true;
      throw err;
    }

    const dayText = scheduleDate ? formatIndonesianDate(scheduleDate) : legacyDay;
    const timeText =
      startTime && endTime
        ? formatDisplayTimeRange(startTime, endTime)
        : startTime
        ? formatDisplayTimeRange(startTime, "")
        : legacyTime;

    if (!dayText || !timeText) {
      const err = new Error("Setiap jadwal wajib memiliki tanggal (atau hari lama) dan jam mulai–selesai.");
      err.statusCode = 400;
      err.expose = true;
      throw err;
    }

    out.push({
      schedule_date: scheduleDate,
      start_time: startTime || null,
      end_time: endTime || null,
      day: dayText.slice(0, 50),
      time: timeText.slice(0, 100),
      note,
      sort_order: Number.isInteger(Number(item.sort_order)) ? Number(item.sort_order) : index,
    });
  }

  return out;
};

const attachSchedules = async (programs) => {
  if (programs.length === 0) return programs;

  const ids = programs.map((program) => program.id);
  let rows = [];
  try {
    [rows] = await pool.query(
      `SELECT id, program_id, day, time, schedule_date::text AS schedule_date, start_time::text AS start_time, end_time::text AS end_time, note, sort_order
       FROM program_schedules
       WHERE program_id IN (?)
       ORDER BY sort_order ASC, id ASC`,
      [ids]
    );
  } catch (error) {
    if (error.code !== "42P01") throw error;
  }

  const schedulesByProgram = rows.reduce((acc, row) => {
    if (!acc[row.program_id]) acc[row.program_id] = [];
    const isoDate = toIsoDateString(row.schedule_date);
    const startTime = normalizeTimeHHMM(row.start_time) || null;
    const endTime = normalizeTimeHHMM(row.end_time) || null;
    acc[row.program_id].push({
      id: row.id,
      schedule_date: isoDate,
      start_time: startTime,
      end_time: endTime,
      day: isoDate ? formatIndonesianDate(isoDate) : row.day,
      time: formatDisplayTimeRange(startTime, endTime, row.time),
      note: row.note,
      sort_order: row.sort_order,
    });
    return acc;
  }, {});

  return programs.map((program) => ({
    ...program,
    schedules: schedulesByProgram[program.id] || [],
  }));
};

const replaceSchedules = async (conn, programId, schedules) => {
  await conn.query("DELETE FROM program_schedules WHERE program_id = ?", [programId]);

  if (schedules.length === 0) return;

  const values = schedules.map((schedule, index) => [
    programId,
    schedule.day,
    schedule.time,
    schedule.schedule_date || null,
    schedule.start_time || null,
    schedule.end_time || null,
    schedule.note || null,
    schedule.sort_order ?? index,
  ]);

  await conn.query(
    `INSERT INTO program_schedules (program_id, day, time, schedule_date, start_time, end_time, note, sort_order)
     VALUES ?`,
    [values]
  );
};

const buildProgramResponse = (req, row) => ({
  ...row,
  image_url: row.image ? buildImageUrl(req, row.image) : null,
});

/**
 * GET /api/programs
 */
const getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { status, category_id, program_type, search } = req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    if (status) {
      whereClause += " AND p.status = ?";
      params.push(status);
    }
    if (category_id) {
      whereClause += " AND p.category_id = ?";
      params.push(category_id);
    }
    if (program_type) {
      whereClause += " AND p.program_type = ?";
      params.push(program_type);
    }
    if (search) {
      whereClause += " AND (p.title ILIKE ? OR p.description ILIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM programs p ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name, u.name as created_by_name
       FROM programs p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN users u ON p.created_by = u.id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const data = await attachSchedules(rows.map((row) => buildProgramResponse(req, row)));

    return sendPaginated(res, "Data program berhasil diambil.", data, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/programs/:id
 */
const getOne = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name, u.name as created_by_name
       FROM programs p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) return sendNotFound(res, "Program tidak ditemukan.");

    const [program] = await attachSchedules([buildProgramResponse(req, rows[0])]);
    return sendSuccess(res, "Detail program berhasil diambil.", program);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/programs/slug/:slug
 */
const getBySlug = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.name as category_name, u.name as created_by_name
       FROM programs p
       LEFT JOIN categories c ON p.category_id = c.id
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.slug = ?`,
      [req.params.slug]
    );

    if (rows.length === 0) return sendNotFound(res, "Program tidak ditemukan.");

    const [program] = await attachSchedules([buildProgramResponse(req, rows[0])]);
    return sendSuccess(res, "Detail program berhasil diambil.", program);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/programs
 */
const create = async (req, res, next) => {
  const conn = await pool.getConnection();
  let uploadedUrl = null;
  try {
    const { title, description, duration, price, program_type, status, category_id } = req.body;
    const schedules = parseSchedules(req.body.schedules);
    const slug = generateSlug(title);

    if (req.file) {
      const uploaded = await uploadImageToStorage(req.file, "programs");
      uploadedUrl = uploaded.publicUrl;
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO programs (title, slug, description, duration, price, image, program_type, status, category_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, slug, description, duration || null, price || 0, uploadedUrl, program_type || "reguler", status || "aktif",
       category_id || null, req.user.id]
    );

    await replaceSchedules(conn, result.insertId, schedules);
    await conn.commit();

    const [rows] = await pool.query("SELECT * FROM programs WHERE id = ?", [result.insertId]);
    const [program] = await attachSchedules([buildProgramResponse(req, rows[0])]);
    return sendCreated(res, "Program berhasil dibuat.", program);
  } catch (error) {
    try { await conn.rollback(); } catch { /* abaikan bila transaksi belum dimulai */ }
    if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    next(error);
  } finally {
    conn.release();
  }
};

/**
 * PUT /api/programs/:id
 */
const update = async (req, res, next) => {
  const conn = await pool.getConnection();
  let uploadedUrl = null;
  let oldImageToDelete = null;
  let committed = false;
  try {
    const [existing] = await pool.query("SELECT * FROM programs WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Program tidak ditemukan.");

    const { title, description, duration, price, program_type, status, category_id } = req.body;
    const hasSchedules = req.body.schedules !== undefined;
    const schedules = hasSchedules ? parseSchedules(req.body.schedules) : [];
    const updates = {};

    if (title) { updates.title = title; updates.slug = generateSlug(title); }
    if (description !== undefined) updates.description = description;
    if (duration !== undefined) updates.duration = duration;
    if (price !== undefined) updates.price = price;
    if (program_type) updates.program_type = program_type;
    if (status) updates.status = status;
    if (category_id !== undefined) updates.category_id = category_id || null;

    if (Object.keys(updates).length === 0 && !hasSchedules && !req.file) {
      return sendError(res, "Tidak ada data yang diubah.", 400);
    }

    if (req.file) {
      const uploaded = await uploadImageToStorage(req.file, "programs");
      uploadedUrl = uploaded.publicUrl;
      updates.image = uploadedUrl;
      oldImageToDelete = existing[0].image;
    }

    await conn.beginTransaction();

    if (Object.keys(updates).length > 0) {
      const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
      const values = [...Object.values(updates), req.params.id];
      await conn.query(`UPDATE programs SET ${setClauses} WHERE id = ?`, values);
    }

    if (hasSchedules) {
      await replaceSchedules(conn, req.params.id, schedules);
    }

    await conn.commit();
    committed = true;

    if (oldImageToDelete) {
      await deleteImageFromStorage(oldImageToDelete);
    }

    const [rows] = await pool.query("SELECT * FROM programs WHERE id = ?", [req.params.id]);
    const [program] = await attachSchedules([buildProgramResponse(req, rows[0])]);
    return sendSuccess(res, "Program berhasil diperbarui.", program);
  } catch (error) {
    if (!committed) {
      try { await conn.rollback(); } catch { /* abaikan bila transaksi belum dimulai */ }
      if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    }
    next(error);
  } finally {
    conn.release();
  }
};

/**
 * DELETE /api/programs/:id
 */
const remove = async (req, res, next) => {
  try {
    const [existing] = await pool.query("SELECT * FROM programs WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Program tidak ditemukan.");

    await pool.query("DELETE FROM programs WHERE id = ?", [req.params.id]);
    if (existing[0].image) await deleteImageFromStorage(existing[0].image);

    return sendSuccess(res, "Program berhasil dihapus.");
  } catch (error) {
    next(error);
  }
};

const PROGRAM_TYPE_IMAGE_KEY_MAP = {
  intensif: "program_type_intensif_image",
  short_course: "program_type_short_course_image",
  reguler: "program_type_reguler_image",
};

/**
 * PUT /api/programs/types/:type/image
 * Upload foto baru untuk salah satu dari 3 kartu jenis program ke Supabase Storage.
 * Wajib izin "program" (atau "all_access").
 */
const updateTypeImage = async (req, res, next) => {
  let uploadedUrl = null;
  let committed = false;

  try {
    const programType = String(req.params.type || "").trim().toLowerCase();
    const settingKey = PROGRAM_TYPE_IMAGE_KEY_MAP[programType];

    if (!settingKey) {
      return sendError(
        res,
        "Jenis program tidak valid. Gunakan: intensif, short_course, atau reguler.",
        400
      );
    }

    if (!req.file) {
      return sendError(res, "File foto wajib diupload.", 400);
    }

    const [existingRows] = await pool.query(
      "SELECT setting_value FROM settings WHERE setting_key = ?",
      [settingKey]
    );
    const oldImageRef = existingRows[0]?.setting_value || null;

    const uploaded = await uploadImageToStorage(req.file, "programs");
    uploadedUrl = uploaded.publicUrl;

    await pool.query(
      `INSERT INTO settings (setting_key, setting_value)
       VALUES (?, ?)
       ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = now()`,
      [settingKey, uploaded.publicUrl]
    );
    committed = true;

    // Bersihkan foto lama di Supabase Storage hanya jika tersimpan di bucket kita
    // dan berbeda dari URL baru. Path lokal statis (/program-*.png) dilewati aman.
    if (oldImageRef && oldImageRef !== uploaded.publicUrl) {
      await deleteImageFromStorage(oldImageRef);
    }

    return sendSuccess(res, "Foto jenis program berhasil diperbarui.", {
      program_type: programType,
      setting_key: settingKey,
      image_url: uploaded.publicUrl,
    });
  } catch (error) {
    if (!committed && uploadedUrl) {
      await deleteImageFromStorage(uploadedUrl);
    }
    next(error);
  }
};

module.exports = { getAll, getOne, getBySlug, create, update, remove, updateTypeImage };
