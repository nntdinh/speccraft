import {
  closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync,
  unlinkSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";

const workflow = z.object({ name: z.string(), entry: z.string() });

// Exact retired IDs only. Other skills may share the prefix.
const retired = [
  "speccraft", "speccraft-init", "speccraft-explore", "speccraft-propose",
  "speccraft-quick", "speccraft-review", "speccraft-sync", "speccraft-devops",
  "speccraft-arch-backend", "speccraft-arch-frontend", "speccraft-constitution",
  "speccraft-design-guideline", "speccraft-ui-sync", "speccraft-component-ref",
];

export function checkedPath(home: string, relative: string) {
  if (lstatSync(home, {throwIfNoEntry:false})?.isSymbolicLink()) throw new Error("Refusing linked home: " + home);
  let file = home;
  for (const part of relative.split(/[\\/]/)) {
    file = join(file, part);
    if (lstatSync(file, {throwIfNoEntry:false})?.isSymbolicLink()) {
      throw new Error("Refusing linked path: " + file);
    }
  }
  return file;
}

function obsolete(home: string, antigravity: boolean) {
  const paths: string[] = [];
  for (const name of retired) {
    const folder = join("skills", name);
    const skill = checkedPath(home, join(folder,"SKILL.md"));
    if (!existsSync(skill)) continue;
    const id = readFileSync(skill,"utf8").match(/^name:\s*["']?([\w-]+)["']?\s*$/m)?.[1];
    if (id === name) paths.push(folder);
  }
  if (antigravity) {
    for (const id of ["drift_check","index_docs","onboard_repo","review_change"]) {
      const manifest = join("workflows", id + ".workflow.json");
      const script = join("workflows", id + ".py");
      const file = checkedPath(home, manifest);
      if (!existsSync(file)) continue;
      // Confirm ownership without executing scripts or following manifest paths.
      const meta = workflow.safeParse(JSON.parse(readFileSync(file, "utf8")));
      if (!meta.success || meta.data.name !== id || meta.data.entry !== id + ".py") continue;
      paths.push(manifest);
      if (existsSync(checkedPath(home, script))) paths.push(script);
    }
  }
  return paths;
}

export function applyUpgrade(home: string, antigravity: boolean, files: Map<string, Buffer>) {
  const save = obsolete(home, antigravity);
  const retiredCount = save.length;
  const writes = new Map<string, Buffer>();
  for (const [name, data] of files) {
    const file = checkedPath(home, name);
    if (existsSync(file)) {
      if (readFileSync(file).equals(data)) continue;
      save.push(name);
    }
    writes.set(file, data);
  }

  let backup: string | undefined;
  const moved: string[] = [];
  const created: string[] = [];
  try {
    if (save.length) {
      const root = checkedPath(home, ".speccraft-backups");
      mkdirSync(root, {recursive:true, mode:0o700});
      backup = mkdtempSync(join(root, "install-"));
      for (const name of save) {
        const dest = join(backup, name);
        mkdirSync(dirname(dest), {recursive:true});
        renameSync(join(home,name), dest);
        moved.push(name);
      }
    }
    for (const [file,data] of writes) {
      mkdirSync(dirname(file), {recursive:true});
      const fd = openSync(file, "wx");
      created.push(file);
      try { writeFileSync(fd, data); } finally { closeSync(fd); }
    }
  } catch (error) {
    try {
      for (const file of created.reverse()) unlinkSync(file);
      for (const name of moved.reverse()) {
        const original = join(home, name);
        if (existsSync(original)) throw new Error("Path changed during installation: " + original);
        renameSync(join(backup!, name), original);
      }
    } catch (rollback) {
      throw new Error(`Restore failed. Check ${backup}: ${rollback}. Original error: ${error}`);
    }
    throw error;
  }
  return {dir:home, backup, retired:retiredCount};
}
