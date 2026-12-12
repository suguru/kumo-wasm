import { parentPort } from "node:worker_threads";
import { readFile } from "node:fs/promises";
import "./dist/wasm_exec.js";

const go = new globalThis.Go();
const wasm = await readFile(new URL("./dist/kumo.wasm", import.meta.url));
const { instance } = await WebAssembly.instantiate(wasm, go.importObject);
go.run(instance).then(code => {
  throw new Error(`Kumo exited with code ${code}`);
});
if (!globalThis.dispatch) throw new Error("Kumo initialization failed");

parentPort.on("message", request => {
  globalThis.dispatch(request, result => {
    parentPort.postMessage({ id: request.id, ...result });
  });
});
parentPort.postMessage({ ready: true });
