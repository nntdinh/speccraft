import { expect, it, onTestFinished } from "vitest";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { installPlugin } from "../src/core/plugin.js";

function fixture(cleanup: (cb: () => void) => void) {
  const dir = mkdtempSync(join(tmpdir(), "speccraft-"));
  cleanup(() => rmSync(dir, {recursive: true, force: true}));
  return dir;
}

it("rejects unknown targets and ambiguous destinations", () => {
  expect(() => installPlugin({target:"unknown"})).toThrow(/Invalid target/);
  expect(() => installPlugin({target:"all", dest:"test"})).toThrow(/one target/);
});

it.each(["codex", "antigravity"])("installs workflow skills and default Caveman style on %s", target => {
  const dest = fixture(onTestFinished);
  installPlugin({target, dest, webkit:true});
  const skills = join(dest,"skills");
  expect(readdirSync(skills).sort()).toEqual(["speccraft-caveman","speccraft-implement","speccraft-onboard","speccraft-plan"]);
  const rules = join(dest, target === "codex" ? "AGENTS.md" : "rules/AGENTS.md");
  expect(readFileSync(rules, "utf8")).toContain("speccraft-caveman");
  expect(readFileSync(join(skills, "speccraft-caveman/SKILL.md"), "utf8"))
    .toBe(readFileSync("plugin/skills/speccraft-caveman/SKILL.md", "utf8"));
  const onboard = join(skills, "speccraft-onboard/onboard.mjs");
  const run = () => spawnSync(process.execPath, [onboard, "New app"], {cwd:dest, encoding:"utf8"});
  expect(run().status).toBe(0);
  const read = (file:string) => readFileSync(join(dest,file), "utf8");
  expect(read(".speccraft/config.yaml")).toContain("mode: local");
  expect(read(".speccraft/rules/backend-architecture.md")).toContain(".NET");
  expect(read(".speccraft/rules/frontend-architecture.md")).toContain("Angular");
  expect(read(".speccraft/rules/engineering-principles.md")).toContain("KISS");
  expect(read(".speccraft/rules/behaviour-guideline.md")).toContain("Think Before Coding");
  expect(read("docs/INDEX.md")).toContain("New app");
  expect(read("skills/speccraft-implement/assets/MODULE.md")).toMatch(/User stories[\s\S]*mermaid/);
  expect(run().stdout).toBe("");
  expect(existsSync(join(dest,"docs/product"))).toBe(false);
});

it("does not overwrite malformed instruction blocks", ({onTestFinished}) => {
  const dest = fixture(onTestFinished);
  const file = join(dest,"AGENTS.md");
  writeFileSync(file,"<!-- speccraft:start -->\ncustom");
  expect(() => installPlugin({dest,target:"codex"})).toThrow(/markers/);
  expect(readFileSync(file,"utf8")).toContain("custom");
});
