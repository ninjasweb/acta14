import { createServer } from "node:http";
import { NODE_QUEUES } from "./queues";

const PORT = Number(process.env.WORKER_NODE_PORT ?? 8081);
const AGENT_VERSION = "0.1.0";

/**
 * worker-node (Fase 0): expone /health para el DoD del SDD §11. El loop de
 * consumo de colas pgmq se implementa en fases posteriores.
 */
const server = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        status: "ok",
        service: "worker-node",
        agent_version: AGENT_VERSION,
        queues: NODE_QUEUES,
        time: new Date().toISOString(),
      }),
    );
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[worker-node] healthcheck en http://localhost:${PORT}/health`);
  // eslint-disable-next-line no-console
  console.log(`[worker-node] colas registradas: ${NODE_QUEUES.join(", ")}`);
});
