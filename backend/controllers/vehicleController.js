const pool = require("../config/db");
const logger = require("../config/logger");
const s3 = require("../config/s3");
const { DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { getS3Key } = require("../helpers");

async function getVehicles(req, res) {
  try {
    const vehiclesResult = await pool.query(`
      SELECT
        vehicle.id,
        vehicle.summary,
        vehicle.description,
        make.name AS make,
        vehicle.model,
        status.name AS status,
        gearbox_type.name AS gearbox_type,
        fuel_type.name AS fuel_type,
        body_type.name AS body_type,
        vehicle.mileage,
        vehicle.price,
        vehicle.no_of_doors,
        vehicle.no_of_seats,
        vehicle.first_registration_year
      FROM vehicle
      LEFT JOIN make ON vehicle.make = make.id
      LEFT JOIN status ON vehicle.status = status.id
      LEFT JOIN gearbox_type ON vehicle.gearbox_type = gearbox_type.id
      LEFT JOIN fuel_type ON vehicle.fuel_type = fuel_type.id
      LEFT JOIN body_type ON vehicle.body_type = body_type.id
    `);

    const imagesResult = await pool.query('SELECT * FROM vehicle_images');
    const vehiclesWithImages = vehiclesResult.rows.map(vehicle => ({
      ...vehicle,
      images: imagesResult.rows.filter(img => img.vehicleid === vehicle.id),
    }));
    res.json(vehiclesWithImages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getVehicleById(req, res) {
  try {
    const { id } = req.params;

    const vehicleResult = await pool.query(`
  SELECT
    vehicle.id,
    vehicle.summary,
    vehicle.description,
    vehicle.make AS make_id,
    make.name AS make,
    vehicle.model,
    vehicle.status AS status_id,
    status.name AS status,
    vehicle.gearbox_type AS gearbox_type_id,
    gearbox_type.name AS gearbox_type,
    vehicle.fuel_type AS fuel_type_id,
    fuel_type.name AS fuel_type,
    vehicle.body_type AS body_type_id,
    body_type.name AS body_type,
    vehicle.mileage,
    vehicle.price,
    vehicle.no_of_doors,
    vehicle.no_of_seats,
    vehicle.first_registration_year
  FROM vehicle
  LEFT JOIN make ON vehicle.make = make.id
  LEFT JOIN status ON vehicle.status = status.id
  LEFT JOIN gearbox_type ON vehicle.gearbox_type = gearbox_type.id
  LEFT JOIN fuel_type ON vehicle.fuel_type = fuel_type.id
  LEFT JOIN body_type ON vehicle.body_type = body_type.id
  WHERE vehicle.id = $1
`, [id]);

    if (vehicleResult.rows.length === 0) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    const imagesResult = await pool.query(
      "SELECT * FROM vehicle_images WHERE vehicleid = $1",
      [id]
    );

    res.json({
      ...vehicleResult.rows[0],
      images: imagesResult.rows
    });
  } catch (err) {
    logger.error("Get vehicle failed", { vehicleId: req.params.id, error: err.message });
    res.status(500).json({ error: "Server error" });
  }
}

async function createVehicle(req, res) {
  if (req.user.role !== "root" && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only admin can add listings" });
  }

  const {
    summary, description, make, model, status, gearbox_type,
    fuel_type, body_type, mileage, price, no_of_seats, no_of_doors, first_registration_year
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO vehicle
    (summary, description, make, model, status, gearbox_type,
    fuel_type, body_type, mileage, price, no_of_seats, no_of_doors, first_registration_year)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10 ,$11, $12, $13)
    RETURNING *`,
      [summary, description, make, model, status, gearbox_type,
        fuel_type, body_type, mileage, price, no_of_seats, no_of_doors, first_registration_year]
    );
    
    res.json({ message: "Vehicle created successfully", vehicle: result.rows[0] });
  }
  catch (err) {
    res.status(500).json({ error: err.message });
    
  }
}

async function updateVehicle(req, res) {
  if (req.user.role !== "root" && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only admin can edit listings" });
  }

  const { id } = req.params;
  const {
    summary, description, make, model, status, gearbox_type,
    fuel_type, body_type, mileage, price
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE vehicle SET
      summary = $1, description = $2, make = $3, model = $4, status = $5,
      gearbox_type = $6, fuel_type = $7, body_type = $8, mileage = $9, price = $10,
      updated_at = NOW()
      WHERE id = $11
      RETURNING *`,
      [summary, description, make, model, status, gearbox_type, fuel_type, body_type, mileage, price, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Vehicle not found" });
    }

    res.json({ message: "Vehicle updated successfully", vehicle: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteVehicle(req, res) {
  if (req.user.role !== "root" && req.user.role !== "admin") {
    
    return res.status(403).json({ error: "Only admins can delete listings" });
  }

  const { id } = req.params;

  try {
        const images = await pool.query(
      "SELECT imagepath FROM vehicle_images WHERE vehicleid = $1",
      [id]
    );

    for (const img of images.rows) {
      const key = getS3Key(img.imagepath, process.env.AWS_S3_BUCKET, process.env.AWS_REGION);
      if (key) {
        await s3.send(new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
        }));
      }
    }
    await pool.query("DELETE FROM vehicle_images WHERE vehicleid = $1", [id]);

    const result = await pool.query(
      "DELETE FROM vehicle WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Vehicle not found" });
      
    }

    res.json({ message: "Vehicle deleted successfully" });
  } catch (err) {
    
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle };