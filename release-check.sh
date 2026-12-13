#!/bin/sh
set -eu
root=$(pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
archive="$root/$(npm pack --silent)"
for runtime in node bun; do
  mkdir "$tmp/$runtime"
  (
    cd "$tmp/$runtime"
    echo '{"private":true,"type":"module"}' > package.json
    cp "$root/smoke.js" "$root/cli-smoke.js" .
    if [ "$runtime" = node ]; then
      npm install --offline --ignore-scripts --no-audit --no-fund "$archive"
      npx --offline @suguru/kumo-wasm --version
      echo 'import { startKumo } from "@suguru/kumo-wasm";
const server = await startKumo({ port: 0 });
const endpoint: string = server.endpoint;
await server.close();' > consumer.ts
      "$root/node_modules/.bin/tsc" --strict --noEmit --module nodenext --target es2022 consumer.ts
    else
      bun add --offline --ignore-scripts "$archive"
      bun x --no-install @suguru/kumo-wasm --version
    fi
    "$runtime" smoke.js
    "$runtime" cli-smoke.js
  )
done
npm publish --dry-run --tag latest --access public "$archive"
