const WebSocket = require("ws");

class WSManager {
  constructor() {
    this.wss = null;
  }

  /**
   * @param {http.Server} server
   */
  attach(server) {
    this.wss = new WebSocket.Server({ server, path: "/ws" });

    this.wss.on("connection", (ws, req) => {
      const ip = req.socket.remoteAddress;
      console.log(
        `[WS] Client connected (${ip}). Total: ${this.wss.clients.size}`,
      );

      ws.send(
        JSON.stringify({
          type: "connected",
          message: "Real-time order stream active",
        }),
      );

      ws.on("close", () => {
        console.log(
          `[WS] Client disconnected. Total: ${this.wss.clients.size}`,
        );
      });

      ws.on("error", (err) => {
        console.error("[WS] Client error:", err.message);
      });
    });

    console.log("[WS] WebSocket server attached at /ws");
  }

  /**
   * @param {object} payload
   */
  broadcast(payload) {
    if (!this.wss) return;
    const message = JSON.stringify(payload);
    let sent = 0;
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
        sent++;
      }
    });
    console.log(
      `[WS] Broadcasted to ${sent} client(s):`,
      payload.type,
      payload.event || "",
    );
  }

  get clientCount() {
    return this.wss ? this.wss.clients.size : 0;
  }
}

module.exports = new WSManager();
