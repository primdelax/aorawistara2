const express = require("express");
const router = express.Router();
const { getAll, create, update, remove } = require("../controllers/homepagePhotoController");
const { verifyToken, requirePermission } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { homepagePhotoValidator, updateHomepagePhotoValidator } = require("../validators/contentValidator");
const { uploadHomepage } = require("../utils/upload");

router.get("/", getAll);

router.post(
  "/",
  verifyToken,
  requirePermission("foto_homepage"),
  uploadHomepage.single("image"),
  homepagePhotoValidator,
  validate,
  create
);

router.put(
  "/:id",
  verifyToken,
  requirePermission("foto_homepage"),
  uploadHomepage.single("image"),
  updateHomepagePhotoValidator,
  validate,
  update
);

router.delete("/:id", verifyToken, requirePermission("foto_homepage"), remove);

module.exports = router;
