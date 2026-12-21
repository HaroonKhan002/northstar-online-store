const express = require("express");
const db = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get("/", async (req, res) => {
  const [rows] = await db.query("SELECT * FROM categories ORDER BY name");
  res.json(rows);
});

router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Category name is required." });
  try {
    const [result] = await db.query("INSERT INTO categories (name) VALUES (?)", [name.trim()]);
    res.status(201).json({ id: result.insertId, message: "Category added." });
  } catch (error) {
    res.status(400).json({ message: "Category could not be added. It may already exist." });
  }
});

router.put("/:id", requireAuth, requireAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Category name is required." });
  try {
    const [result] = await db.query("UPDATE categories SET name=? WHERE id=?", [name.trim(), req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category updated." });
  } catch (error) {
    res.status(400).json({ message: "Could not update category." });
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM categories WHERE id=?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category deleted." });
  } catch (error) {
    res.status(400).json({ message: "Category is being used by products. Move those products first." });
  }
});

module.exports = router;
