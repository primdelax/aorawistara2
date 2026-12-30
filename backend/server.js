require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

const { connectDB, pgPool } = require("./config/database");
const { ensureDatabaseSchema } = require("./config/migrations");
const { errorHandler, notFound } = require("./middleware/errorHandler");

// Route imports
const authRoutes = require("./routes/authRoutes");
const programRoutes = require("./routes/programRoutes");
const galleryRoutes = require("./routes/galleryRoutes");
const articleRoutes = require("./routes/articleRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const settingsRoutes = require("./routes/settingsRoutes"); // ✅ TAMBAHAN
const homepagePhotoRoutes = require("./routes/homepagePhotoRoutes");
const featuredProgramRoutes = require("./routes/featuredProgramRoutes");
const testimonialRoutes = require("./routes/testimonialRoutes");

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// ================================================
// SECURITY MIDDLEWARE
// ================================================
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // Izinkan gambar diakses frontend
  })
);

// ================================================
// CORS
// ================================================
const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : null,
].filter(Boolean);

const devOrigins =
  process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:5173", "http://localhost:3000", "http://localhost:5174"];

const allowedOrigins = Array.from(
  new Set([
    ...(process.env.FRONTEND_URL || "")
      .split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean),
    ...vercelOrigins,
    ...devOrigins,
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (Postman, curl, server-to-server, same-origin GET)
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
        callback(null, true);
      } else {
        const err = new Error(`CORS: Origin '${origin}' tidak diizinkan.`);
        err.statusCode = 403;
        callback(err);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ================================================
// RATE LIMITER
// ================================================
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 menit
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak request. Coba lagi setelah 15 menit.",
  },
});

// Rate limit ketat untuk auth
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: "Terlalu banyak percobaan login. Coba lagi setelah 15 menit.",
  },
});

app.use("/api/", limiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// ================================================
// GENERAL MIDDLEWARE
// ================================================
app.use(compression());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ================================================
// STATIC FILES (uploads lokal hanya untuk cadangan development non-Vercel)
// Upload baru disimpan permanen di Supabase Storage.
// ================================================
if (!process.env.VERCEL) {
  app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"), {
      maxAge: "7d",
      etag: true,
    })
  );
}

// ================================================
// INISIALISASI DATABASE (sekali per proses/instance)
// Di Vercel tidak ada app.listen, jadi koneksi + pemeriksaan skema
// dijalankan malas (lazy) pada request /api pertama. Kegagalan
// inisialisasi menghasilkan respons error JSON, bukan crash function.
// ================================================
let initPromise = null;
const ensureInitialized = () => {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      if (process.env.SKIP_SCHEMA_CHECK !== "true") {
        await ensureDatabaseSchema();
      }
    })().catch((error) => {
      initPromise = null; // beri kesempatan mencoba lagi di request berikut
      throw error;
    });
  }
  return initPromise;
};

app.use("/api", async (req, res, next) => {
  if (req.path === "/health") return next();
  try {
    await ensureInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

// ================================================
// HEALTH CHECK
// ================================================
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "🎉 Aora API is running!",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    docs: "Lihat README.md untuk dokumentasi API",
  });
});

app.get("/api/health", async (req, res) => {
  let dbStatus = "connected";
  let httpStatus = 200;

  try {
    await pgPool.query("SELECT 1");
  } catch (error) {
    console.error("Health check DB error:", error.message);
    dbStatus = "disconnected";
    httpStatus = 503;
  }

  res.status(httpStatus).json({
    success: httpStatus === 200,
    message: httpStatus === 200 ? "Server sehat!" : "Koneksi database bermasalah.",
    database: dbStatus,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString(),
  });
});

// ================================================
// ROUTES
// ================================================
app.use("/api/auth", authRoutes);
app.use("/api/programs", programRoutes);
app.use("/api/galleries", galleryRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/settings", settingsRoutes); // ✅ TAMBAHAN
app.use("/api/homepage-photos", homepagePhotoRoutes);
app.use("/api/featured-programs", featuredProgramRoutes);
app.use("/api/testimonials", testimonialRoutes);

// ================================================
// ERROR HANDLING
// ================================================
app.use(notFound);
app.use(errorHandler);

// ================================================
// START SERVER
// ================================================
const startServer = async () => {
  await ensureInitialized();
  app.listen(PORT, () => {
    console.log("\n");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  🚀 Aora Backend API");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`  🌐 URL      : http://localhost:${PORT}`);
    console.log(`  📦 ENV      : ${process.env.NODE_ENV}`);
    console.log(`  🗄️  Database : PostgreSQL (Supabase)`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error("❌ Gagal menjalankan server:", error.message);
    console.error(
      "Periksa DATABASE_URL (connection string Supabase mode Transaction pooler) lalu coba lagi."
    );
    process.exit(1);
  });
}

module.exports = app;
module.exports.ensureInitialized = ensureInitialized;
