#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { Command } from "commander";
import pc from "picocolors";
import { initProject, createChange, loadConfig } from "../core/scaffold.js";
import { getPackageRoot } from "../core/paths.js";
import { component } from "../core/component.js";
import { installPlugin, type PluginTarget } from "../core/plugin.js";
import { validateWorkspace } from "../core/validator.js";
import { getWorkspaceStatus } from "../core/status.js";
import { archiveChange } from "../core/archive.js";
import {
  appendRule,
  diffRule,
  ensureRuleFile,
  findMissingGuidelineRules,
  listRules,
  RULE_SCOPES,
  type RuleScope,
} from "../core/rules.js";
import { promptMissingGuidelines } from "../core/init-prompt.js";
import { buildScopedContext, type WorkerRole } from "../core/context.js";
import { scanRepository } from "../core/scanner.js";
import {
  auditDevopsReadiness,
  DEVOPS_CATEGORY_LABELS,
  initOpsRunbook,
  initGitScripts,
  writeDevopsPlan,
  type DevopsCategory,
  type DevopsTarget,
} from "../core/devops.js";
import type { TargetAgent, UiIntegration } from "../schemas/config.js";
import type { ChangeMode } from "../schemas/change.js";

function getCliVersion(): string {
  try {
    const pkgPath = path.join(getPackageRoot(), "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version?: string };
    return pkg.version || "0.1.0";
  } catch {
    return "0.1.0";
  }
}

const program = new Command();

program
  .name("speccraft")
  .description(
    "Unified Spec-Driven Engineering CLI (Product Spec + Tech Architecture + UI/UX + Living Docs)"
  )
  .version(getCliVersion());

program
  .command("init")
  .description("Initialize SpecCraft Living Docs and configuration in the current project")
  .option("--name <name>", "Project name")
  .option(
    "--ui <mode>",
    "UI integration mode: design-as-code | stitch | figma",
    "design-as-code"
  )
  .option(
    "--target <agents>",
    "Comma-separated AI targets: antigravity,claude,cursor,codex,all",
    "antigravity"
  )
  .option(
    "--webkit",
    "Use .NET and Angular architecture presets alongside the default engineering and behaviour rules",
    false
  )
  .option(
    "-y, --yes",
    "Skip interactive prompts and generate default guideline templates",
    false
  )
  .option("--force", "Overwrite existing template files", false)
  .option("--migrate-templates", "Move unmodified legacy templates on first upgrade", false)
  .action(async (opts) => {
    const cwd = process.cwd();
    const rawTargets: string = opts.target;
    const targets: TargetAgent[] =
      rawTargets === "all"
        ? ["antigravity", "claude", "cursor", "codex"]
        : (rawTargets.split(",").map((s) => s.trim()) as TargetAgent[]);

    const missingGuidelines = findMissingGuidelineRules(cwd);
    let ruleOverrides: Partial<Record<RuleScope, string>> | undefined;
    let skipRuleScopes: RuleScope[] | undefined;

    if (
      missingGuidelines.length > 0 &&
      !opts.yes &&
      process.stdin.isTTY &&
      process.stdout.isTTY
    ) {
      const prompted = await promptMissingGuidelines(cwd, missingGuidelines);
      ruleOverrides = prompted.ruleOverrides;
      skipRuleScopes = prompted.skipRuleScopes;
    }

    const result = initProject({
      cwd,
      projectName: opts.name,
      uiIntegration: opts.ui as UiIntegration,
      targets,
      webkit: Boolean(opts.webkit),
      migrateTemplates: opts.migrateTemplates,
      force: opts.force,
      ruleOverrides,
      skipRuleScopes,
    });

    console.log(pc.green("✓ SpecCraft initialized!"));
    for (const note of result.templateNotes) console.log("  " + note);
    console.log(`  Created: ${result.createdFiles.length} file(s)`);
    if (result.skippedFiles.length > 0) {
      console.log(
        pc.yellow(`  Skipped (existing): ${result.skippedFiles.length} file(s)`)
      );
    }
    console.log(pc.dim(`  Config: ${result.configPath}`));
  });

program
  .command("new <slug>")
  .description("Create a new Change Proposal under .speccraft/changes/<slug>")
  .option("-t, --title <title>", "Human-readable change title")
  .option("-m, --mode <mode>", "Change mode: quick | standard | swarm", "standard")
  .option(
    "--modules <modules>",
    "Comma-separated modular-monolith modules affected (e.g. auth,billing)"
  )
  .option(
    "--shard-tasks",
    "Split tasks into tasks/backend.md, frontend.md, qa.md for parallel Swarm workers",
    false
  )
  .action((slug, opts) => {
    try {
      const modules = opts.modules
        ? String(opts.modules)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      const result = createChange({
        cwd: process.cwd(),
        slug,
        title: opts.title,
        mode: opts.mode as ChangeMode,
        shardTasks: opts.shardTasks,
        modules,
      });
      console.log(pc.green(`✓ Created change "${result.manifest.id}" (${result.manifest.mode} mode)`));
      for (const f of result.createdFiles) {
        console.log(pc.dim(`  + ${f}`));
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("quick <slug> [summary]")
  .description(
    "Quickly scaffold a lightweight change spec (proposal.md + tasks.md only — no architecture/design docs) for small UI tweaks or minor features"
  )
  .option("-t, --title <title>", "Human-readable change title")
  .option(
    "--modules <modules>",
    "Comma-separated modules affected (e.g. auth,ui)"
  )
  .action((slug, summary, opts) => {
    try {
      const modules = opts.modules
        ? String(opts.modules)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      const result = createChange({
        cwd: process.cwd(),
        slug,
        title: opts.title,
        summary: summary ? String(summary) : undefined,
        mode: "quick",
        shardTasks: false,
        modules,
      });
      console.log(
        pc.green(`✓ Created quick spec "${result.manifest.id}" (quick mode)`)
      );
      for (const f of result.createdFiles) {
        console.log(pc.dim(`  + ${f}`));
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("validate [slug]")
  .description("Validate SpecCraft config, design tokens, and cross-pillar change integrity")
  .option("--json", "Emit machine-readable JSON output", false)
  .action((slug, opts) => {
    const result = validateWorkspace(process.cwd(), slug);
    if (opts.json) {
      console.log(JSON.stringify(result, null, 2));
      if (!result.valid) process.exitCode = 1;
      return;
    }

    if (result.errors.length === 0 && result.warnings.length === 0) {
      console.log(
        pc.green(
          `✓ Validation passed (${result.checkedChanges.length} change(s) checked).`
        )
      );
      return;
    }

    for (const e of result.errors) {
      console.log(
        pc.red(`✗ [ERROR] (${e.scope}${e.file ? ` :: ${e.file}` : ""}) ${e.message}`)
      );
    }
    for (const w of result.warnings) {
      console.log(
        pc.yellow(`! [WARN]  (${w.scope}${w.file ? ` :: ${w.file}` : ""}) ${w.message}`)
      );
    }

    if (!result.valid) {
      process.exitCode = 1;
    }
  });

program
  .command("status")
  .description("Show active changes, task progress, and archive count")
  .option("--json", "Emit machine-readable JSON output", false)
  .action((opts) => {
    try {
      const status = getWorkspaceStatus(process.cwd());
      if (opts.json) {
        console.log(JSON.stringify(status, null, 2));
        return;
      }

      console.log(
        pc.bold(`SpecCraft Status — ${status.projectName}`) +
          pc.dim(` (UI: ${status.uiIntegration}, Archived: ${status.archivedCount})`)
      );

      if (status.activeChanges.length === 0) {
        console.log(pc.dim("  No active changes. Run `speccraft new <slug>` to start one."));
        return;
      }

      for (const c of status.activeChanges) {
        const shardTag = c.shardedTasks ? " [sharded]" : "";
        const swarmTag = c.hasSwarmDashboard
          ? ` [dashboard: ${c.swarmStatus || "planned"}]`
          : "";
        const modTag =
          c.modulesAffected.length > 0
            ? ` [modules: ${c.modulesAffected.join(",")}]`
            : "";
        console.log(
          `  • ${pc.cyan(c.id)} (${c.status} | ${c.mode}${shardTag}${swarmTag}${modTag}) — ${c.tasksDone}/${c.tasksTotal} tasks (${c.percent}%)`
        );
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("archive <slug>")
  .description("Archive a completed & synced change proposal")
  .option("--force", "Archive even if tasks remain unchecked", false)
  .action((slug, opts) => {
    try {
      const result = archiveChange({
        cwd: process.cwd(),
        slug,
        force: opts.force,
      });
      console.log(
        pc.green(
          `✓ Archived "${slug}" -> ${result.archivedPath} (${result.tasksDone}/${result.tasksTotal} tasks)`
        )
      );
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("rule [scope]")
  .alias("constitution")
  .description(
    "Manage default project rules: general (constitution), engineering, behaviour, backend (system arch), frontend (system arch), design (design guideline)"
  )
  .option("--add <rule>", "Append a new rule bullet to the chosen scope")
  .option("--list", "List all rule files and their status", false)
  .option("--force", "Reset template for the chosen scope", false)
  .option("--diff", "Preview template differences without changing the rule", false)
  .action((scope, opts) => {
    try {
      const cwd = process.cwd();
      if (opts.list || !scope) {
        const entries = listRules(cwd);
        console.log(pc.bold("SpecCraft Project Rules:"));
        for (const e of entries) {
          const mark = e.exists ? pc.green("✓") : pc.yellow("○");
          console.log(`  ${mark} ${pc.cyan(e.scope.padEnd(8))} -> ${e.relPath}`);
        }
        return;
      }

      const validScopes = RULE_SCOPES;
      const targets: RuleScope[] =
        scope === "all" ? validScopes : [scope as RuleScope];

      for (const s of targets) {
        if (!validScopes.includes(s)) {
          throw new Error(
            `Invalid rule scope "${scope}". Use: ${RULE_SCOPES.join(" | ")} | all.`
          );
        }
        if (opts.diff) {
          console.log(diffRule(cwd,s));
        } else if (opts.add) {
          const res = appendRule(cwd, s, String(opts.add));
          console.log(pc.green(`✓ Added rule to ${res.relPath}`));
        } else {
          const res = ensureRuleFile(cwd, s, Boolean(opts.force));
          console.log(
            pc.green(
              `✓ Rule file (${s}) ${res.created ? "created" : "ready"}: ${res.relPath}`
            )
          );
        }
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("context <slug>")
  .description(
    "Emit the strict allowlisted file manifest for an active change (prevents AI from reading archived/unrelated specs)"
  )
  .option(
    "--role <role>",
    "Worker role: coordinator | backend | frontend | qa",
    "coordinator"
  )
  .option("--json", "Emit machine-readable JSON output", false)
  .action((slug, opts) => {
    try {
      const manifest = buildScopedContext(
        process.cwd(),
        slug,
        opts.role as WorkerRole
      );
      if (opts.json) {
        console.log(JSON.stringify(manifest, null, 2));
        return;
      }
      console.log(
        pc.bold(`Scoped Context — ${manifest.slug} (role: ${manifest.role})`)
      );
      console.log(pc.green("Allowed files:"));
      for (const f of manifest.allowedFiles) {
        console.log(`  + ${f}`);
      }
      console.log(pc.red("Forbidden (DO NOT READ):"));
      for (const g of manifest.forbiddenGlobs) {
        console.log(`  - ${g}`);
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("preview")
  .description("Show configured Docker preview build command and test URLs")
  .option("--json", "Emit machine-readable JSON output", false)
  .action((opts) => {
    try {
      const cfg = loadConfig(process.cwd());
      if (opts.json) {
        console.log(JSON.stringify(cfg.preview, null, 2));
        return;
      }
      console.log(pc.bold(`Docker Preview Config — ${cfg.projectName}`));
      console.log(`  Enabled:     ${cfg.preview.enabled ? "yes" : "no"}`);
      console.log(`  Compose:     ${cfg.preview.composeFile}`);
      console.log(`  Build cmd:   ${pc.cyan(cfg.preview.buildCommand)}`);
      console.log(`  Stop cmd:    ${pc.dim(cfg.preview.downCommand)}`);
      console.log(`  Healthcheck: ${cfg.preview.healthcheckUrl}`);
      console.log("  Preview URLs:");
      for (const u of cfg.preview.urls) {
        console.log(`    • ${u.label}: ${pc.underline(u.url)}`);
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("scan")
  .alias("onboard")
  .description(
    "Zero-token static scan of an existing codebase into .speccraft/repo-map.md (Tier 1 for /speccraft-onboard)"
  )
  .option("--depth <n>", "Max directory tree depth", "3")
  .option(
    "--focus <modules>",
    "Comma-separated module names or directories to focus on (e.g. auth,billing)"
  )
  .option(
    "--max-files <n>",
    "Max representative files budgeted per module",
    "5"
  )
  .option(
    "--incremental",
    "Include git diff against last scanned commit in .speccraft/repo-map.json",
    false
  )
  .option("--no-write", "Print scan output without writing .speccraft/repo-map.*")
  .option("--json", "Emit machine-readable JSON output", false)
  .action((opts) => {
    try {
      const focus = opts.focus
        ? String(opts.focus)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      const result = scanRepository({
        cwd: process.cwd(),
        maxDepth: Number.parseInt(String(opts.depth), 10) || 3,
        maxFilesPerModule: Number.parseInt(String(opts.maxFiles), 10) || 5,
        focus,
        incremental: Boolean(opts.incremental),
        writeOutput: opts.write !== false,
      });

      if (opts.json) {
        console.log(JSON.stringify(result.repoMap, null, 2));
        return;
      }

      const m = result.repoMap;
      console.log(
        pc.green(`✓ Scanned "${m.projectName}" (0 LLM tokens)`) +
          pc.dim(
            ` — ${m.stats.totalFiles} files (~${m.stats.totalApproxLoc} LOC), ${m.modules.length} module(s), ${m.routes.length} route/command(s)`
          )
      );
      if (m.techStack.length > 0) {
        console.log(`  Stack:   ${pc.cyan(m.techStack.join(", "))}`);
      }
      if (m.modules.length > 0) {
        console.log("  Modules:");
        for (const mod of m.modules) {
          console.log(
            `    • ${pc.bold(mod.name)} (${mod.dir}/ — ${mod.fileCount} files, ~${mod.approxLoc} LOC) -> budget: ${mod.representativeFiles.length} file(s)`
          );
        }
      }
      if (m.incrementalBase) {
        console.log(
          pc.yellow(
            `  Incremental diff since ${m.incrementalBase}: ${m.changedFilesSinceBase.length} changed file(s)`
          )
        );
      }
      if (result.mdPath) {
        console.log(pc.dim(`  Map:     ${result.mdPath}`));
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("devops")
  .description(
    "Audit production readiness and list actionable DevOps tasks (CI/CD, self-host log/resource monitoring, SSL, backups, runbook)"
  )
  .option(
    "--target <env>",
    "Deployment target: selfhost | cloud | all",
    "all"
  )
  .option("--write-plan", "Write checklist to .speccraft/devops-plan.md", false)
  .option("--init-git-scripts", "Create scripts/git-flow.mjs if missing", false)
  .option("--init-runbook", "Scaffold docs/ops/RUNBOOK.md if missing", false)
  .option("--json", "Emit machine-readable JSON output", false)
  .action((opts) => {
    try {
      const rawTarget = String(opts.target).toLowerCase();
      if (!["selfhost", "cloud", "all"].includes(rawTarget)) {
        throw new Error(
          `Invalid target "${opts.target}". Use: selfhost | cloud | all.`
        );
      }
      const cwd = process.cwd();
      const target = rawTarget as DevopsTarget;
      const audit = auditDevopsReadiness(cwd, target);
      const gitScript = opts.initGitScripts ? initGitScripts(cwd) : null;

      const planPath = opts.writePlan ? writeDevopsPlan(cwd, audit) : null;
      const runbookRes = opts.initRunbook
        ? initOpsRunbook(cwd, audit.projectName)
        : null;

      if (opts.json) {
        console.log(
          JSON.stringify(
            {
              ...audit,
              gitScript,
              planPath,
              runbookPath: runbookRes?.relPath ?? null,
            },
            null,
            2
          )
        );
        return;
      }

      if (gitScript) console.log((gitScript.created ? "Created " : "Skipped ") + gitScript.relPath);
      console.log(
        pc.bold(`SpecCraft DevOps Readiness — ${audit.projectName}`) +
          pc.dim(` (target: ${audit.target})`)
      );
      if (audit.detectedStack.length > 0) {
        console.log(`  Stack:     ${pc.cyan(audit.detectedStack.join(", "))}`);
      }
      console.log(
        `  Databases: ${
          audit.detectedDatabases.length > 0
            ? pc.cyan(audit.detectedDatabases.join(", "))
            : pc.dim("None detected")
        }`
      );
      console.log(
        `  Status:    ${pc.green(`${audit.summary.configured} configured`)} | ${pc.yellow(
          `${audit.summary.recommended} recommended`
        )} | ${pc.dim(`${audit.summary.optional} optional`)}`
      );

      if (audit.warnings.length > 0) {
        console.log("");
        console.log(pc.yellow("Pre-flight Warnings:"));
        for (const w of audit.warnings) {
          console.log(`  ! [${w.code}] ${w.message}`);
        }
      }

      const categories: DevopsCategory[] = [
        "build-cicd",
        "networking-security",
        "observability",
        "database-safety",
        "ops-docs",
      ];

      for (const cat of categories) {
        const catItems = audit.items.filter((i) => i.category === cat);
        if (catItems.length === 0) continue;
        console.log("");
        console.log(pc.bold(DEVOPS_CATEGORY_LABELS[cat]));
        for (const item of catItems) {
          const badge =
            item.status === "configured"
              ? pc.green("[Configured]")
              : item.status === "recommended"
                ? pc.yellow("[Recommended]")
                : pc.dim("[Optional]");
          console.log(`  • ${badge} ${pc.bold(item.name)} ${pc.dim(`(${item.id})`)}`);
          console.log(`    ${pc.dim(item.reason)}`);
        }
      }

      if (planPath) {
        console.log("");
        console.log(pc.green(`✓ Wrote DevOps plan: ${planPath}`));
      }
      if (runbookRes) {
        console.log(
          pc.green(
            `✓ Ops runbook ${runbookRes.created ? "created" : "already exists"}: ${runbookRes.relPath}`
          )
        );
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

program
  .command("install-plugin")
  .description(
    "Install or update the SpecCraft plugin for Antigravity (~/.gemini/config/plugins/speccraft) and/or Codex (~/.codex)"
  )
  .option(
    "--target <agent>",
    "Target AI agent: antigravity | codex | all",
    "antigravity"
  )
  .option(
    "--dest <dir>",
    "Custom destination directory for the installed plugin (not allowed with --target all)"
  )
  .option(
    "--webkit",
    "Add .NET and Angular architecture presets to the default constitution, engineering and behaviour rules",
    false
  )
  .action((opts) => {
    try {
      const rawTarget = String(opts.target || "antigravity").toLowerCase();
      if (!["antigravity", "codex", "all"].includes(rawTarget)) {
        throw new Error(
          `Invalid target "${opts.target}". Use: antigravity | codex | all.`
        );
      }

      const result = installPlugin({
        target: rawTarget as PluginTarget,
        destDir: opts.dest,
        webkit: Boolean(opts.webkit),
      });

      for (const inst of result.installations) {
        const label = inst.target === "codex" ? "Codex" : "Antigravity";
        console.log(
          pc.green(`✓ Installed SpecCraft ${label} plugin to ${inst.destDir}`)
        );
        console.log(
          pc.dim(
            `  Skills installed: ${inst.skillsInstalled.length} | Rules: ${inst.includedRules.join(", ")}${result.webkit ? " (webkit)" : ""}`
          )
        );
        if (inst.agentsMdPath) {
          console.log(pc.dim(`  Global rules updated: ${inst.agentsMdPath}`));
        }
      }

      if (result.installations.some((i) => i.target === "antigravity")) {
        console.log(
          pc.dim(
            "  Antigravity: Start a new conversation (or reload window) to load updated skills & rules."
          )
        );
      }
      if (result.installations.some((i) => i.target === "codex")) {
        console.log(
          pc.dim(
            "  Codex: Start a new Codex session to load updated skills ($speccraft) & AGENTS.md rules."
          )
        );
      }
    } catch (err) {
      console.error(pc.red(`✗ ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 1;
    }
  });

const catalog = program.command("component").description("Build, check and read the component reference");
for (const action of ["build", "check", "sync", "list", "get"]) {
  const command = catalog.command(action).option("--json","Emit JSON");
  if (action === "get") command.argument("<tag>");
  command.action(async () => {
    const json = command.opts().json;
    try {
      const result = await component(process.cwd(), action, command.args[0]);
      if (json) console.log(JSON.stringify(result));
      else if (Array.isArray(result)) console.log(result.join("\n"));
      else if ("html" in result) console.log(result.html);
      else console.log(action + ": " + result.count + " components");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Component operation failed";
      console.error(json ? JSON.stringify({code:"COMPONENT_ERROR",message}) : message);
      process.exitCode = 1;
    }
  });
}

await program.parseAsync();
