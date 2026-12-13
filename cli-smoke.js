import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";

const child = spawn(process.execPath, ["node_modules/.bin/kumo-wasm", "--port", "0"], {
  stdio: ["ignore", "pipe", "inherit"],
  timeout: 15000,
});
const exited = once(child, "exit");
try {
  const lines = createInterface({ input: child.stdout });
  const { value } = await lines[Symbol.asyncIterator]().next();
  assert.match(value, /^Kumo listening on http:\/\/127\.0\.0\.1:\d+$/);
  const endpoint = value.split(" ").at(-1);
  const response = await fetch(endpoint + "/health");
  assert.deepEqual(await response.json(), { status: "healthy" });
} finally {
  child.kill("SIGTERM");
}
assert.deepEqual(await exited, [0, null]);
console.log("CLI smoke test passed");
