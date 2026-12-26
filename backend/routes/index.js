const express = require("express");
const router = express.Router();
router.use(require("./lookupRoutes"));
router.use(require("./healthRoutes"));
router.use(require("./authRoutes"));
router.use(require("./vehicleRoutes"));

module.exports= router;