import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { ChangeManifestSchema } from "../schemas/change.js";
import { DesignTokensSchema } from "../schemas/tokens.js";
import { loadConfig } from "./scaffold.js";

export type IssueSeverity = "error" | "warning";

export interface ValidationIssue {
  severity: IssueSeverity;
  scope: string;
  file?: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  checkedChanges: string[];
}

function collectTaskFiles(changeDir: string): string[] {
  const files: string[] = [];
  const single = path.join(changeDir, "tasks.md");
  if (existsSync(single)) {
    files.push(single);
  }
  const shardDir = path.join(changeDir, "tasks");
  if (existsSync(shardDir) && statSync(shardDir).isDirectory()) {
    for (const entry of readdirSync(shardDir)) {
      if (entry.endsWith(".md")) {
        files.push(path.join(shardDir, entry));
      }
    }
  }
  return files;
}

export function validateWorkspace(
  cwd: string,
  targetSlug?: string
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const checkedChanges: string[] = [];

  let config;
  try {
    config = loadConfig(cwd);
  } catch (err) {
    issues.push({
      severity: "error",
      scope: "config",
      file: ".speccraft/config.yaml",
      message: err instanceof Error ? err.message : String(err),
    });
    return {
      valid: false,
      errors: issues,
      warnings: [],
      checkedChanges,
    };
  }

  // 1. Validate Living Docs tokens.json if present
  const tokensPath = path.join(
    cwd,
    config.docsRoot,
    config.pillars.design,
    "tokens.json"
  );
  if (existsSync(tokensPath)) {
    try {
      const parsed = JSON.parse(readFileSync(tokensPath, "utf8"));
      DesignTokensSchema.parse(parsed);
    } catch (err) {
      issues.push({
        severity: "error",
        scope: "docs",
        file: path.relative(cwd, tokensPath),
        message: `Invalid tokens.json: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  } else {
    issues.push({
      severity: "warning",
      scope: "docs",
      file: path.relative(cwd, tokensPath),
      message: "Design tokens file not found.",
    });
  }

  // 2. Validate active changes
  const changesDir = path.join(cwd, config.changesRoot);
  if (!existsSync(changesDir)) {
    return {
      valid: issues.every((i) => i.severity !== "error"),
      errors: issues.filter((i) => i.severity === "error"),
      warnings: issues.filter((i) => i.severity === "warning"),
      checkedChanges,
    };
  }

  const slugs = targetSlug
    ? [targetSlug]
    : readdirSync(changesDir).filter((d) =>
        statSync(path.join(changesDir, d)).isDirectory()
      );

  for (const slug of slugs) {
    const changeDir = path.join(changesDir, slug);
    if (!existsSync(changeDir)) {
      issues.push({
        severity: "error",
        scope: `change:${slug}`,
        message: `Change directory "${slug}" does not exist.`,
      });
      continue;
    }

    checkedChanges.push(slug);
    const manifestPath = path.join(changeDir, "change.yaml");
    if (!existsSync(manifestPath)) {
      issues.push({
        severity: "error",
        scope: `change:${slug}`,
        file: path.relative(cwd, manifestPath),
        message: "Missing change.yaml manifest.",
      });
      continue;
    }

    let manifest;
    try {
      manifest = ChangeManifestSchema.parse(
        parseYaml(readFileSync(manifestPath, "utf8"))
      );
    } catch (err) {
      issues.push({
        severity: "error",
        scope: `change:${slug}`,
        file: path.relative(cwd, manifestPath),
        message: `Invalid change.yaml: ${err instanceof Error ? err.message : String(err)}`,
      });
      continue;
    }

    // Required markdown files by mode
    const requiredDocs =
      manifest.mode === "quick"
        ? ["proposal.md"]
        : ["proposal.md", "spec-delta.md", "tech-design.md", "ui-spec.md"];

    const filesToInspect: string[] = [];
    for (const file of requiredDocs) {
      const full = path.join(changeDir, file);
      if (!existsSync(full)) {
        issues.push({
          severity: "error",
          scope: `change:${slug}`,
          file: path.relative(cwd, full),
          message: `Missing required file "${file}" for mode "${manifest.mode}".`,
        });
      } else {
        filesToInspect.push(full);
      }
    }

    // Tasks file(s)
    const taskFiles = collectTaskFiles(changeDir);
    if (taskFiles.length === 0) {
      issues.push({
        severity: "error",
        scope: `change:${slug}`,
        message: "Missing tasks.md or tasks/*.md workstream files.",
      });
    } else {
      filesToInspect.push(...taskFiles);
    }

    // Inspect content: TODO markers & doc line budget
    const strictTodo = manifest.status !== "draft";
    const maxLines = config.conventions.maxDocLinesPerFile;

    for (const full of filesToInspect) {
      const content = readFileSync(full, "utf8");
      const rel = path.relative(cwd, full);
      const lineCount = content.split(/\r?\n/).length;

      if (lineCount > maxLines) {
        issues.push({
          severity: "warning",
          scope: `change:${slug}`,
          file: rel,
          message: `File has ${lineCount} lines (budget: ${maxLines}). Keep docs concise and visual to avoid human review bottlenecks.`,
        });
      }

      if (content.includes("{{TODO")) {
        issues.push({
          severity: strictTodo ? "error" : "warning",
          scope: `change:${slug}`,
          file: rel,
          message: strictTodo
            ? `Unresolved {{TODO}} placeholder found while change status is "${manifest.status}".`
            : "Contains unresolved {{TODO}} placeholder(s).",
        });
      }
    }

    // Cross-pillar reference integrity
    const allRefs = [
      ...manifest.pillarsAffected.product,
      ...manifest.pillarsAffected.architecture,
      ...manifest.pillarsAffected.design,
      ...manifest.pillarsAffected.modules,
    ];
    for (const ref of allRefs) {
      if (ref.startsWith("new:")) continue;
      const targetPath = path.join(cwd, ref);
      if (!existsSync(targetPath)) {
        issues.push({
          severity: "error",
          scope: `change:${slug}`,
          file: path.relative(cwd, manifestPath),
          message: `Referenced living doc "${ref}" does not exist (prefix with "new:" if creating a new doc).`,
        });
      }
    }

    // Swarm dashboard integrity
    if (manifest.swarm) {
      const dashPath = path.join(changeDir, manifest.swarm.dashboardPath);
      if (!existsSync(dashPath)) {
        issues.push({
          severity: "warning",
          scope: `change:${slug}`,
          file: path.relative(cwd, dashPath),
          message: `Swarm dashboard "${manifest.swarm.dashboardPath}" not found. Create it to track and resume swarm work.`,
        });
      }
    }
  }

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    checkedChanges,
  };
}
