const crypto = require("crypto");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

const ALLOWED_FOLDERS = new Set([
  "gallery",
  "programs",
  "homepage",
  "featured",
  "testimonials",
  "articles",
  "avatars",
]);

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

let cachedClient = null;
let cachedConfigKey = null;

const getStorageConfig = () => {
  const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const bucket = (process.env.SUPABASE_STORAGE_BUCKET || "aora-uploads").trim();
  return { url, serviceRoleKey, bucket };
};

const isStorageConfigured = () => {
  const { url, serviceRoleKey, bucket } = getStorageConfig();
  return Boolean(url && serviceRoleKey && bucket);
};

const getStorageBucket = () => getStorageConfig().bucket;

const getSupabaseClient = () => {
  const { url, serviceRoleKey } = getStorageConfig();
  if (!url || !serviceRoleKey) {
    const err = new Error(
      "Supabase Storage belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment variable server."
    );
    err.statusCode = 503;
    err.expose = true;
    throw err;
  }

  const configKey = `${url}::${serviceRoleKey.length}`;
  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedConfigKey = configKey;
  }

  return cachedClient;
};

const normalizeMime = (mime) => {
  const lower = String(mime || "").toLowerCase();
  if (lower === "image/jpg") return "image/jpeg";
  return lower;
};

const resolveSafeExtension = (originalName, contentType) => {
  const extFromName = path.extname(String(originalName || "")).toLowerCase();
  if (ALLOWED_EXTS.has(extFromName)) {
    return extFromName;
  }
  return MIME_TO_EXT[contentType] || ".jpg";
};

/**
 * Upload file gambar (dari multer memoryStorage) ke Supabase Storage.
 * Mengembalikan { path, publicUrl, bucket }.
 */
const uploadImageToStorage = async (file, folder) => {
  if (!file || !file.buffer) {
    const err = new Error("File gambar tidak ditemukan atau kosong.");
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  if (!ALLOWED_FOLDERS.has(folder)) {
    const err = new Error(`Folder upload '${folder}' tidak diizinkan.`);
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  const contentType = normalizeMime(file.mimetype);
  if (!MIME_TO_EXT[contentType]) {
    const err = new Error("Format file tidak didukung. Gunakan: JPG, PNG, WEBP, GIF");
    err.statusCode = 400;
    err.expose = true;
    throw err;
  }

  const supabase = getSupabaseClient();
  const bucket = getStorageBucket();
  const ext = resolveSafeExtension(file.originalname, contentType);
  const objectPath = `${folder}/${folder}-${crypto.randomUUID()}${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, file.buffer, {
      contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    console.error("Supabase Storage upload error:", error.message);
    const err = new Error("Gagal mengupload file ke penyimpanan gambar.");
    err.statusCode = 502;
    err.expose = true;
    throw err;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  if (!data || !data.publicUrl) {
    const err = new Error("Gagal mendapatkan URL publik gambar.");
    err.statusCode = 502;
    err.expose = true;
    throw err;
  }

  return {
    path: objectPath,
    publicUrl: data.publicUrl,
    bucket,
  };
};

/**
 * Ekstrak path objek di dalam bucket Supabase Storage dari URL publik.
 * Mengembalikan null bila URL bukan milik bucket project ini (mis. Unsplash atau /gallery/*).
 */
const extractStorageObjectPath = (imageRef) => {
  if (!imageRef || typeof imageRef !== "string") return null;

  const trimmed = imageRef.trim();
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return null;
  }

  const { url, bucket } = getStorageConfig();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (url) {
    try {
      const configuredHost = new URL(url).host;
      if (parsed.host !== configuredHost) {
        return null;
      }
    } catch {
      return null;
    }
  } else if (!parsed.hostname.endsWith(".supabase.co")) {
    return null;
  }

  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = parsed.pathname.indexOf(marker);
  if (idx === -1) return null;

  const rawObjectPath = parsed.pathname.slice(idx + marker.length);
  if (!rawObjectPath) return null;

  const decoded = decodeURIComponent(rawObjectPath).replace(/^\/+/, "");
  if (!decoded || decoded.includes("..") || decoded.includes("\\")) {
    return null;
  }

  return decoded;
};

/**
 * Hapus objek gambar di Supabase Storage bila referensi mengarah ke bucket kita.
 * Kegagalan hapus dicatat ke log dan tidak menggagalkan request utama.
 */
const deleteImageFromStorage = async (imageRef) => {
  const objectPath = extractStorageObjectPath(imageRef);
  if (!objectPath) return false;
  if (!isStorageConfigured()) {
    console.warn("Supabase Storage belum dikonfigurasi; lewati penghapusan objek:", objectPath);
    return false;
  }

  try {
    const supabase = getSupabaseClient();
    const bucket = getStorageBucket();
    const { error } = await supabase.storage.from(bucket).remove([objectPath]);
    if (error) {
      console.error("Gagal menghapus objek Supabase Storage:", error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Gagal menghapus objek Supabase Storage:", error.message);
    return false;
  }
};

module.exports = {
  isStorageConfigured,
  getStorageBucket,
  uploadImageToStorage,
  extractStorageObjectPath,
  deleteImageFromStorage,
};
