const express = require("express");
const router = express.Router();
router.use(require("./lookupRoutes"));
router.use(require("./healthRoutes"));
router.use(require("./authRoutes"));

module.exports= router;