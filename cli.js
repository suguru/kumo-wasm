#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { startKumo } from "./index.js";

async function main() {
  const { values } = parseArgs({
    options: {
      port: { type: "string", short: "p", default: "4566" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  if (values.help) {
    console.log(`Usage: kumo-wasm [options]

Start the Kumo AWS emulator on 127.0.0.1. Press Ctrl+C to stop.

  -p, --port <number>  Listen on this port (default 4566, 0 for automatic)
  -v, --version        Print the package version
  -h, --help           Show this help`);
    return;
  }
  if (values.version) {
    console.log(JSON.parse(readFileSync(new URL("./package.json", import.meta.url))).version);
    return;
  }
  if (!/^\d+$/.test(values.port) || Number(values.port) > 65535) {
    throw new Error("--port must be an integer between 0 and 65535");
  }

  const server = await startKumo({ port: Number(values.port) });
  process.once("SIGINT", server.close);
  process.once("SIGTERM", server.close);
  console.log(`Kumo listening on ${server.endpoint}`);
}

main().catch(error => {
  console.error(`kumo-wasm: ${error.message}`);
  process.exitCode = 1;
});
