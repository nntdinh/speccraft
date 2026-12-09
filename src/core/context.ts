import { existsSync } from "node:fs";
import path from "node:path";
import { loadConfig } from "./scaffold.js";
import { getWorkerRulePaths } from "./rules.js";

export type WorkerRole = "coordinator" | "backend" | "frontend" | "qa";

export interface ScopedContextManifest {
  slug: string;
  role: WorkerRole;
  allowedFiles: string[];
  forbiddenGlobs: string[];
}

export function buildScopedContext(
  cwd: string,
  slug: string,
  role: WorkerRole = "coordinator"
): ScopedContextManifest {
  const config = loadConfig(cwd);
  const changeRel = `${config.changesRoot.replaceAll("\\", "/")}/${slug}`;
  const changeDir = path.join(cwd, config.changesRoot, slug);

  if (!existsSync(changeDir)) {
    throw new Error(`Active change "${slug}" not found at ${changeDir}.`);
  }

  const allowed = new Set<string>([
    `${config.docsRoot}/INDEX.md`,
    `${config.docsRoot}/${config.pillars.modules}/README.md`,
    ...getWorkerRulePaths(cwd, role),
    `${changeRel}/change.yaml`,
    `${changeRel}/proposal.md`,
  ]);

  if (role === "backend" || role === "qa") {
    allowed.add(`${changeRel}/tech-design.md`);
    allowed.add(`${changeRel}/spec-delta.md`);
  }
  if (role === "frontend" || role === "qa") {
    allowed.add(`${changeRel}/ui-spec.md`);
    allowed.add(`${changeRel}/spec-delta.md`);
    allowed.add(`${config.docsRoot}/${config.pillars.design}/DESIGN.md`);
    allowed.add(`${config.docsRoot}/${config.pillars.design}/tokens.json`);
  }

  const hasSwarmDashboard = existsSync(path.join(changeDir, "swarm-dashboard.md"));
  if (hasSwarmDashboard) {
    allowed.add(`${changeRel}/swarm-dashboard.md`);
  }

  if (role === "backend") {
    if (existsSync(path.join(changeDir, "tasks", "backend.md"))) {
      allowed.add(`${changeRel}/tasks/backend.md`);
    }
    if (hasSwarmDashboard) {
      allowed.add(`${changeRel}/results/backend.md`);
    }
  } else if (role === "frontend") {
    if (existsSync(path.join(changeDir, "tasks", "frontend.md"))) {
      allowed.add(`${changeRel}/tasks/frontend.md`);
    }
    if (hasSwarmDashboard) {
      allowed.add(`${changeRel}/results/frontend.md`);
    }
  } else if (role === "qa") {
    if (existsSync(path.join(changeDir, "tasks", "qa.md"))) {
      allowed.add(`${changeRel}/tasks/qa.md`);
    }
    if (hasSwarmDashboard) {
      allowed.add(`${changeRel}/results/backend.md`);
      allowed.add(`${changeRel}/results/frontend.md`);
      allowed.add(`${changeRel}/results/qa.md`);
    }
  } else {
    // Thin Coordinator: reads dashboard + worker result files (swarm) or tasks.md (standard/quick)
    if (hasSwarmDashboard) {
      allowed.add(`${changeRel}/results/backend.md`);
      allowed.add(`${changeRel}/results/frontend.md`);
      allowed.add(`${changeRel}/results/qa.md`);
    } else if (existsSync(path.join(changeDir, "tasks.md"))) {
      allowed.add(`${changeRel}/tasks.md`);
    }
  }

  const archiveRel = config.archiveRoot.replaceAll("\\", "/");
  const changesRel = config.changesRoot.replaceAll("\\", "/");
  const forbiddenGlobs = Array.from(
    new Set([
      ...config.contextBoundary.denyGlobs,
      `${archiveRel}/**`,
      `${changesRel}/*/** (except ${changeRel}/**)`,
    ])
  );

  return {
    slug,
    role,
    allowedFiles: Array.from(allowed),
    forbiddenGlobs,
  };
}
