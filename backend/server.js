require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const path = require("path");

const wsManager = require("./wsManager");
const listener = require("./listener");
const ordersRouter = require("./routes/orders");

const PORT = process.env.PORT || 3000;

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "..", "client")));

app.use("/api/orders", ordersRouter);

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    wsClients: wsManager.clientCount,
    uptime: process.uptime(),
  });
});

const server = http.createServer(app);

wsManager.attach(server);

listener.connect().catch((err) => {
  console.error("[Server] Listener startup error:", err.message);
});

server.listen(PORT, () => {
  console.log(`
  Real-Time Orders Service - http://localhost:${PORT}
  `);
});
