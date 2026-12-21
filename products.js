const express = require("express");
const db = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// Public product list supports simple search and category filtering.
router.get("/", async (req, res) => {
  try {
    const { search = "", category = "" } = req.query;
    let sql = `SELECT p.*, c.name AS category_name
               FROM products p LEFT JOIN categories c ON p.category_id = c.id
               WHERE p.is_active = 1`;
    const params = [];

    if (search) {
      sql += " AND (p.name LIKE ? OR p.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      sql += " AND p.category_id = ?";
      params.push(Number(category));
    }
    sql += " ORDER BY p.created_at DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load products." });
  }
});

router.get("/:id", async (req, res) => {
  const [rows] = await db.query(
    `SELECT p.*, c.name AS category_name FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = ? AND p.is_active = 1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ message: "Product not found." });
  res.json(rows[0]);
});

// Admin-only product creation.
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, stock, category_id, image_url } = req.body;
    if (!name || Number(price) < 0 || Number(stock) < 0) {
      return res.status(400).json({ message: "Name, valid price and stock are required." });
    }
    const [result] = await db.query(
      `INSERT INTO products (name, description, price, stock, category_id, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), description || "", Number(price), Number(stock), category_id || null, image_url || ""]
    );
    res.status(201).json({ id: result.insertId, message: "Product added." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not add product." });
  }
});

router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, stock, category_id, image_url } = req.body;
    if (!name || Number(price) < 0 || Number(stock) < 0) {
      return res.status(400).json({ message: "Name, valid price and stock are required." });
    }
    const [result] = await db.query(
      `UPDATE products SET name=?, description=?, price=?, stock=?, category_id=?, image_url=?
       WHERE id=?`,
      [name.trim(), description || "", Number(price), Number(stock), category_id || null, image_url || "", req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product updated." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update product." });
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  // Soft delete keeps old order history valid.
  const [result] = await db.query("UPDATE products SET is_active = 0 WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: "Product not found." });
  res.json({ message: "Product deleted." });
});

module.exports = router;
