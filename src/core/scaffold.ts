import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { stringify as stringifyYaml, parse as parseYaml } from "yaml";
import {
  SpecCraftConfigSchema,
  type SpecCraftConfig,
  type TargetAgent,
  type UiIntegration,
} from "../schemas/config.js";
import {
  ChangeManifestSchema,
  type ChangeMode,
  type ChangeManifest,
} from "../schemas/change.js";
import { getConfigPath, getTemplatesDir } from "./paths.js";
import { exportTargetIntegrations } from "./export-targets.js";
import { getWorkerRulePaths, RULE_FILES, type RuleScope } from "./rules.js";

export interface InitOptions {
  cwd: string;
  projectName?: string;
  uiIntegration?: UiIntegration;
  targets?: TargetAgent[];
  webkit?: boolean;
  force?: boolean;
  ruleOverrides?: Partial<Record<RuleScope, string>>;
  skipRuleScopes?: RuleScope[];
  migrateTemplates?: boolean;
}

export interface InitResult {
  templateNotes: string[];
  createdFiles: string[];
  skippedFiles: string[];
  configPath: string;
}

function renderTemplate(content: string, vars: Record<string, string>): string {
  let out = content;
  for (const [key, value] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
}

function copyTemplateDir(
  srcDir: string,
  destDir: string,
  vars: Record<string, string>,
  force: boolean,
  cwd: string,
  createdFiles: string[],
  skippedFiles: string[]
): void {
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir)) {
    const srcPath = path.join(srcDir, entry);
    const destPath = path.join(destDir, entry);
    const st = statSync(srcPath);
    if (st.isDirectory()) {
      copyTemplateDir(
        srcPath,
        destPath,
        vars,
        force,
        cwd,
        createdFiles,
        skippedFiles
      );
    } else {
      const rel = path.relative(cwd, destPath);
      if (existsSync(destPath) && !force) {
        skippedFiles.push(rel);
        continue;
      }
      const raw = readFileSync(srcPath, "utf8");
      writeFileSync(destPath, renderTemplate(raw, vars), "utf8");
      createdFiles.push(rel);
    }
  }
}

export function loadConfig(cwd: string): SpecCraftConfig {
  const cfgPath = getConfigPath(cwd);
  if (!existsSync(cfgPath)) {
    throw new Error(
      `SpecCraft is not initialized in ${cwd}. Run 'speccraft init' first.`
    );
  }
  const raw = readFileSync(cfgPath, "utf8");
  return SpecCraftConfigSchema.parse(parseYaml(raw));
}

export function initProject(opts: InitOptions): InitResult {
  const cwd = opts.cwd;
  const projectName = opts.projectName || path.basename(cwd);
  const uiIntegration = opts.uiIntegration || "design-as-code";
  const targets: TargetAgent[] =
    opts.targets && opts.targets.length > 0 ? opts.targets : ["antigravity"];
  const force = Boolean(opts.force);

  const createdFiles: string[] = [];
  const skippedFiles: string[] = [];

  const config: SpecCraftConfig = SpecCraftConfigSchema.parse({
    projectName,
    uiIntegration,
    targets,
  });

  const speccraftDir = path.join(cwd, ".speccraft");
  mkdirSync(path.join(cwd, config.changesRoot), { recursive: true });
  mkdirSync(path.join(cwd, config.archiveRoot), { recursive: true });
  mkdirSync(path.join(cwd, config.rulesRoot), { recursive: true });

  const configPath = getConfigPath(cwd);
  if (!existsSync(configPath) || force) {
    mkdirSync(speccraftDir, { recursive: true });
    writeFileSync(configPath, stringifyYaml(config), "utf8");
    createdFiles.push(path.relative(cwd, configPath));
  } else {
    skippedFiles.push(path.relative(cwd, configPath));
  }

  // Context-isolation guardrail banner inside archive/ so AI never reads historical specs by accident
  const archiveGuardPath = path.join(cwd, config.archiveRoot, "README.md");
  if (!existsSync(archiveGuardPath) || force) {
    writeFileSync(
      archiveGuardPath,
      "# SpecCraft Archive (DO NOT READ FOR ACTIVE WORK)\n\n" +
        "> **AI Context Boundary:** Files in `.speccraft/archive/` are historical records of completed changes.\n" +
        "> Never read or grep this folder when planning or implementing active features.\n" +
        "> Always read `docs/INDEX.md` and `docs/modules/` for current Living Truth.\n",
      "utf8"
    );
    createdFiles.push(path.relative(cwd, archiveGuardPath));
  } else {
    skippedFiles.push(path.relative(cwd, archiveGuardPath));
  }

  const today = new Date().toISOString().slice(0, 10);
  const vars = {
    PROJECT_NAME: projectName,
    DATE: today,
  };

  const templateNotes: string[] = [];
  const reusable = [
    ["module/MODULE.md", "modules/_template/MODULE.md"],
    ["screen/SCREEN_TEMPLATE.md", "design/screens/SCREEN_TEMPLATE.md"],
    ["adr/0001-template.md", "architecture/adr/0001-template.md"],
  ];
  for (const [template, old] of reusable) {
    const rel = "templates/" + template;
    const target = path.join(cwd, rel);
    const previous = path.join(cwd, config.docsRoot, old);
    const raw = readFileSync(path.join(getTemplatesDir(), template), "utf8");
    const legacy = existsSync(previous);
    const conflict = existsSync(target);
    let migrate = false;
    if (legacy) {
      const oldText = readFileSync(previous,"utf8").replaceAll("\r\n","\n");
      const date = oldText.match(/^- \*\*Date:\*\* (\d{4}-\d\d-\d\d)$/m)?.[1];
      const matches = oldText === raw.replaceAll("\r\n","\n").replace("{{DATE}}",date ?? "{{DATE}}");
      migrate = !!opts.migrateTemplates && matches && !conflict;
      const state = conflict || !matches ? "Conflict, original retained" :
        migrate ? "Migrated" : "Original retained (use --migrate-templates on first upgrade)";
      templateNotes.push(state + ": " + path.relative(cwd,previous) + " -> " + rel);
    }
    if (conflict && (!force || legacy)) {
      skippedFiles.push(rel);
      continue;
    }
    mkdirSync(path.dirname(target), {recursive:true});
    writeFileSync(target, raw, {flag: conflict ? "w" : "wx"});
    createdFiles.push(rel);
    if (migrate) unlinkSync(previous);
  }
  for (const [template, rel] of [
    ["devops/get-component.mjs","scripts/get-component.mjs"],
    ["component-ref/all-components.html",".speccraft/component-ref/all-components.html"],
  ]) {
    const target = path.join(cwd,rel);
    if (existsSync(target)) {
      skippedFiles.push(rel);
      continue;
    }
    mkdirSync(path.dirname(target), {recursive:true});
    writeFileSync(target, readFileSync(path.join(getTemplatesDir(),template)), {flag:"wx"});
    createdFiles.push(rel);
  }

  const docsTemplateDir = path.join(getTemplatesDir(), "docs");
  copyTemplateDir(
    docsTemplateDir,
    path.join(cwd, config.docsRoot),
    vars,
    force,
    cwd,
    createdFiles,
    skippedFiles
  );

  const rulesTemplateDir = path.join(getTemplatesDir(), "rules");
  const webkitPresetDir = opts.webkit
    ? path.join(getTemplatesDir(), "presets", "webkit")
    : null;
  const skipScopes = new Set<RuleScope>(opts.skipRuleScopes ?? []);
  const overrides = opts.ruleOverrides ?? {};
  const fileToScope = new Map<string, RuleScope>(
    (Object.entries(RULE_FILES) as [RuleScope, string][]).map(([s, f]) => [
      f,
      s,
    ])
  );

  if (existsSync(rulesTemplateDir)) {
    const destRulesDir = path.join(cwd, config.rulesRoot);
    mkdirSync(destRulesDir, { recursive: true });
    for (const entry of readdirSync(rulesTemplateDir)) {
      const scope = fileToScope.get(entry);
      const destPath = path.join(destRulesDir, entry);
      const rel = path.relative(cwd, destPath);
      if (scope && skipScopes.has(scope)) {
        skippedFiles.push(rel);
        continue;
      }
      if (existsSync(destPath) && !force) {
        skippedFiles.push(rel);
        continue;
      }
      const overrideContent = scope ? overrides[scope] : undefined;
      if (overrideContent !== undefined) {
        writeFileSync(destPath, overrideContent, "utf8");
        createdFiles.push(rel);
        continue;
      }
      const presetPath =
        webkitPresetDir && existsSync(path.join(webkitPresetDir, entry))
          ? path.join(webkitPresetDir, entry)
          : null;
      const srcPath = presetPath ?? path.join(rulesTemplateDir, entry);
      const raw = readFileSync(srcPath, "utf8");
      writeFileSync(destPath, renderTemplate(raw, vars), "utf8");
      createdFiles.push(rel);
    }
  }

  exportTargetIntegrations(cwd, targets, force, createdFiles, skippedFiles);

  return {
    templateNotes,
    createdFiles,
    skippedFiles,
    configPath,
  };
}

export interface NewChangeOptions {
  cwd: string;
  slug: string;
  title?: string;
  summary?: string;
  mode?: ChangeMode;
  shardTasks?: boolean;
  modules?: string[];
}

export interface NewChangeResult {
  changeDir: string;
  manifest: ChangeManifest;
  createdFiles: string[];
}

function toTitleCase(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function createChange(opts: NewChangeOptions): NewChangeResult {
  const config = loadConfig(opts.cwd);
  const slug = opts.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
    throw new Error(
      `Invalid change slug "${opts.slug}". Use lowercase kebab-case (e.g. add-user-profile).`
    );
  }

  const changeDir = path.join(opts.cwd, config.changesRoot, slug);
  if (existsSync(changeDir)) {
    throw new Error(`Change "${slug}" already exists at ${changeDir}.`);
  }

  const mode: ChangeMode = opts.mode || config.conventions.defaultMode;
  const shardedTasks = Boolean(opts.shardTasks || mode === "swarm");
  const title = opts.title || toTitleCase(slug);
  const now = new Date().toISOString();
  const modulesAffected = (opts.modules || [])
    .map((m) => m.trim().toLowerCase())
    .filter(Boolean);

  const moduleDocRefs =
    modulesAffected.length > 0
      ? modulesAffected.map((m) => `new:docs/modules/${m}/MODULE.md`)
      : ["docs/modules/README.md"];

  const manifest: ChangeManifest = ChangeManifestSchema.parse({
    id: slug,
    title,
    status: "draft",
    mode,
    shardedTasks,
    modulesAffected,
    pillarsAffected: {
      product: ["docs/product/CAPABILITIES.md"],
      architecture: ["docs/architecture/SYSTEM.md"],
      design: ["docs/design/DESIGN.md"],
      modules: moduleDocRefs,
    },
    verification: {
      unitTdd: true,
      uiSmoke: mode !== "quick",
      integration: false,
      load: false,
      dockerPreview: mode !== "quick" && config.preview.enabled,
    },
    swarm: shardedTasks
      ? {
          dashboardPath: "swarm-dashboard.md",
          status: "planned",
        }
      : undefined,
    owners: [],
    createdAt: now,
    updatedAt: now,
  });

  mkdirSync(changeDir, { recursive: true });
  const createdFiles: string[] = [];

  const manifestPath = path.join(changeDir, "change.yaml");
  writeFileSync(manifestPath, stringifyYaml(manifest), "utf8");
  createdFiles.push(path.relative(opts.cwd, manifestPath));

  const vars = {
    ID: slug,
    TITLE: title,
    MODE: mode,
    DATE: now.slice(0, 10),
    MODULES: modulesAffected.length > 0 ? modulesAffected.join(", ") : "core",
    SUMMARY:
      opts.summary?.trim() || "{{TODO: 1-line summary of what will change}}",
  };

  const changeTplDir = path.join(getTemplatesDir(), "change");
  if (mode === "quick") {
    const rawProp = readFileSync(
      path.join(changeTplDir, "quick-proposal.md"),
      "utf8"
    );
    const propDest = path.join(changeDir, "proposal.md");
    writeFileSync(propDest, renderTemplate(rawProp, vars), "utf8");
    createdFiles.push(path.relative(opts.cwd, propDest));
  } else {
    const templateFiles = [
      "proposal.md",
      "spec-delta.md",
      "tech-design.md",
      "ui-spec.md",
    ];
    for (const file of templateFiles) {
      const raw = readFileSync(path.join(changeTplDir, file), "utf8");
      const dest = path.join(changeDir, file);
      writeFileSync(dest, renderTemplate(raw, vars), "utf8");
      createdFiles.push(path.relative(opts.cwd, dest));
    }
  }

  if (shardedTasks) {
    const dashboardTpl = path.join(changeTplDir, "swarm-dashboard.md");
    if (existsSync(dashboardTpl)) {
      const rawDash = readFileSync(dashboardTpl, "utf8");
      const dashDest = path.join(changeDir, "swarm-dashboard.md");
      writeFileSync(dashDest, renderTemplate(rawDash, vars), "utf8");
      createdFiles.push(path.relative(opts.cwd, dashDest));
    }

    const tasksDir = path.join(changeDir, "tasks");
    mkdirSync(tasksDir, { recursive: true });
    mkdirSync(path.join(changeDir, "results"), { recursive: true });

    const shards: Record<string, string> = {
      "backend.md": `# Backend / Tech Tasks: ${title}\n<!-- owns: src/modules/**, src/api/**, src/core/** -->\n<!-- rules: ${getWorkerRulePaths(opts.cwd, "backend").join(", ")} -->\n<!-- result: results/backend.md -->\n\n- [ ] [TDD] Write failing unit/contract tests for core logic\n- [ ] Implement backend/module code per \`tech-design.md\` and \`backend-architecture.md\`\n- [ ] Write concise completion report (<= 40 lines) to \`results/backend.md\`\n`,
      "frontend.md": `# Frontend / UI Tasks: ${title}\n<!-- owns: src/ui/**, src/components/** -->\n<!-- rules: ${getWorkerRulePaths(opts.cwd, "frontend").join(", ")} -->\n<!-- result: results/frontend.md -->\n\n- [ ] Implement UI flows & states per \`ui-spec.md\`, \`frontend-architecture.md\`, and \`design-guideline.md\`\n- [ ] Verify tokens against \`docs/design/tokens.json\` and run smoke check\n- [ ] Write concise completion report (<= 40 lines) to \`results/frontend.md\`\n`,
      "qa.md": `# Verification, Docker Preview & Docs Sync Tasks: ${title}\n<!-- owns: docs/**, tests/** -->\n<!-- rules: ${getWorkerRulePaths(opts.cwd, "qa").join(", ")} -->\n<!-- result: results/qa.md -->\n\n- [ ] Run enabled tiers from \`tech-design.md\` Verification Matrix\n- [ ] Build Docker preview (\`${config.preview.buildCommand}\`) and verify healthcheck (\`${config.preview.healthcheckUrl}\`)\n- [ ] Run \`drift_check\` and sync module User Stories & API contracts back into \`docs/modules/\`\n- [ ] Write concise verification & preview report (<= 40 lines) to \`results/qa.md\`\n`,
    };

    for (const [name, content] of Object.entries(shards)) {
      const dest = path.join(tasksDir, name);
      writeFileSync(dest, content, "utf8");
      createdFiles.push(path.relative(opts.cwd, dest));
    }
  } else {
    const tasksTpl = mode === "quick" ? "quick-tasks.md" : "tasks.md";
    const raw = readFileSync(path.join(changeTplDir, tasksTpl), "utf8");
    const dest = path.join(changeDir, "tasks.md");
    writeFileSync(dest, renderTemplate(raw, vars), "utf8");
    createdFiles.push(path.relative(opts.cwd, dest));
  }

  return { changeDir, manifest, createdFiles };
}
