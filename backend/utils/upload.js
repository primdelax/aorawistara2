const multer = require("multer");
const path = require("path");
const {
  uploadImageToStorage,
  deleteImageFromStorage,
} = require("./storage");

// Default 4 MB agar aman di bawah batas body 4.5 MB Vercel Serverless Functions
// (termasuk overhead multipart/form-data).
const DEFAULT_MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE, 10) || DEFAULT_MAX_FILE_SIZE;

// Gunakan memoryStorage: tidak menulis file ke disk lokal atau /tmp,
// sehingga kompatibel penuh dengan Vercel Serverless + Supabase Storage.
const memoryStorage = multer.memoryStorage();

// Filter: hanya gambar (MIME + ekstensi di-whitelist)
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const imageFilter = (req, file, cb) => {
  const mime = String(file.mimetype || "").toLowerCase();
  const ext = path.extname(String(file.originalname || "")).toLowerCase();
  if (ALLOWED_MIMES.has(mime) && (!ext || ALLOWED_EXTS.has(ext))) {
    cb(null, true);
  } else {
    cb(new Error("Format file tidak didukung. Gunakan: JPG, PNG, WEBP, GIF"), false);
  }
};

const createImageUploader = (maxSize = MAX_FILE_SIZE) =>
  multer({
    storage: memoryStorage,
    fileFilter: imageFilter,
    limits: { fileSize: maxSize },
  });

// Upload instances (tetap memakai nama ekspor lama agar route tidak perlu berubah)
const uploadGallery = createImageUploader();
const uploadProgram = createImageUploader();
const uploadHomepage = createImageUploader();
const uploadFeatured = createImageUploader();
const uploadTestimonial = createImageUploader();
const uploadArticle = createImageUploader();
const uploadAvatar = createImageUploader(2 * 1024 * 1024);

// Helper: build public URL untuk gambar.
// URL penuh (http/https, mis. Supabase Storage atau Unsplash) dan path absolut
// lokal (/gallery/...) dikembalikan apa adanya.
const buildImageUrl = (req, relativePath) => {
  if (!relativePath) return null;
  if (
    relativePath.startsWith("http://") ||
    relativePath.startsWith("https://") ||
    relativePath.startsWith("/")
  ) {
    return relativePath;
  }
  const protocol = req.protocol;
  const host = req.get("host");
  return `${protocol}://${host}/${relativePath.replace(/\\/g, "/")}`;
};

// Helper: hapus file di Supabase Storage (no-op aman untuk URL eksternal/statis).
const deleteFile = async (fileRef) => deleteImageFromStorage(fileRef);

module.exports = {
  MAX_FILE_SIZE,
  uploadGallery,
  uploadProgram,
  uploadHomepage,
  uploadFeatured,
  uploadTestimonial,
  uploadArticle,
  uploadAvatar,
  buildImageUrl,
  deleteFile,
  uploadImageToStorage,
  deleteImageFromStorage,
};
