import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url)));
const upstream = execFileSync("go", [
  "list", "-m", "-f", "{{.Version}}", "github.com/sivchari/kumo",
], { encoding: "utf8" }).trim();

if (`v${version}` !== upstream) {
  throw new Error(`Package version ${version} must match Kumo ${upstream} in go.mod`);
}
