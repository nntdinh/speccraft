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
import { scanRepository } from "../src/core/scanner.js";
import { initProject } from "../src/core/scaffold.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-scan-"));
  tempDirs.push(dir);
  return dir;
}

function writeRel(root: string, rel: string, content: string): void {
  const full = path.join(root, rel);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, "utf8");
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("SpecCraft Zero-Token Repository Scanner", () => {
  it("extracts stack, modules, routes, schemas, and enforces per-module file budget", () => {
    const cwd = makeTempDir();

    writeRel(
      cwd,
      "package.json",
      JSON.stringify({
        name: "legacy-shop",
        dependencies: { express: "^4.19.0", prisma: "^5.0.0", zod: "^3.24.0" },
        devDependencies: { typescript: "^5.8.0", vitest: "^3.0.0" },
      })
    );
    writeRel(cwd, "prisma/schema.prisma", "model User { id String @id }\n");
    writeRel(
      cwd,
      "src/index.ts",
      "import express from 'express';\nconst app = express();\napp.get('/health', () => {});\n"
    );
    writeRel(
      cwd,
      "src/modules/auth/auth.controller.ts",
      "export function register(router: any) {\n  router.post('/auth/login', () => {});\n  router.post('/auth/logout', () => {});\n}\n"
    );
    writeRel(
      cwd,
      "src/modules/auth/auth.service.ts",
      "export class AuthService {\n  login() { return true; }\n}\n"
    );
    writeRel(
      cwd,
      "src/modules/auth/auth.schema.ts",
      "export interface LoginInput { email: string; }\n"
    );
    writeRel(
      cwd,
      "src/modules/auth/auth.helper.ts",
      "export const noop = () => {};\n"
    );
    writeRel(
      cwd,
      "src/modules/billing/billing.controller.ts",
      "router.post('/billing/charge', () => {});\n"
    );
    // Should be ignored
    writeRel(cwd, "node_modules/fake/index.js", "module.exports = {};\n");
    writeRel(cwd, "dist/index.js", "console.log('built');\n");
    writeRel(cwd, "package-lock.json", "{}");

    const res = scanRepository({
      cwd,
      maxFilesPerModule: 2,
      writeOutput: true,
    });

    expect(res.repoMap.projectName).toBe("legacy-shop");
    expect(res.repoMap.techStack).toContain("Express");
    expect(res.repoMap.techStack).toContain("Prisma");
    expect(res.repoMap.techStack).toContain("TypeScript");
    expect(res.repoMap.schemas).toContain("prisma/schema.prisma");
    expect(res.repoMap.entrypoints).toContain("src/index.ts");

    const routeSigs = res.repoMap.routes.map((r) => r.signature);
    expect(routeSigs).toContain("GET /health");
    expect(routeSigs).toContain("POST /auth/login");
    expect(routeSigs).toContain("POST /billing/charge");

    const authMod = res.repoMap.modules.find((m) => m.name === "auth");
    expect(authMod).toBeDefined();
    expect(authMod!.fileCount).toBe(4);
    expect(authMod!.representativeFiles).toHaveLength(2);
    expect(authMod!.representativeFiles[0]).toBe(
      "src/modules/auth/auth.controller.ts"
    );

    // Ignored directories should not appear in stats or tree
    expect(res.markdown).not.toContain("node_modules/fake");
    expect(res.markdown).not.toContain("dist/index.js");

    // Output files written
    expect(existsSync(path.join(cwd, ".speccraft/repo-map.md"))).toBe(true);
    expect(existsSync(path.join(cwd, ".speccraft/repo-map.json"))).toBe(true);
  });

  it("filters modules when focus option is provided", () => {
    const cwd = makeTempDir();
    writeRel(cwd, "src/modules/auth/index.ts", "export const a = 1;\n");
    writeRel(cwd, "src/modules/billing/index.ts", "export const b = 2;\n");

    const res = scanRepository({
      cwd,
      focus: ["billing"],
      writeOutput: false,
    });

    expect(res.repoMap.modules.map((m) => m.name)).toEqual(["billing"]);
    expect(existsSync(path.join(cwd, ".speccraft/repo-map.md"))).toBe(false);
  });

  it("exports speccraft-onboard skill and onboard_repo workflow on init", () => {
    const cwd = makeTempDir();
    initProject({
      cwd,
      projectName: "onboard-export-test",
      targets: ["antigravity", "claude"],
    });

    expect(
      existsSync(path.join(cwd, ".agents/skills/speccraft-onboard/SKILL.md"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".agents/workflows/onboard_repo.py"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".agents/workflows/onboard_repo.workflow.json"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".claude/commands/speccraft-onboard.md"))
    ).toBe(true);

    const claudeCmd = readFileSync(
      path.join(cwd, ".claude/commands/speccraft-onboard.md"),
      "utf8"
    );
    expect(claudeCmd).toContain("speccraft scan");
  });
});
