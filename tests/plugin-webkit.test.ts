import { describe, it, expect, afterEach } from "vitest";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { installPlugin } from "../src/core/plugin.js";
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
  it("installs core plugin with AGENTS.md and constitution.md by default (without webkit BE/FE rules)", () => {
    const destDir = path.join(makeTempDir(), "speccraft-plugin");

    const res = installPlugin({ destDir });

    expect(res.webkit).toBe(false);
    expect(res.includedRules).toEqual(["AGENTS.md", "constitution.md"]);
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
      "backend-architecture.md",
      "frontend-architecture.md",
    ]);

    const beRule = readFileSync(
      path.join(destDir, "rules", "backend-architecture.md"),
      "utf8"
    );
    expect(beRule).toContain("Clean Architecture");
    expect(beRule).toContain("traceId");
    expect(beRule).toContain("Global Error Middleware");
    expect(beRule).not.toContain("{{PROJECT_NAME}}");

    const feRule = readFileSync(
      path.join(destDir, "rules", "frontend-architecture.md"),
      "utf8"
    );
    expect(feRule).toContain("Smart & Dumb");
    expect(feRule).toContain("Separate Stylesheets");
    expect(feRule).toContain("Request Interceptor");
    expect(feRule).not.toContain("{{PROJECT_NAME}}");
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
    expect(beRule).toContain("my-web-app");
    expect(beRule).toContain("traceId");
    expect(feRule).toContain("my-web-app");
    expect(feRule).toContain("Smart & Dumb");
  });
});
