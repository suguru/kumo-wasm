import { createServer } from "node:http";
import { Worker } from "node:worker_threads";
import { once } from "node:events";
import { buffer } from "node:stream/consumers";

export async function startKumo({ port = 0 } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new RangeError("port must be an integer between 0 and 65535");
  }
  const worker = new Worker(new URL("./worker.js", import.meta.url), { execArgv: [] });
  const pending = new Map();
  let sequence = 0;
  let closing;
  const server = createServer(async (req, res) => {
    const id = ++sequence;
    try {
      const body = await buffer(req);
      if (closing || res.destroyed) return res.destroy();
      pending.set(id, res);
      res.once("close", () => pending.delete(id));
      worker.postMessage({
        id, method: req.method, path: req.url, host: req.headers.host || "localhost",
        headers: req.rawHeaders, body,
      });
    } catch {
      res.writeHead(400).end();
    }
  });

  function close() {
    if (!closing) {
      closing = Promise.all([
        new Promise(resolve => server.close(() => resolve())),
        worker.terminate(),
      ]).then(() => {});
      server.closeAllConnections();
      pending.clear();
    }
    return closing;
  }

  try {
    worker.on("error", close);
    worker.on("exit", close);
    await new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", () => reject(new Error("Kumo stopped during startup")));
    });
    worker.on("message", ({ id, status, headers, body, error }) => {
      const res = pending.get(id);
      if (!res) return;
      pending.delete(id);
      try {
        if (error) throw new Error(error);
        res.writeHead(status, JSON.parse(headers));
        res.end(body);
      } catch {
        if (!res.headersSent) res.writeHead(500);
        res.end("Kumo request failed");
      }
    });
    const listening = once(server, "listening");
    server.listen(port, "127.0.0.1");
    await listening;
    return { endpoint: `http://127.0.0.1:${server.address().port}`, close };
  } catch (error) {
    await close();
    throw error;
  }
}
