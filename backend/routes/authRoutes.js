const express = require("express");
const { login, createAdmin } = require("../controllers/authController");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();
router.post("/login", login);
router.post("/admin/create-admin", verifyToken, createAdmin);

module.exports = router;