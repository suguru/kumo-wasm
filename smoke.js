import assert from "node:assert/strict";
import { startKumo } from "@suguru/kumo-wasm";

const server = await startKumo();
const request = (path, init) => fetch(server.endpoint + path, init);
try {
  assert.deepEqual(await (await request("/health")).json(), { status: "healthy" });
  const bucket = "/test-bucket";
  assert.equal((await request(bucket, { method: "PUT" })).status, 200);
  await Promise.all([0, 1, 2].map(async i => {
    const body = new Uint8Array([i, 0, 128, 255]);
    const path = bucket + "/object%20" + i;
    assert.equal((await request(path, { method: "PUT", body })).status, 200);
    assert.deepEqual(new Uint8Array(await (await request(path)).arrayBuffer()), body);
  }));
  const tables = await request("/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.0",
      "X-Amz-Target": "DynamoDB_20120810.ListTables",
    },
    body: "{}",
  });
  assert.equal(tables.status, 200);
  assert.deepEqual((await tables.json()).TableNames, []);
  const other = await startKumo();
  try {
    assert.equal((await fetch(other.endpoint + bucket + "/object%200")).status, 404);
  } finally {
    await other.close();
  }
} finally {
  await server.close();
}
console.log("Kumo smoke test passed");
