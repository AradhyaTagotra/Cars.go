const express = require("express");
const { getLookups } = require("../controllers/lookupController");

const router = express.Router();
router.get("/lookups", getLookups);

module.exports = router;