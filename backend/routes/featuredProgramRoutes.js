const express = require("express");
const router = express.Router();
const { getAll, create, update, remove } = require("../controllers/featuredProgramController");
const { verifyToken, requirePermission } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { featuredProgramValidator, updateFeaturedProgramValidator } = require("../validators/contentValidator");
const { uploadFeatured } = require("../utils/upload");

router.get("/", getAll);

router.post(
  "/",
  verifyToken,
  requirePermission("program_unggulan"),
  uploadFeatured.single("image"),
  featuredProgramValidator,
  validate,
  create
);

router.put(
  "/:id",
  verifyToken,
  requirePermission("program_unggulan"),
  uploadFeatured.single("image"),
  updateFeaturedProgramValidator,
  validate,
  update
);

router.delete("/:id", verifyToken, requirePermission("program_unggulan"), remove);

module.exports = router;
