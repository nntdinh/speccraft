import { expect, it, onTestFinished } from "vitest";
import { existsSync, mkdirSync, symlinkSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { applyUpgrade } from "../src/core/upgrade.js";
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

it.each(["codex","antigravity"])("upgrades %s once, keeping personal files and backups", target => {
  const dest = fixture(onTestFinished);
  const old = join(dest,"skills/speccraft-quick");
  const custom = join(dest,"skills/speccraft-private");
  const workflows = join(dest,"workflows");
  for (const dir of [old,custom,workflows]) mkdirSync(dir,{recursive:true});
  writeFileSync(join(old,"SKILL.md"),"---\nname: speccraft-quick\n---\ncustom edit");
  writeFileSync(join(old,"notes"),"saved");
  writeFileSync(join(custom,"SKILL.md"),"personal");
  writeFileSync(join(workflows,"review_change.py"),"edited");
  writeFileSync(join(workflows,"review_change.workflow.json"),'{"name":"review_change","entry":"review_change.py"}');
  writeFileSync(join(workflows,"mine.py"),"personal");
  const rules = target === "codex" ? "AGENTS.md" : "rules/AGENTS.md";
  mkdirSync(join(dest,"rules"),{recursive:true});
  writeFileSync(join(dest,rules),"user text\n<!-- speccraft:start -->\nold\n<!-- speccraft:end -->\nkeep me");
  const [result] = installPlugin({target,dest});
  expect(existsSync(old)).toBe(false);
  expect(readFileSync(join(result.backup!, "skills/speccraft-quick/notes"),"utf8")).toBe("saved");
  expect(readFileSync(join(custom,"SKILL.md"),"utf8")).toBe("personal");
  expect(readFileSync(join(dest,rules),"utf8")).toMatch(/^user text[\s\S]*keep me$/);
  expect(readFileSync(join(workflows,"mine.py"),"utf8")).toBe("personal");
  expect(existsSync(join(workflows,"review_change.py"))).toBe(target==="codex");
  if(target==="antigravity") expect(readFileSync(join(result.backup!,"workflows/review_change.py"),"utf8")).toBe("edited");
  expect(installPlugin({target,dest})[0].backup).toBeUndefined();
  const active = "skills/speccraft-plan/SKILL.md";
  writeFileSync(join(dest,active),"my plan");
  const [updated] = installPlugin({target,dest});
  expect(readFileSync(join(updated.backup!,active),"utf8")).toBe("my plan");
  expect(readFileSync(join(dest,active),"utf8")).toContain("speccraft-plan");
});

it("rejects linked skill roots before changing user files", ({onTestFinished}) => {
  const dest = fixture(onTestFinished);
  const outside = fixture(onTestFinished);
  symlinkSync(outside,join(dest,"skills"),"junction");
  expect(() => installPlugin({target:"codex",dest})).toThrow(/link/i);
  expect(readdirSync(outside)).toEqual([]);
  expect(existsSync(join(dest,"AGENTS.md"))).toBe(false);
});

it("restores prior files if a write fails after backup", ({onTestFinished}) => {
  const home = fixture(onTestFinished);
  writeFileSync(join(home,"AGENTS.md"),"original");
  const files = new Map([["AGENTS.md",Buffer.from("new")],["blocked",Buffer.from("file")],
    [join("blocked","child"),Buffer.from("cannot write")]]);
  expect(() => applyUpgrade(home,false,files)).toThrow();
  expect(readFileSync(join(home,"AGENTS.md"),"utf8")).toBe("original");
  expect(existsSync(join(home,"blocked"))).toBe(false);
});
