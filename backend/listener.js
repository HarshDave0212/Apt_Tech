const mysql = require("mysql2/promise");
const { dbConfig } = require("./db");
const wsManager = require("./wsManager");

const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS) || 500;

let conn = null;
let pollTimer = null;
let running = false;

async function connect() {
  try {
    conn = await mysql.createConnection(dbConfig);
    console.log(
      `[Listener] MySQL change-queue listener connected (poll every ${POLL_INTERVAL_MS}ms)`,
    );
    schedulePoll();
  } catch (err) {
    console.error("[Listener] Failed to connect:", err.message);
    scheduleReconnect();
  }
}

function schedulePoll() {
  if (pollTimer) return;
  pollTimer = setInterval(poll, POLL_INTERVAL_MS);
}

async function poll() {
  if (running) return;
  running = true;
  try {
    const [rows] = await conn.execute(
      `SELECT id, event_type, order_id,
              customer_name, product_name, status, updated_at
       FROM order_changes
       ORDER BY id ASC
       LIMIT 50`,
    );

    if (rows.length === 0) {
      running = false;
      return;
    }

    const ids = rows.map((r) => r.id);

    for (const row of rows) {
      const payload = {
        type: "order_change",
        event: row.event_type,
        data: {
          id: row.order_id,
          customer_name: row.customer_name,
          product_name: row.product_name,
          status: row.status,
          updated_at: row.updated_at,
        },
      };
      wsManager.broadcast(payload);
      console.log(`[Listener] → ${row.event_type} order #${row.order_id}`);
    }

    await conn.execute(
      `DELETE FROM order_changes WHERE id IN (${ids.map(() => "?").join(",")})`,
      ids,
    );
  } catch (err) {
    console.error("[Listener] Poll error:", err.message);

    clearInterval(pollTimer);
    pollTimer = null;
    try {
      await conn.end();
    } catch (_) {}
    conn = null;
    scheduleReconnect();
  } finally {
    running = false;
  }
}

function scheduleReconnect() {
  console.log("[Listener] Reconnecting in 5s…");
  setTimeout(connect, 5000);
}

module.exports = { connect };
