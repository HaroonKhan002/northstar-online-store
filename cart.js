const express = require("express");
const db = require("../config/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// Cart rows are stored in SQL for each signed-in customer.
router.get("/", async (req, res) => {
  const [rows] = await db.query(
    `SELECT c.product_id, c.quantity, p.name, p.price, p.stock, p.image_url
     FROM cart c JOIN products p ON c.product_id = p.id
     WHERE c.user_id = ? AND p.is_active = 1`,
    [req.user.id]
  );
  res.json(rows);
});

router.post("/", async (req, res) => {
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity || 1);
  if (!productId || quantity < 1) return res.status(400).json({ message: "Invalid product or quantity." });

  const [products] = await db.query("SELECT id, stock, is_active FROM products WHERE id=?", [productId]);
  if (!products.length || !products[0].is_active) return res.status(404).json({ message: "Product not found." });
  if (products[0].stock < quantity) return res.status(400).json({ message: "Not enough stock available." });

  await db.query(
    `INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
    [req.user.id, productId, quantity]
  );
  res.json({ message: "Added to cart." });
});

router.put("/:productId", async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "Quantity must be at least 1." });
  const [products] = await db.query("SELECT stock FROM products WHERE id=?", [req.params.productId]);
  if (!products.length) return res.status(404).json({ message: "Product not found." });
  if (quantity > products[0].stock) return res.status(400).json({ message: "Quantity exceeds available stock." });
  await db.query("UPDATE cart SET quantity=? WHERE user_id=? AND product_id=?", [quantity, req.user.id, req.params.productId]);
  res.json({ message: "Cart updated." });
});

router.delete("/:productId", async (req, res) => {
  await db.query("DELETE FROM cart WHERE user_id=? AND product_id=?", [req.user.id, req.params.productId]);
  res.json({ message: "Item removed." });
});

module.exports = router;
