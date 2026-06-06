const express = require("express");
const { pool } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      "SELECT * FROM orders ORDER BY updated_at DESC LIMIT 100",
    );
    res.json({ success: true, orders: rows });
  } catch (err) {
    console.error("[API] GET /orders error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM orders WHERE id = ?", [
      req.params.id,
    ]);
    if (!rows.length)
      return res.status(404).json({ success: false, error: "Order not found" });
    res.json({ success: true, order: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/", async (req, res) => {
  const { customer_name, product_name, status = "pending" } = req.body;
  if (!customer_name || !product_name) {
    return res.status(400).json({
      success: false,
      error: "customer_name and product_name are required",
    });
  }
  const validStatuses = ["pending", "shipped", "delivered"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error: `status must be one of: ${validStatuses.join(", ")}`,
    });
  }
  try {
    const [result] = await pool.execute(
      "INSERT INTO orders (customer_name, product_name, status) VALUES (?, ?, ?)",
      [customer_name, product_name, status],
    );
    const [rows] = await pool.execute("SELECT * FROM orders WHERE id = ?", [
      result.insertId,
    ]);
    res.status(201).json({ success: true, order: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch("/:id", async (req, res) => {
  const { customer_name, product_name, status } = req.body;
  const validStatuses = ["pending", "shipped", "delivered"];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      error: `status must be one of: ${validStatuses.join(", ")}`,
    });
  }
  try {
    const fields = [];
    const values = [];
    if (customer_name) {
      fields.push("customer_name = ?");
      values.push(customer_name);
    }
    if (product_name) {
      fields.push("product_name = ?");
      values.push(product_name);
    }
    if (status) {
      fields.push("status = ?");
      values.push(status);
    }
    if (!fields.length)
      return res
        .status(400)
        .json({ success: false, error: "No fields to update" });

    fields.push("updated_at = NOW()");
    values.push(req.params.id);

    const [result] = await pool.execute(
      `UPDATE orders SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, error: "Order not found" });

    const [rows] = await pool.execute("SELECT * FROM orders WHERE id = ?", [
      req.params.id,
    ]);
    res.json({ success: true, order: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM orders WHERE id = ?", [
      req.params.id,
    ]);
    if (!rows.length)
      return res.status(404).json({ success: false, error: "Order not found" });

    await pool.execute("DELETE FROM orders WHERE id = ?", [req.params.id]);
    res.json({ success: true, order: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
