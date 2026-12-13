# @suguru/kumo-wasm

Run [Kumo](https://github.com/sivchari/kumo) v0.33.1 in Node.js or Bun for local AWS integration tests. The package includes the Go WebAssembly binary, its matching runtime, and TypeScript declarations. It has no runtime npm dependencies and requires no Go installation to run.

## Start from the command line

Run either command to start the emulator at `http://127.0.0.1:4566`.

```sh
bunx @suguru/kumo-wasm
npx @suguru/kumo-wasm
```

Use `--port 9000` to select a port or `--port 0` to let the OS choose one. The CLI prints the endpoint when ready. Check it with `curl http://127.0.0.1:4566/health`. Press Ctrl+C to stop and discard the in-memory state.

## Install as a library

The AWS SDK is optional. The example below uses the S3 client.

```sh
npm install @suguru/kumo-wasm @aws-sdk/client-s3
# or
bun add @suguru/kumo-wasm @aws-sdk/client-s3
```

## Use with AWS SDK v3

Save as `example.mjs` and run with `node example.mjs` or `bun example.mjs`.

```js
import { startKumo } from "@suguru/kumo-wasm";
import { S3 } from "@aws-sdk/client-s3";

const kumo = await startKumo();
const s3 = new S3({
  endpoint: kumo.endpoint,
  region: "us-east-1",
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
  forcePathStyle: true,
});

try {
  const Bucket = "test-bucket";
  const Key = "hello.txt";
  await s3.createBucket({ Bucket });
  await s3.putObject({ Bucket, Key, Body: "Hello from Kumo" });
  const result = await s3.getObject({ Bucket, Key });
  console.log(await result.Body.transformToString());
} finally {
  s3.destroy();
  await kumo.close();
}
```

Each `startKumo({ port: 0 })` starts a fresh worker and listens on 127.0.0.1. Omit the port for automatic selection or specify a fixed port such as 4566. Use `endpoint` as the base URL for SDK clients or call `fetch(kumo.endpoint + "/health")`. Finish requests before calling `close()`, which terminates the worker and discards its state.

The Go bridge uses Kumo's full service registry and HTTP handler. Requests and responses are buffered in memory. Use small test payloads and dummy credentials. Features requiring native processes, filesystem persistence, or socket access inside Go may be unavailable. The integration checks cover S3 and DynamoDB. Other services are unverified.

## Build from source

Use Go 1.27.4, a POSIX shell, Node.js and Bun. The first build downloads the Go modules pinned in go.mod and go.sum.

```sh
bun run build
bun run test
npm pack
```

The build creates `dist/kumo.wasm`, the Go JS runtime and third-party notices. Packing runs the build automatically. Tested with Node.js 26.14.0 and Bun 1.3.14.

## License

MIT. This independent wrapper bundles Kumo and the Go runtime. See `dist/NOTICES.txt` in the npm package for third-party licenses.
