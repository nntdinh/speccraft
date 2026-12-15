import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DesignTokensSchema } from "../schemas/tokens.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const source = join(root, "plugin");
const skills = ["speccraft-onboard", "speccraft-plan", "speccraft-implement", "speccraft-caveman"];

function installRules(file: string) {
  const start = "<!-- speccraft:start -->";
  const end = "<!-- speccraft:end -->";
  const old = existsSync(file) ? readFileSync(file, "utf8") : "";
  const rules = readFileSync(join(source, "rules/AGENTS.md"), "utf8").trim();
  const block = [start, rules, end].join("\n");
  const i = old.indexOf(start), j = old.indexOf(end);
  if (i === -1 && j === -1) {
    writeFileSync(file, (old ? old.trimEnd() + "\n\n" : "") + block + "\n");
  } else if (i >= 0 && j > i && old.lastIndexOf(start) === i && old.lastIndexOf(end) === j) {
    writeFileSync(file, old.slice(0, i) + block + old.slice(j + end.length));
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
    const rules = agent === "codex" ? dir : join(dir, "rules");
    mkdirSync(rules, {recursive:true});
    installRules(join(rules, "AGENTS.md"));
    if (agent === "antigravity") cpSync(join(source, "plugin.json"), join(dir, "plugin.json"));
    for (const skill of skills) {
      const path = join("skills", skill);
      cpSync(join(source, path), join(dir, path), {recursive:true});
    }
    const assets = join(dir, "skills/speccraft-onboard/assets");
    cpSync(join(root, "templates/onboard"), assets, {recursive:true});
    if (webkit) cpSync(join(root, "templates/presets/webkit"), join(assets,".speccraft/rules"), {recursive:true});
    cpSync(join(root,"templates/change"), join(dir,"skills/speccraft-plan/assets"), {recursive:true});
    cpSync(join(root,"templates/module"), join(dir,"skills/speccraft-implement/assets"), {recursive:true});
    return dir;
  });
}
