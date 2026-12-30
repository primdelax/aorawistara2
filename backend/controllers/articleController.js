const { pool } = require("../config/database");
const { sendSuccess, sendCreated, sendPaginated, sendError, sendNotFound } = require("../utils/response");
const { generateSlug, getPagination, buildPaginationMeta } = require("../utils/helpers");
const { buildImageUrl, uploadImageToStorage, deleteImageFromStorage } = require("../utils/upload");

/**
 * GET /api/articles
 */
const getAll = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query.page, req.query.limit);
    const { status, category_id, author_id, search } = req.query;

    let whereClause = "WHERE 1=1";
    const params = [];

    // Non-admin hanya bisa lihat yang published
    if (!req.user || req.user.role !== "admin") {
      whereClause += " AND a.status = 'published'";
    } else if (status) {
      whereClause += " AND a.status = ?";
      params.push(status);
    }

    if (category_id) {
      whereClause += " AND a.category_id = ?";
      params.push(category_id);
    }
    if (author_id) {
      whereClause += " AND a.author_id = ?";
      params.push(author_id);
    }
    if (search) {
      whereClause += " AND (a.title ILIKE ? OR a.excerpt ILIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM articles a ${whereClause}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT a.id, a.title, a.slug, a.excerpt, a.cover_image, a.status,
              a.views, a.published_at, a.created_at, a.updated_at,
              c.name as category_name, u.name as author_name
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN users u ON a.author_id = u.id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const data = rows.map((r) => ({
      ...r,
      cover_image_url: r.cover_image ? buildImageUrl(req, r.cover_image) : null,
    }));

    return sendPaginated(res, "Data artikel berhasil diambil.", data, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/articles/:id
 */
const getOne = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, c.name as category_name, u.name as author_name
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN users u ON a.author_id = u.id
       WHERE a.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) return sendNotFound(res, "Artikel tidak ditemukan.");
    if (rows[0].status !== "published" && (!req.user || req.user.role !== "admin")) {
      return sendNotFound(res, "Artikel tidak ditemukan.");
    }

    // Increment views
    await pool.query("UPDATE articles SET views = views + 1 WHERE id = ?", [req.params.id]);

    return sendSuccess(res, "Detail artikel berhasil diambil.", {
      ...rows[0],
      cover_image_url: rows[0].cover_image ? buildImageUrl(req, rows[0].cover_image) : null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/articles/slug/:slug
 */
const getBySlug = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, c.name as category_name, u.name as author_name
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN users u ON a.author_id = u.id
       WHERE a.slug = ?`,
      [req.params.slug]
    );

    if (rows.length === 0) return sendNotFound(res, "Artikel tidak ditemukan.");
    if (rows[0].status !== "published" && (!req.user || req.user.role !== "admin")) {
      return sendNotFound(res, "Artikel tidak ditemukan.");
    }

    await pool.query("UPDATE articles SET views = views + 1 WHERE id = ?", [rows[0].id]);

    return sendSuccess(res, "Detail artikel berhasil diambil.", {
      ...rows[0],
      cover_image_url: rows[0].cover_image ? buildImageUrl(req, rows[0].cover_image) : null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/articles
 */
const create = async (req, res, next) => {
  let uploadedUrl = null;
  try {
    const { title, content, excerpt, status, category_id } = req.body;
    const slug = generateSlug(title);

    if (req.file) {
      const uploaded = await uploadImageToStorage(req.file, "articles");
      uploadedUrl = uploaded.publicUrl;
    }

    const publishedAt = status === "published" ? new Date() : null;

    const [result] = await pool.query(
      `INSERT INTO articles (title, slug, excerpt, content, cover_image, status, category_id, author_id, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, slug, excerpt || null, content, uploadedUrl, status || "draft",
       category_id || null, req.user.id, publishedAt]
    );

    const [rows] = await pool.query("SELECT * FROM articles WHERE id = ?", [result.insertId]);

    return sendCreated(res, "Artikel berhasil dibuat.", {
      ...rows[0],
      cover_image_url: rows[0].cover_image ? buildImageUrl(req, rows[0].cover_image) : null,
    });
  } catch (error) {
    if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    next(error);
  }
};

/**
 * PUT /api/articles/:id
 */
const update = async (req, res, next) => {
  let uploadedUrl = null;
  let oldImageToDelete = null;
  try {
    const [existing] = await pool.query("SELECT * FROM articles WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Artikel tidak ditemukan.");

    const { title, content, excerpt, status, category_id } = req.body;
    const updates = {};

    if (title) { updates.title = title; updates.slug = generateSlug(title); }
    if (content !== undefined) updates.content = content;
    if (excerpt !== undefined) updates.excerpt = excerpt;
    if (category_id !== undefined) updates.category_id = category_id || null;
    if (status) {
      updates.status = status;
      if (status === "published" && existing[0].status === "draft") {
        updates.published_at = new Date();
      }
    }

    if (Object.keys(updates).length === 0 && !req.file) {
      return sendError(res, "Tidak ada data yang diubah.", 400);
    }

    if (req.file) {
      const uploaded = await uploadImageToStorage(req.file, "articles");
      uploadedUrl = uploaded.publicUrl;
      updates.cover_image = uploadedUrl;
      oldImageToDelete = existing[0].cover_image;
    }

    const setClauses = Object.keys(updates).map((k) => `${k} = ?`).join(", ");
    await pool.query(`UPDATE articles SET ${setClauses} WHERE id = ?`, [...Object.values(updates), req.params.id]);

    if (oldImageToDelete) await deleteImageFromStorage(oldImageToDelete);

    const [rows] = await pool.query("SELECT * FROM articles WHERE id = ?", [req.params.id]);

    return sendSuccess(res, "Artikel berhasil diperbarui.", {
      ...rows[0],
      cover_image_url: rows[0].cover_image ? buildImageUrl(req, rows[0].cover_image) : null,
    });
  } catch (error) {
    if (uploadedUrl) await deleteImageFromStorage(uploadedUrl);
    next(error);
  }
};

/**
 * DELETE /api/articles/:id
 */
const remove = async (req, res, next) => {
  try {
    const [existing] = await pool.query("SELECT * FROM articles WHERE id = ?", [req.params.id]);
    if (existing.length === 0) return sendNotFound(res, "Artikel tidak ditemukan.");

    await pool.query("DELETE FROM articles WHERE id = ?", [req.params.id]);
    if (existing[0].cover_image) await deleteImageFromStorage(existing[0].cover_image);

    return sendSuccess(res, "Artikel berhasil dihapus.");
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getOne, getBySlug, create, update, remove };
