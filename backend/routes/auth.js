const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function makeToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Customer registration. The public API always creates a customer, never an admin.
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ message: "Enter name, email and a password of at least 6 characters." });
    }

    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email.toLowerCase()]);
    if (existing.length) return res.status(409).json({ message: "This email is already registered." });

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')",
      [name.trim(), email.toLowerCase().trim(), passwordHash]
    );

    const user = { id: result.insertId, name: name.trim(), email: email.toLowerCase().trim(), role: "customer" };
    res.status(201).json({ token: makeToken(user), user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not register this account." });
  }
});

// Same login endpoint for customers and admins; role is checked by protected routes.
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });

    const [rows] = await db.query(
      "SELECT id, name, email, password_hash, role FROM users WHERE email = ?",
      [email.toLowerCase().trim()]
    );
    if (!rows.length) return res.status(401).json({ message: "Invalid email or password." });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ message: "Invalid email or password." });

    delete user.password_hash;
    res.json({ token: makeToken(user), user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not log in." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await db.query("SELECT id, name, email, role, created_at FROM users WHERE id = ?", [req.user.id]);
  if (!rows.length) return res.status(404).json({ message: "Account not found." });
  res.json({ user: rows[0] });
});

module.exports = router;
