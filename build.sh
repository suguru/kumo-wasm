#!/bin/sh
set -eu
mkdir -p dist
export GOOS=js GOARCH=wasm
go build -trimpath -ldflags="-s -w" -o dist/kumo.wasm .
cp -f "$(go env GOROOT)/lib/wasm/wasm_exec.js" dist/wasm_exec.js
modules=$(go list -deps -f '{{with .Module}}{{if not .Main}}{{.Path}}@{{.Version}}{{"\t"}}{{.Dir}}{{end}}{{end}}' .)
{
  cat LICENSE-Go
  printf '%s\n' "$modules" | sort -u | while IFS="$(printf '\t')" read -r name dir; do
    [ -n "$name" ] || continue
    printf '\n%s\n' "$name"
    set -- "$dir"/LICENSE*
    test -f "$1" || { echo "Missing license for $name" >&2; exit 1; }
    for file in "$dir"/LICENSE* "$dir"/NOTICE*; do
      if [ -f "$file" ]; then cat "$file"; fi
    done
  done
} > dist/NOTICES.txt
