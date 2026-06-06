require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});
const { pool } = require("../db");

const sampleOrders = [
  {
    customer_name: "Alice Johnson",
    product_name: "Wireless Headphones",
    status: "delivered",
  },
  {
    customer_name: "Bob Martinez",
    product_name: "Mechanical Keyboard",
    status: "shipped",
  },
  {
    customer_name: "Carol White",
    product_name: "USB-C Hub",
    status: "pending",
  },
  {
    customer_name: "David Lee",
    product_name: "Standing Desk Mat",
    status: "pending",
  },
  { customer_name: "Eva Chen", product_name: "4K Monitor", status: "shipped" },
];

async function seed() {
  try {
    console.log("[Seed] Inserting sample orders…");
    for (const o of sampleOrders) {
      const [result] = await pool.execute(
        "INSERT INTO orders (customer_name, product_name, status) VALUES (?, ?, ?)",
        [o.customer_name, o.product_name, o.status],
      );
      console.log(
        `  ✓ Order #${result.insertId} — ${o.customer_name} (${o.status})`,
      );
    }
    console.log("\n[Seed] Sample data inserted!");
  } catch (err) {
    console.error("[Seed] Error:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
