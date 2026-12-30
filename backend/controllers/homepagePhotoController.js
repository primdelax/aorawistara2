const { pool } = require("../config/database");
const { sendSuccess, sendCreated, sendError, sendNotFound } = require("../utils/response");
const { buildImageUrl, uploadImageToStorage, deleteImageFromStorage } = require("../utils/upload");

const mapPhoto = (req, row) => ({
  ...row,
  image_url: buildImageUrl(req, row.image_path),
});

const getAll = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let whereClause = "WHERE 1=1";
    const params = [];

    if (status) {
      whereClause += " AND status = ?";
      params.push(status);
    }
    if (search) {
      whereClause += " AND title ILIKE ?";
      params.push(`%${search}%`);
    }

    const [rows] = await pool.query(
      `SELECT * FROM homepage_photos ${whereClause} ORDER BY sort_order ASC, created_at DESC`,
      params
    );

    return sendSuccess(res, "Data foto homepage berhasil diambil.", rows.map((row) => mapPhoto(req, row)));
  } catch (error) {
    if (error.code === "42P01") {
      return sendSuccess(res, "Data foto homepage belum tersedia.", []);
    }
    next(error);
  }
};

const create = async (req, res, next) => {
  let uploadedUrl = null;
  try {
    if (!req.file) return sendError(res, "Foto homepage wajib diupload.", 400);

    const { title, status, sort_order } = req.body;
    const uploaded = await uploadImageToStorage(req.file, "homepage");
    uploadedUrl = uploaded.publicUrl;

    const [result] = await pool.query(
      `INSERT INTO homepage_photos (title, image_path, status, sort_order, uploaded_by)
       VALUES (?, ?, ?, ?, ?)`,
      [title, uploadedUrl, status || "aktif", sort_order || 0, req.user.id]
    );

    const [rows] = await pool.query("SELECT * FROM homepage_photos WHERE id = ?", [result.insertId]);
    return sendCreated(res, "Foto homepage berhasil ditambahkan.", mapPhoto(req, rows[0]));
  } catch (error) {
    if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    next(error);
  }
};

const update = async (req, res, next) => {
  let uploadedUrl = null;
  let oldImageToDelete = null;
  try {
    const [existing] = await pool.query("SELECT * FROM homepage_photos WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Foto homepage tidak ditemukan.");

    const { title, status, sort_order } = req.body;
    const updates = {};

    if (title !== undefined) updates.title = title;
    if (status !== undefined) updates.status = status;
    if (sort_order !== undefined) updates.sort_order = sort_order;

    if (Object.keys(updates).length === 0 && !req.file) {
      return sendError(res, "Tidak ada data yang diubah.", 400);
    }

    if (req.file) {
      const uploaded = await uploadImageToStorage(req.file, "homepage");
      uploadedUrl = uploaded.publicUrl;
      updates.image_path = uploadedUrl;
      oldImageToDelete = existing[0].image_path;
    }

    const setClauses = Object.keys(updates).map((key) => `${key} = ?`).join(", ");
    await pool.query(`UPDATE homepage_photos SET ${setClauses} WHERE id = ?`, [...Object.values(updates), req.params.id]);

    if (oldImageToDelete) await deleteImageFromStorage(oldImageToDelete);

    const [rows] = await pool.query("SELECT * FROM homepage_photos WHERE id = ?", [req.params.id]);
    return sendSuccess(res, "Foto homepage berhasil diperbarui.", mapPhoto(req, rows[0]));
  } catch (error) {
    if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const [existing] = await pool.query("SELECT * FROM homepage_photos WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Foto homepage tidak ditemukan.");

    await pool.query("DELETE FROM homepage_photos WHERE id = ?", [req.params.id]);
    await deleteImageFromStorage(existing[0].image_path);

    return sendSuccess(res, "Foto homepage berhasil dihapus.");
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, create, update, remove };
