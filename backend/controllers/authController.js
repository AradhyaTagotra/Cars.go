const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const logger = require("../config/logger");
const { ROLES } = require("../constants/roles");

async function login(req, res) {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );
    if (result.rows.length === 0) {
      logger.warn("Login failed: unknown email");
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = result.rows[0];
    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      logger.warn(`Login failed: wrong password for user id ${user.id}`);
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({ message: "Login successful", token, role: user.role, email: user.email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createAdmin(req, res) {
  if (req.user.role !== ROLES.ROOT) {
    return res.status(403).json({ error: "Only the root user can create admin accounts" });
  }
  const { email, password } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (email, password_hash, role) VALUES ($1,$2,$3) RETURNING email, id , role",
      [email, hashedPassword, ROLES.ADMIN]
    );
    res.json({ message: "Admin created successfully", user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { login, createAdmin };