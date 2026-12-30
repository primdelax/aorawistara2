const express = require("express");
const router = express.Router();
const { getSettings, updateSettings } = require("../controllers/settingsController");
const { verifyToken, requirePermission } = require("../middleware/auth");

router.get("/", getSettings); // publik (hanya mengembalikan ALLOWED_KEYS)
router.put("/", verifyToken, requirePermission("pengaturan"), updateSettings);

module.exports = router;
