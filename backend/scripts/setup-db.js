require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});
const mysql = require("mysql2/promise");

const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
const dbName = DB_NAME || "ordersdb";

async function setup() {
  const conn = await mysql.createConnection({
    host: DB_HOST || "localhost",
    port: parseInt(DB_PORT) || 3306,
    user: DB_USER || "root",
    password: DB_PASSWORD || "yourpassword",
  });

  try {
    console.log("[Setup] Connected to MySQL");

    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await conn.query(`USE \`${dbName}\``);
    console.log(`[Setup] ✓ Database "${dbName}" ready`);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        customer_name VARCHAR(255) NOT NULL,
        product_name  VARCHAR(255) NOT NULL,
        status        ENUM('pending','shipped','delivered') NOT NULL DEFAULT 'pending',
        updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                        ON UPDATE CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('[Setup] ✓ Table "orders" ready');

    await conn.query(`
      CREATE TABLE IF NOT EXISTS order_changes (
        id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        event_type    ENUM('INSERT','UPDATE','DELETE') NOT NULL,
        order_id      INT UNSIGNED NOT NULL,
        customer_name VARCHAR(255),
        product_name  VARCHAR(255),
        status        VARCHAR(20),
        updated_at    DATETIME(3),
        created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX idx_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log('[Setup] ✓ Table "order_changes" (change queue) ready');

    await conn.query(`DROP TRIGGER IF EXISTS orders_after_insert`);
    await conn.query(`DROP TRIGGER IF EXISTS orders_after_update`);
    await conn.query(`DROP TRIGGER IF EXISTS orders_after_delete`);

    await conn.query(`
      CREATE TRIGGER orders_after_insert
      AFTER INSERT ON orders
      FOR EACH ROW
      BEGIN
        INSERT INTO order_changes (event_type, order_id, customer_name, product_name, status, updated_at)
        VALUES ('INSERT', NEW.id, NEW.customer_name, NEW.product_name, NEW.status, NEW.updated_at);
      END
    `);
    console.log('[Setup] Trigger "orders_after_insert" created');

    await conn.query(`
      CREATE TRIGGER orders_after_update
      AFTER UPDATE ON orders
      FOR EACH ROW
      BEGIN
        INSERT INTO order_changes (event_type, order_id, customer_name, product_name, status, updated_at)
        VALUES ('UPDATE', NEW.id, NEW.customer_name, NEW.product_name, NEW.status, NEW.updated_at);
      END
    `);
    console.log('[Setup] Trigger "orders_after_update" created');

    await conn.query(`
      CREATE TRIGGER orders_after_delete
      AFTER DELETE ON orders
      FOR EACH ROW
      BEGIN
        INSERT INTO order_changes (event_type, order_id, customer_name, product_name, status, updated_at)
        VALUES ('DELETE', OLD.id, OLD.customer_name, OLD.product_name, OLD.status, OLD.updated_at);
      END
    `);
    console.log('[Setup] Trigger "orders_after_delete" created');

    console.log("\n[Setup] MySQL setup complete! Run: npm start");
  } catch (err) {
    console.error("[Setup] Error:", err.message);
    process.exit(1);
  } finally {
    await conn.end();
  }
}

setup();
