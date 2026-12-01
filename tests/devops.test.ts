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
  auditDevopsReadiness,
  initOpsRunbook,
  writeDevopsPlan,
} from "../src/core/devops.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-devops-"));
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

describe("SpecCraft DevOps Production Readiness Auditor", () => {
  it("detects stack, databases, configured infra, and pre-flight warnings for selfhost target", () => {
    const cwd = makeTempDir();

    writeRel(
      cwd,
      "package.json",
      JSON.stringify({
        name: "acme-api",
        dependencies: {
          express: "^4.19.0",
          "@prisma/client": "^5.0.0",
          "@sentry/node": "^8.0.0",
        },
        devDependencies: {
          typescript: "^5.8.0",
        },
      })
    );
    writeRel(cwd, "Dockerfile", "FROM node:20-alpine\n");
    writeRel(cwd, ".github/workflows/ci.yml", "name: CI\n");
    writeRel(cwd, "ops/monitoring/loki-config.yml", "auth_enabled: false\n");
    writeRel(cwd, "ops/proxy/Caddyfile", "example.com {\n  reverse_proxy app:3000\n}\n");

    const audit = auditDevopsReadiness(cwd, "selfhost");

    expect(audit.projectName).toBe("acme-api");
    expect(audit.detectedStack).toContain("Node.js");
    expect(audit.detectedStack).toContain("Express");
    expect(audit.detectedStack).toContain("Prisma");
    expect(audit.hasDatabase).toBe(true);

    const byId = new Map(audit.items.map((i) => [i.id, i]));
    expect(byId.get("cicd")?.status).toBe("configured");
    expect(byId.get("log-monitoring")?.status).toBe("configured");
    expect(byId.get("reverse-proxy")?.status).toBe("configured");
    expect(byId.get("error-tracking")?.status).toBe("configured");
    expect(byId.get("resource-monitoring")?.status).toBe("recommended");
    expect(byId.get("db-backup")?.status).toBe("recommended");
    expect(byId.get("runbook")?.status).toBe("recommended");

    const warningCodes = audit.warnings.map((w) => w.code);
    expect(warningCodes).toContain("MISSING_DOCKERIGNORE");
    expect(warningCodes).toContain("MISSING_ENV_EXAMPLE");
    expect(warningCodes).toContain("MISSING_PROD_COMPOSE");
  });

  it("filters out selfhost-only reverse proxy when target is cloud and marks db items optional if no DB", () => {
    const cwd = makeTempDir();
    writeRel(
      cwd,
      "package.json",
      JSON.stringify({
        name: "static-web",
        dependencies: { react: "^19.0.0" },
        devDependencies: { vite: "^6.0.0" },
      })
    );
    writeRel(cwd, ".env.example", "VITE_API_URL=https://api.example.com\n");

    const audit = auditDevopsReadiness(cwd, "cloud");

    expect(audit.hasDatabase).toBe(false);
    expect(audit.items.find((i) => i.id === "reverse-proxy")).toBeUndefined();
    expect(audit.items.find((i) => i.id === "db-backup")?.status).toBe("optional");
    expect(audit.items.find((i) => i.id === "db-migration")?.status).toBe("optional");
    expect(audit.items.find((i) => i.id === "cicd")?.status).toBe("recommended");
    expect(audit.warnings.length).toBe(0);
  });

  it("writes .speccraft/devops-plan.md and scaffolds docs/ops/RUNBOOK.md without overwriting", () => {
    const cwd = makeTempDir();
    writeRel(cwd, "package.json", JSON.stringify({ name: "my-saas" }));

    const audit = auditDevopsReadiness(cwd, "selfhost");
    const planRel = writeDevopsPlan(cwd, audit);
    expect(existsSync(path.join(cwd, planRel))).toBe(true);
    const planContent = readFileSync(path.join(cwd, planRel), "utf8");
    expect(planContent).toContain("DevOps & Production Readiness Plan — my-saas");
    expect(planContent).toContain("Log Monitoring System");
    expect(planContent).toContain("Resource Monitoring System");

    const firstRunbook = initOpsRunbook(cwd, "my-saas");
    expect(firstRunbook.created).toBe(true);
    expect(existsSync(path.join(cwd, firstRunbook.relPath))).toBe(true);

    const secondRunbook = initOpsRunbook(cwd, "my-saas");
    expect(secondRunbook.created).toBe(false);
  });
});
