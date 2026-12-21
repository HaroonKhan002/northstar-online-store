const express = require("express");
const db = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/dashboard", async (req, res) => {
  const [[products]] = await db.query("SELECT COUNT(*) AS total FROM products WHERE is_active=1");
  const [[categories]] = await db.query("SELECT COUNT(*) AS total FROM categories");
  const [[customers]] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role='customer'");
  const [[orders]] = await db.query("SELECT COUNT(*) AS total FROM orders");
  res.json({
    products: products.total,
    categories: categories.total,
    customers: customers.total,
    orders: orders.total
  });
});

router.get("/customers", async (req, res) => {
  const [rows] = await db.query(
    "SELECT id, name, email, created_at FROM users WHERE role='customer' ORDER BY created_at DESC"
  );
  res.json(rows);
});

module.exports = router;
