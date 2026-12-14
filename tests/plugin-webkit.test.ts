import { describe, it, expect, afterEach } from "vitest";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { installPlugin } from "../src/core/plugin.js";
import { getWorkerRulePaths } from "../src/core/rules.js";
import { initProject } from "../src/core/scaffold.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-plugin-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("installPlugin & WebKit preset", () => {
  it("installs common plugin rules without WebKit by default", () => {
    const destDir = path.join(makeTempDir(), "speccraft-plugin");

    const res = installPlugin({ destDir });

    expect(res.webkit).toBe(false);
    expect(res.includedRules).toEqual([
      "AGENTS.md",
      "constitution.md",
      "engineering-principles.md",
      "behaviour-guidline.md",
    ]);
    expect(existsSync(path.join(destDir, "rules", "AGENTS.md"))).toBe(true);
    expect(existsSync(path.join(destDir, "rules", "constitution.md"))).toBe(true);
    expect(
      existsSync(path.join(destDir, "rules", "backend-architecture.md"))
    ).toBe(false);
    expect(
      existsSync(path.join(destDir, "rules", "frontend-architecture.md"))
    ).toBe(false);

    const constitution = readFileSync(
      path.join(destDir, "rules", "constitution.md"),
      "utf8"
    );
    expect(constitution).toContain("Single Responsibility");
    expect(constitution).not.toContain("{{PROJECT_NAME}}");
  });

  it("includes WebKit backend & frontend architecture rules when webkit=true", () => {
    const destDir = path.join(makeTempDir(), "speccraft-plugin-webkit");

    const res = installPlugin({ destDir, webkit: true });

    expect(res.webkit).toBe(true);
    expect(res.includedRules).toEqual([
      "AGENTS.md",
      "constitution.md",
      "engineering-principles.md",
      "behaviour-guidline.md",
      "backend-architecture.md",
      "frontend-architecture.md",
    ]);

    const beRule = readFileSync(
      path.join(destDir, "rules", "backend-architecture.md"),
      "utf8"
    );
    expect(beRule).toContain("# Backend Architecture (.NET)");
    const feRule = readFileSync(
      path.join(destDir, "rules", "frontend-architecture.md"),
      "utf8"
    );
    expect(feRule).toContain("# Frontend Architecture (Angular)");
  });

  it("scaffolds WebKit BE/FE rules during initProject when webkit=true", () => {
    const cwd = makeTempDir();
    initProject({ cwd, projectName: "my-web-app", webkit: true });

    const beRule = readFileSync(
      path.join(cwd, ".speccraft/rules/backend-architecture.md"),
      "utf8"
    );
    const feRule = readFileSync(
      path.join(cwd, ".speccraft/rules/frontend-architecture.md"),
      "utf8"
    );
    expect(beRule).toContain("Vertical Slice");
    expect(feRule).toContain("one-way data flow");
  });

  it("omits missing common files from legacy worker contexts", () => {
    const cwd = makeTempDir();
    initProject({ cwd });
    for (const file of ["engineering-principles.md", "behaviour-guidline.md"]) {
      rmSync(path.join(cwd, ".speccraft/rules", file));
    }
    expect(getWorkerRulePaths(cwd, "backend")).toEqual([
      ".speccraft/rules/constitution.md",
      ".speccraft/rules/backend-architecture.md",
    ]);
  });

  it("installs common rules without WebKit and preserves project edits on re-init", () => {
    const cwd = makeTempDir();
    initProject({ cwd });
    const dir = path.join(cwd, ".speccraft/rules");
    const engineering = path.join(dir, "engineering-principles.md");
    expect(readFileSync(engineering, "utf8")).toContain("# Engineering Rules");
    expect(readFileSync(path.join(dir, "behaviour-guidline.md"), "utf8")).toContain("Think Before Coding");
    expect(readFileSync(path.join(dir, "backend-architecture.md"), "utf8")).not.toContain("Backend Architecture (.NET)");
    expect(readFileSync(path.join(dir, "frontend-architecture.md"), "utf8")).not.toContain("Frontend Architecture (Angular)");
    writeFileSync(engineering, "custom");
    initProject({ cwd, webkit: true });
    expect(readFileSync(engineering, "utf8")).toBe("custom");
  });
});
