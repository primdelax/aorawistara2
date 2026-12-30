const express = require("express");
const router = express.Router();
const { getAll, create, update, remove } = require("../controllers/testimonialController");
const { verifyToken, requirePermission } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { testimonialValidator, updateTestimonialValidator } = require("../validators/contentValidator");
const { uploadTestimonial } = require("../utils/upload");

router.get("/", getAll);

router.post(
  "/",
  verifyToken,
  requirePermission("testimoni"),
  uploadTestimonial.single("image"),
  testimonialValidator,
  validate,
  create
);

router.put(
  "/:id",
  verifyToken,
  requirePermission("testimoni"),
  uploadTestimonial.single("image"),
  updateTestimonialValidator,
  validate,
  update
);

router.delete("/:id", verifyToken, requirePermission("testimoni"), remove);

module.exports = router;
