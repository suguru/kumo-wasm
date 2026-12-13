# Publishing @suguru/kumo-wasm

Keep the package version equal to the Kumo version in go.mod without its leading v. For CLI-only prereleases append `-cli.N` to the base version. Update the version in README.md when bumping Kumo. Check that the target version is unpublished.

Run from the project root with Go, Node.js, npm and Bun installed.

```sh
bun install --frozen-lockfile
bun run release:check
```

The check builds the package, validates the version, installs the tarball in separate temporary npm and Bun projects, checks TypeScript declarations, runs both smoke tests and performs an npm publish dry run. Review the file list and registry before releasing.

When ready, authenticate and publish the exact archive from that check.

```sh
npm login --registry=https://registry.npmjs.org/
archive="suguru-kumo-wasm-$(node -p "require('./package.json').version").tgz"
npm publish "./$archive" --tag latest --access public --registry=https://registry.npmjs.org/
```
