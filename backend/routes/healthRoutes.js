const express = require("express");
const { testDb } = require("../controllers/healthController");

const router = express.Router();
router.get("/test-db", testDb);

module.exports = router;