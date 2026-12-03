const express = require("express");
const router = express.Router();
router.use(require("./lookupRoutes"));
router.use(require("./healthRoutes"));

module.exports= router;