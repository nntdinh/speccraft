import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { applyUpgrade, checkedPath } from "./upgrade.js";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DesignTokensSchema } from "../schemas/tokens.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const source = join(root, "plugin");
const skills = ["speccraft-onboard", "speccraft-plan", "speccraft-implement", "speccraft-caveman"];

function managedRules(file: string, antigravity: boolean) {
  const start = "<!-- speccraft:start -->";
  const end = "<!-- speccraft:end -->";
  let old = existsSync(file) ? readFileSync(file, "utf8") : "";
  const rules = readFileSync(join(source, "rules/AGENTS.md"), "utf8").trim();
  const block = [start, rules, end].join("\n");
  // Antigravity 0.1.4 shipped an unmarked file. Only replace the known stock copy.
  if (antigravity && createHash("sha256").update(old.replaceAll("\r\n","\n").trim()).digest("hex")
      === "f6e04302a1b07b2855fcd1d02e0ddd9ea614c61d4499931d1ac1122e2d47dffb") old = "";
  const i = old.indexOf(start), j = old.indexOf(end);
  if (i === -1 && j === -1) {
    return Buffer.from((old ? old.trimEnd() + "\n\n" : "") + block + "\n");
  } else if (i >= 0 && j > i && old.lastIndexOf(start) === i && old.lastIndexOf(end) === j) {
    return Buffer.from(old.slice(0, i) + block + old.slice(j + end.length));
  } else {
    throw new Error("Check SpecCraft markers in " + file);
  }
}

interface Options { target?: string; dest?: string; webkit?: boolean }

export function installPlugin({ target = "antigravity", dest, webkit }: Options = {}) {
  const tokens = join(root, "templates/onboard/.speccraft/design/tokens.json");
  DesignTokensSchema.parse(JSON.parse(readFileSync(tokens, "utf8")));
  const homes = new Map([
    ["codex", process.env.CODEX_HOME || join(homedir(), ".codex")],
    ["antigravity", join(homedir(), ".gemini/config/plugins/speccraft")],
  ]);
  if (target === "all" && dest) throw new Error("--dest requires one target");
  const targets = target === "all" ? [...homes.keys()] : [target];
  return targets.map(agent => {
    const home = homes.get(agent);
    if (!home) throw new Error("Invalid target: " + agent);
    const dir = resolve(dest || home);
    const antigravity = agent === "antigravity";
    const rules = antigravity ? "rules/AGENTS.md" : "AGENTS.md";
    const files = new Map<string, Buffer>();
    files.set(rules, managedRules(checkedPath(dir, rules), antigravity));
    if (antigravity) files.set("plugin.json", readFileSync(join(source, "plugin.json")));

    function include(folder: string, target: string) {
      for (const entry of readdirSync(folder, {withFileTypes:true})) {
        const from = join(folder, entry.name);
        const to = join(target, entry.name);
        if (entry.isDirectory()) include(from, to);
        else if (entry.isFile()) files.set(to, readFileSync(from));
      }
    }
    for (const name of skills) include(join(source,"skills",name), join("skills",name));
    const assets = "skills/speccraft-onboard/assets";
    include(join(root,"templates/onboard"), assets);
    if (webkit) include(join(root,"templates/presets/webkit"), join(assets,".speccraft/rules"));
    include(join(root,"templates/change"), "skills/speccraft-plan/assets");
    include(join(root,"templates/module"), "skills/speccraft-implement/assets");
    return applyUpgrade(dir, antigravity, files);
  });
}
