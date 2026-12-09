import { describe, it, expect, afterEach } from "vitest";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { findMissingGuidelineRules } from "../src/core/rules.js";
import { promptMissingGuidelines, type PromptIO } from "../src/core/init-prompt.js";
import { initProject } from "../src/core/scaffold.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-init-prompt-"));
  tempDirs.push(dir);
  return dir;
}

function makeMockIO(answers: string[]): { io: PromptIO; logs: string[] } {
  const queue = [...answers];
  const logs: string[] = [];
  return {
    io: {
      ask: async () => queue.shift() ?? "",
      log: (m: string) => logs.push(m),
    },
    logs,
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("First-time missing guideline detection & interactive prompt", () => {
  it("detects missing backend, frontend, and design guideline files before init", () => {
    const cwd = makeTempDir();
    const missing = findMissingGuidelineRules(cwd);
    expect(missing.map((m) => m.scope)).toEqual([
      "backend",
      "frontend",
      "design",
    ]);

    initProject({ cwd, projectName: "fresh-app" });
    expect(findMissingGuidelineRules(cwd)).toEqual([]);
  });

  it("supports generating all templates when user selects option 1", async () => {
    const cwd = makeTempDir();
    const missing = findMissingGuidelineRules(cwd);
    const { io } = makeMockIO(["1"]);

    const res = await promptMissingGuidelines(cwd, missing, io);
    expect(res.ruleOverrides).toEqual({});
    expect(res.skipRuleScopes).toEqual([]);

    initProject({
      cwd,
      projectName: "gen-app",
      ruleOverrides: res.ruleOverrides,
      skipRuleScopes: res.skipRuleScopes,
    });
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/backend-architecture.md"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/frontend-architecture.md"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/design-guideline.md"))
    ).toBe(true);
  });

  it("supports importing from file, entering inline, and skipping individual guidelines", async () => {
    const cwd = makeTempDir();
    const externalBePath = path.join(cwd, "my-backend.md");
    writeFileSync(externalBePath, "# Custom Backend Rules\n- Use Fastify.\n", "utf8");

    const missing = findMissingGuidelineRules(cwd);
    // Top choice: 2 (configure each)
    // backend: 2 (import file) -> "my-backend.md"
    // frontend: 4 (skip)
    // design: 3 (inline) -> "- Brand primary: #2563EB" -> "" (end)
    const { io } = makeMockIO([
      "2",
      "2",
      "my-backend.md",
      "4",
      "3",
      "- Brand primary: #2563EB",
      "",
    ]);

    const res = await promptMissingGuidelines(cwd, missing, io);
    expect(res.ruleOverrides.backend).toContain("Use Fastify.");
    expect(res.skipRuleScopes).toEqual(["frontend"]);
    expect(res.ruleOverrides.design).toContain("# Design Guideline Rules");
    expect(res.ruleOverrides.design).toContain("Brand primary: #2563EB");

    initProject({
      cwd,
      projectName: "custom-app",
      ruleOverrides: res.ruleOverrides,
      skipRuleScopes: res.skipRuleScopes,
    });

    expect(
      readFileSync(
        path.join(cwd, ".speccraft/rules/backend-architecture.md"),
        "utf8"
      )
    ).toContain("Use Fastify.");
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/frontend-architecture.md"))
    ).toBe(false);
    expect(
      readFileSync(
        path.join(cwd, ".speccraft/rules/design-guideline.md"),
        "utf8"
      )
    ).toContain("Brand primary: #2563EB");
  });
});
