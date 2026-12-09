const pool = require("../config/db");

async function getLookups(req, res) {
  try {
    const [makes, statuses, gearboxTypes, fuelTypes, bodyTypes] = await Promise.all([
      pool.query("SELECT id, name FROM make ORDER BY name"),
      pool.query("SELECT id, name FROM status ORDER BY name"),
      pool.query("SELECT id, name FROM gearbox_type ORDER BY name"),
      pool.query("SELECT id, name FROM fuel_type ORDER BY name"),
      pool.query("SELECT id, name FROM body_type ORDER BY name"),
    ]);

    res.json({
      makes: makes.rows,
      statuses: statuses.rows,
      gearboxTypes: gearboxTypes.rows,
      fuelTypes: fuelTypes.rows,
      bodyTypes: bodyTypes.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getLookups };