const express = require("express");
const db = require("../config/db");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const { delivery_name, phone, address, city } = req.body;
  if (!delivery_name || !phone || !address || !city) {
    return res.status(400).json({ message: "Please complete all delivery fields." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [items] = await connection.query(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock
       FROM cart c JOIN products p ON c.product_id=p.id
       WHERE c.user_id=? AND p.is_active=1 FOR UPDATE`,
      [req.user.id]
    );

    if (!items.length) {
      await connection.rollback();
      return res.status(400).json({ message: "Your cart is empty." });
    }

    for (const item of items) {
      if (item.quantity > item.stock) throw new Error(`Not enough stock for ${item.name}.`);
    }

    const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const [orderResult] = await connection.query(
      `INSERT INTO orders (user_id, delivery_name, phone, address, city, total_amount, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
      [req.user.id, delivery_name, phone, address, city, total]
    );

    for (const item of items) {
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [orderResult.insertId, item.product_id, item.name, item.price, item.quantity]
      );
      await connection.query("UPDATE products SET stock = stock - ? WHERE id = ?", [item.quantity, item.product_id]);
    }

    await connection.query("DELETE FROM cart WHERE user_id=?", [req.user.id]);
    await connection.commit();
    res.status(201).json({ order_id: orderResult.insertId, total_amount: total, message: "Order placed successfully." });
  } catch (error) {
    await connection.rollback();
    res.status(400).json({ message: error.message || "Could not place order." });
  } finally {
    connection.release();
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  const [orders] = await db.query(
    "SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC",
    [req.user.id]
  );
  for (const order of orders) {
    const [items] = await db.query("SELECT * FROM order_items WHERE order_id=?", [order.id]);
    order.items = items;
  }
  res.json(orders);
});

router.get("/", requireAuth, requireAdmin, async (req, res) => {
  const [orders] = await db.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON o.user_id=u.id ORDER BY o.created_at DESC`
  );
  for (const order of orders) {
    const [items] = await db.query("SELECT * FROM order_items WHERE order_id=?", [order.id]);
    order.items = items;
  }
  res.json(orders);
});

router.get("/:id", requireAuth, async (req, res) => {
  const [orders] = await db.query(
    "SELECT * FROM orders WHERE id=? AND (user_id=? OR ?='admin')",
    [req.params.id, req.user.id, req.user.role]
  );
  if (!orders.length) return res.status(404).json({ message: "Order not found." });
  const [items] = await db.query("SELECT * FROM order_items WHERE order_id=?", [req.params.id]);
  res.json({ ...orders[0], items });
});

router.put("/:id/status", requireAuth, requireAdmin, async (req, res) => {
  const allowed = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status." });
  const [result] = await db.query("UPDATE orders SET status=? WHERE id=?", [req.body.status, req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: "Order not found." });
  res.json({ message: "Order status updated." });
});

module.exports = router;
