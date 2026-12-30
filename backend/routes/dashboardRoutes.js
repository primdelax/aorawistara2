const express = require("express");
const router = express.Router();
const {
  getStats,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
} = require("../controllers/dashboardController");
const { verifyToken, isAdmin, requireFullAccess } = require("../middleware/auth");

router.use(verifyToken, isAdmin);

// Ringkasan statistik tersedia untuk semua akun admin aktif
// (panel ringkasan akun di dalamnya hanya dikirim bila Full Access).
router.get("/stats", getStats);

// Seluruh manajemen akun strictly khusus Full Access.
router.get("/users", requireFullAccess, getUsers);
router.post("/users", requireFullAccess, createUser);
router.put("/users/:id", requireFullAccess, updateUser);
router.delete("/users/:id", requireFullAccess, deleteUser);
router.patch("/users/:id/toggle-status", requireFullAccess, toggleUserStatus);

module.exports = router;
