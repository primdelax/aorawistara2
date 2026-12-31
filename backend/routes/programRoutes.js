const express = require("express");
const router = express.Router();
const { getAll, getOne, getBySlug, create, update, remove, updateTypeImage } = require("../controllers/programController");
const { verifyToken, requirePermission } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { programValidator, updateProgramValidator } = require("../validators/programValidator");
const { uploadProgram } = require("../utils/upload");

// GET /api/programs
router.get("/", getAll);

// GET /api/programs/slug/:slug
router.get("/slug/:slug", getBySlug);

// GET /api/programs/:id
router.get("/:id", getOne);

// POST /api/programs  (admin only)
router.post(
  "/",
  verifyToken,
  requirePermission("program"),
  uploadProgram.single("image"),
  programValidator,
  validate,
  create
);

// PUT /api/programs/types/:type/image  (wajib izin program / Full Access)
router.put(
  "/types/:type/image",
  verifyToken,
  requirePermission("program"),
  uploadProgram.single("image"),
  updateTypeImage
);

// PUT /api/programs/:id  (admin only)
router.put(
  "/:id",
  verifyToken,
  requirePermission("program"),
  uploadProgram.single("image"),
  updateProgramValidator,
  validate,
  update
);

// DELETE /api/programs/:id  (admin only)
router.delete("/:id", verifyToken, requirePermission("program"), remove);

module.exports = router;
