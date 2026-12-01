import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import {
  ChangeManifestSchema,
  type ChangeMode,
  type ChangeStatus,
  type SwarmStatus,
} from "../schemas/change.js";
import { loadConfig } from "./scaffold.js";

export interface ChangeProgress {
  id: string;
  title: string;
  status: ChangeStatus;
  mode: ChangeMode;
  shardedTasks: boolean;
  hasSwarmDashboard: boolean;
  swarmStatus?: SwarmStatus;
  modulesAffected: string[];
  tasksDone: number;
  tasksTotal: number;
  percent: number;
}

export interface WorkspaceStatus {
  projectName: string;
  uiIntegration: string;
  activeChanges: ChangeProgress[];
  archivedCount: number;
}

export function countTasksInChange(changeDir: string): {
  done: number;
  total: number;
} {
  const files: string[] = [];
  const single = path.join(changeDir, "tasks.md");
  if (existsSync(single)) files.push(single);

  const shardDir = path.join(changeDir, "tasks");
  if (existsSync(shardDir) && statSync(shardDir).isDirectory()) {
    for (const entry of readdirSync(shardDir)) {
      if (entry.endsWith(".md")) {
        files.push(path.join(shardDir, entry));
      }
    }
  }

  let done = 0;
  let total = 0;
  for (const file of files) {
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    for (const line of lines) {
      if (/^\s*-\s*\[[xX]\]\s+/.test(line)) {
        done++;
        total++;
      } else if (/^\s*-\s*\[\s\]\s+/.test(line)) {
        total++;
      }
    }
  }
  return { done, total };
}

export function getWorkspaceStatus(cwd: string): WorkspaceStatus {
  const config = loadConfig(cwd);
  const changesDir = path.join(cwd, config.changesRoot);
  const archiveDir = path.join(cwd, config.archiveRoot);

  const activeChanges: ChangeProgress[] = [];
  if (existsSync(changesDir)) {
    for (const entry of readdirSync(changesDir)) {
      const full = path.join(changesDir, entry);
      if (!statSync(full).isDirectory()) continue;
      const manifestPath = path.join(full, "change.yaml");
      if (!existsSync(manifestPath)) continue;

      const manifest = ChangeManifestSchema.parse(
        parseYaml(readFileSync(manifestPath, "utf8"))
      );
      const { done, total } = countTasksInChange(full);
      const percent = total === 0 ? 0 : Math.round((done / total) * 100);

      const dashPath = manifest.swarm
        ? path.join(full, manifest.swarm.dashboardPath)
        : path.join(full, "swarm-dashboard.md");

      activeChanges.push({
        id: manifest.id,
        title: manifest.title,
        status: manifest.status,
        mode: manifest.mode,
        shardedTasks: manifest.shardedTasks,
        hasSwarmDashboard: existsSync(dashPath),
        swarmStatus: manifest.swarm?.status,
        modulesAffected: manifest.modulesAffected,
        tasksDone: done,
        tasksTotal: total,
        percent,
      });
    }
  }

  let archivedCount = 0;
  if (existsSync(archiveDir)) {
    archivedCount = readdirSync(archiveDir).filter((d) =>
      statSync(path.join(archiveDir, d)).isDirectory()
    ).length;
  }

  return {
    projectName: config.projectName,
    uiIntegration: config.uiIntegration,
    activeChanges,
    archivedCount,
  };
}
