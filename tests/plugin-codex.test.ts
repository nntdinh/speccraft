import { describe, it, expect, afterEach } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  installPlugin,
  SPECCRAFT_AGENTS_END,
  SPECCRAFT_AGENTS_START,
} from "../src/core/plugin.js";
import { initProject } from "../src/core/scaffold.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-codex-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("installPlugin --target codex", () => {
  it("installs SpecCraft skills, managed AGENTS.md, and rules into Codex home without removing unrelated skills", () => {
    const codexHome = makeTempDir();
    // Create an unrelated user skill to verify it is preserved
    const customSkillDir = path.join(codexHome, "skills", "my-custom-skill");
    mkdirSync(customSkillDir, { recursive: true });
    writeFileSync(path.join(customSkillDir, "SKILL.md"), "# Custom Skill\n", "utf8");

    const res = installPlugin({ target: "codex", destDir: codexHome });

    expect(res.target).toBe("codex");
    expect(res.destDir).toBe(codexHome);
    expect(res.installations).toHaveLength(1);
    expect(res.installations[0].target).toBe("codex");
    expect(res.installations[0].skillsInstalled).toContain("speccraft");
    expect(res.installations[0].skillsInstalled).toContain("speccraft-review");

    // SpecCraft skills installed
    const mainSkillPath = path.join(codexHome, "skills", "speccraft", "SKILL.md");
    expect(existsSync(mainSkillPath)).toBe(true);
    expect(readFileSync(mainSkillPath, "utf8")).toContain("Codex");

    // Unrelated user skill preserved
    expect(existsSync(path.join(customSkillDir, "SKILL.md"))).toBe(true);

    // Managed AGENTS.md created
    const agentsMdPath = path.join(codexHome, "AGENTS.md");
    expect(existsSync(agentsMdPath)).toBe(true);
    const agentsContent = readFileSync(agentsMdPath, "utf8");
    expect(agentsContent).toContain(SPECCRAFT_AGENTS_START);
    expect(agentsContent).toContain("SpecCraft Engineering Rules");
    expect(agentsContent).toContain(SPECCRAFT_AGENTS_END);

    for (const name of ["engineering-principles.md", "behaviour-guidline.md"]) {
      expect(existsSync(path.join(codexHome, "speccraft", "rules", name))).toBe(true);
    }
    expect(existsSync(path.join(codexHome, "speccraft", "rules", "constitution.md"))).toBe(true);
    expect(existsSync(path.join(codexHome, "speccraft", "rules", "backend-architecture.md"))).toBe(false);
  });

  it("preserves existing user content in AGENTS.md and updates managed block idempotently", () => {
    const codexHome = makeTempDir();
    const agentsMdPath = path.join(codexHome, "AGENTS.md");
    writeFileSync(agentsMdPath, "# My Personal Codex Rules\n\nAlways reply concisely.\n", "utf8");

    // First install appends managed block
    installPlugin({ target: "codex", destDir: codexHome });
    const afterFirst = readFileSync(agentsMdPath, "utf8");
    expect(afterFirst).toContain("# My Personal Codex Rules");
    expect(afterFirst).toContain("Always reply concisely.");
    expect(afterFirst.match(/<!-- speccraft:start -->/g)).toHaveLength(1);

    // Second install updates in place without duplicating
    installPlugin({ target: "codex", destDir: codexHome });
    const afterSecond = readFileSync(agentsMdPath, "utf8");
    expect(afterSecond).toContain("# My Personal Codex Rules");
    expect(afterSecond.match(/<!-- speccraft:start -->/g)).toHaveLength(1);
    expect(afterSecond.match(/<!-- speccraft:end -->/g)).toHaveLength(1);
  });

  it("includes WebKit rules when webkit=true for codex target", () => {
    const codexHome = makeTempDir();
    const res = installPlugin({ target: "codex", destDir: codexHome, webkit: true });

    expect(res.webkit).toBe(true);
    expect(res.includedRules).toEqual([
      "AGENTS.md",
      "constitution.md",
      "engineering-principles.md",
      "behaviour-guidline.md",
      "backend-architecture.md",
      "frontend-architecture.md",
    ]);
    expect(
      existsSync(path.join(codexHome, "speccraft", "rules", "backend-architecture.md"))
    ).toBe(true);
    expect(
      existsSync(path.join(codexHome, "speccraft", "rules", "frontend-architecture.md"))
    ).toBe(true);
  });

  it("rejects --dest with --target all and rejects unknown targets", () => {
    expect(() =>
      installPlugin({ target: "all", destDir: makeTempDir() })
    ).toThrow(/Cannot use --dest with --target all/);

    expect(() =>
      // @ts-expect-error testing invalid runtime target
      installPlugin({ target: "unknown-agent" })
    ).toThrow(/Invalid target/);
  });

  it("initProject with target codex exports .agents/skills and managed root AGENTS.md", () => {
    const cwd = makeTempDir();
    writeFileSync(path.join(cwd, "AGENTS.md"), "# Repo Rules\n", "utf8");

    initProject({ cwd, projectName: "codex-demo", targets: ["codex"] });

    expect(existsSync(path.join(cwd, ".agents", "skills", "speccraft", "SKILL.md"))).toBe(true);
    const rootAgents = readFileSync(path.join(cwd, "AGENTS.md"), "utf8");
    expect(rootAgents).toContain("# Repo Rules");
    expect(rootAgents).toContain(SPECCRAFT_AGENTS_START);
    expect(rootAgents).toContain("SpecCraft Engineering Rules");
  });
});
