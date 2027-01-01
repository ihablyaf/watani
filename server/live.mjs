import { WebSocketServer } from "ws";
import { canRead } from "../workflow.js";
// Only send an invalidation. All data is retrieved through the authorized HTTP API.
export function attachLive(app, db) {
  const lookup = db.prepare(
    "SELECT id,role,region,demo='casa' AS casaDemo FROM users JOIN sessions ON uid=id WHERE token=? AND expiry>?",
  );
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 256,
    perMessageDeflate: false,
  });
  const listen = app.listen.bind(app);
  app.listen = (...args) => {
    const server = listen(...args);
    server.on("upgrade", (req, socket, head) => {
      if (req.url !== "/api/live") return socket.destroy();
      wss.handleUpgrade(req, socket, head, (ws) => {
        const timer = setTimeout(() => ws.close(1008), 7000);
        timer.unref();
        ws.once("message", (buf) => {
          clearTimeout(timer);
          const key = buf.toString();
          if (!lookup.get(key, Date.now())) return ws.close(1008);
          ws.key = key;
          ws.send("refresh");
        });
        ws.on("error", () => ws.terminate());
      });
    });
    return server;
  };
  return (current, previous, staffOnly = false) => {
    for (const ws of wss.clients) {
      if (!ws.key || ws.readyState !== 1) continue;
      const u = lookup.get(ws.key, Date.now());
      if (!u) {
        ws.close(1008);
        continue;
      }
      if (staffOnly && ["citoyen", "national"].includes(u.role)) continue;
      if (
        !current ||
        u.role === "national" ||
        canRead(u, current) ||
        (previous && canRead(u, previous))
      )
        ws.send("refresh");
    }
  };
}
