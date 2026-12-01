import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { ChangeManifestSchema } from "../schemas/change.js";
import { loadConfig } from "./scaffold.js";
import { countTasksInChange } from "./status.js";

export interface ArchiveOptions {
  cwd: string;
  slug: string;
  force?: boolean;
}

export interface ArchiveResult {
  archivedPath: string;
  tasksDone: number;
  tasksTotal: number;
}

export function archiveChange(opts: ArchiveOptions): ArchiveResult {
  const config = loadConfig(opts.cwd);
  const changeDir = path.join(opts.cwd, config.changesRoot, opts.slug);

  if (!existsSync(changeDir)) {
    throw new Error(`Change "${opts.slug}" not found at ${changeDir}.`);
  }

  const { done, total } = countTasksInChange(changeDir);
  if (done < total && !opts.force) {
    throw new Error(
      `Change "${opts.slug}" still has ${total - done} unchecked task(s) (${done}/${total} done). Complete them or pass --force.`
    );
  }

  const manifestPath = path.join(changeDir, "change.yaml");
  if (existsSync(manifestPath)) {
    const manifest = ChangeManifestSchema.parse(
      parseYaml(readFileSync(manifestPath, "utf8"))
    );
    manifest.status = "synced";
    manifest.updatedAt = new Date().toISOString();
    writeFileSync(manifestPath, stringifyYaml(manifest), "utf8");
  }

  const archiveRoot = path.join(opts.cwd, config.archiveRoot);
  mkdirSync(archiveRoot, { recursive: true });

  const datePrefix = new Date().toISOString().slice(0, 10);
  const destDir = path.join(archiveRoot, `${datePrefix}-${opts.slug}`);
  renameSync(changeDir, destDir);

  return {
    archivedPath: path.relative(opts.cwd, destDir),
    tasksDone: done,
    tasksTotal: total,
  };
}
