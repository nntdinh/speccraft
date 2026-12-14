// Generate a real preview without initializing or modifying the developer's project.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));
const output = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(output, { recursive: true });
const cwd = mkdtempSync(join(output, "fixture-"));
try {
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd, stdio: "inherit" });
  run("init", "--yes", "--name", "Component preview");
  run("component", "sync");
  run("component", "build");
  run("component", "check");
  copyFileSync(join(cwd, ".speccraft/component-ref/index.html"), join(output, "index.html"));
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
