const express = require("express");
const verifyToken = require("../middleware/authMiddleware");
const {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require("../controllers/vehicleController");

const router = express.Router();
router.get("/vehicles", getVehicles);
router.get("/vehicles/:id", getVehicleById);
router.post("/vehicles", verifyToken, createVehicle);
router.put("/vehicles/:id", verifyToken, updateVehicle);
router.delete("/vehicles/:id", verifyToken, deleteVehicle);

module.exports = router;