import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPluginDir, getTemplatesDir } from "./paths.js";

export type PluginTarget = "antigravity" | "codex" | "all";
export type SinglePluginTarget = "antigravity" | "codex";

export interface InstallPluginOptions {
  target?: PluginTarget;
  destDir?: string;
  webkit?: boolean;
}

export interface TargetInstallDetail {
  target: SinglePluginTarget;
  destDir: string;
  includedRules: string[];
  skillsInstalled: string[];
  agentsMdPath?: string;
}

export interface InstallPluginResult {
  target: PluginTarget;
  destDir: string;
  includedRules: string[];
  webkit: boolean;
  installations: TargetInstallDetail[];
}

const WEBKIT_RULE_FILES = [
  "backend-architecture.md",
  "frontend-architecture.md",
] as const;

export const SPECCRAFT_AGENTS_START = "<!-- speccraft:start -->";
export const SPECCRAFT_AGENTS_END = "<!-- speccraft:end -->";

function renderPluginRule(raw: string): string {
  return raw
    .replaceAll(" — {{PROJECT_NAME}}", "")
    .replaceAll("{{PROJECT_NAME}}", "Default");
}

export function getCodexHomeDir(): string {
  const envHome = process.env.CODEX_HOME?.trim();
  return envHome ? path.resolve(envHome) : path.join(os.homedir(), ".codex");
}

export function upsertManagedAgentsMd(
  agentsMdPath: string,
  rulesContent: string
): void {
  const block = `${SPECCRAFT_AGENTS_START}\n${rulesContent.trim()}\n${SPECCRAFT_AGENTS_END}`;
  mkdirSync(path.dirname(agentsMdPath), { recursive: true });

  if (!existsSync(agentsMdPath)) {
    writeFileSync(agentsMdPath, `${block}\n`, "utf8");
    return;
  }

  const existing = readFileSync(agentsMdPath, "utf8");
  const startIdx = existing.indexOf(SPECCRAFT_AGENTS_START);
  const endIdx = existing.indexOf(SPECCRAFT_AGENTS_END);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existing.slice(0, startIdx);
    const after = existing.slice(endIdx + SPECCRAFT_AGENTS_END.length);
    const updated = `${before}${block}${after}`;
    writeFileSync(
      agentsMdPath,
      updated.endsWith("\n") ? updated : `${updated}\n`,
      "utf8"
    );
    return;
  }

  if (existing.trim().length === 0) {
    writeFileSync(agentsMdPath, `${block}\n`, "utf8");
    return;
  }

  writeFileSync(agentsMdPath, `${existing.trimEnd()}\n\n${block}\n`, "utf8");
}

function writeBundledRules(destRulesDir: string, webkit: boolean): string[] {
  mkdirSync(destRulesDir, { recursive: true });

  const includedRules: string[] = ["AGENTS.md"];

  // Always include default Project Constitution rule in installed plugin
  const constitutionTpl = path.join(
    getTemplatesDir(),
    "rules",
    "constitution.md"
  );
  if (existsSync(constitutionTpl)) {
    const rendered = renderPluginRule(readFileSync(constitutionTpl, "utf8"));
    writeFileSync(path.join(destRulesDir, "constitution.md"), rendered, "utf8");
    includedRules.push("constitution.md");
  }

  // Optional WebKit preset: include Backend & Frontend architecture rules
  if (webkit) {
    const webkitDir = path.join(getTemplatesDir(), "presets", "webkit");
    for (const fileName of WEBKIT_RULE_FILES) {
      const tplPath = path.join(webkitDir, fileName);
      if (!existsSync(tplPath)) {
        throw new Error(`WebKit rule template not found at ${tplPath}`);
      }
      const rendered = renderPluginRule(readFileSync(tplPath, "utf8"));
      writeFileSync(path.join(destRulesDir, fileName), rendered, "utf8");
      includedRules.push(fileName);
    }
  }

  return includedRules;
}

function listSkillNames(skillsSrcDir: string): string[] {
  if (!existsSync(skillsSrcDir)) return [];
  return readdirSync(skillsSrcDir)
    .filter((entry) => statSync(path.join(skillsSrcDir, entry)).isDirectory())
    .sort();
}

function installForAntigravity(
  srcDir: string,
  destDir: string,
  webkit: boolean
): TargetInstallDetail {
  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(path.dirname(destDir), { recursive: true });
  cpSync(srcDir, destDir, { recursive: true });

  const destRulesDir = path.join(destDir, "rules");
  const includedRules = writeBundledRules(destRulesDir, webkit);
  const skillsInstalled = listSkillNames(path.join(srcDir, "skills"));

  return {
    target: "antigravity",
    destDir,
    includedRules,
    skillsInstalled,
  };
}

function installForCodex(
  srcDir: string,
  destDir: string,
  webkit: boolean
): TargetInstallDetail {
  mkdirSync(destDir, { recursive: true });

  // 1. Copy SpecCraft skills into <codexHome>/skills/<skillName> without removing unrelated user skills
  const skillsSrcDir = path.join(srcDir, "skills");
  const skillsDestDir = path.join(destDir, "skills");
  mkdirSync(skillsDestDir, { recursive: true });

  const skillsInstalled = listSkillNames(skillsSrcDir);
  for (const skillName of skillsInstalled) {
    const srcSkill = path.join(skillsSrcDir, skillName);
    const destSkill = path.join(skillsDestDir, skillName);
    rmSync(destSkill, { recursive: true, force: true });
    cpSync(srcSkill, destSkill, { recursive: true });
  }

  // 2. Upsert managed SpecCraft block in <codexHome>/AGENTS.md (preserves user's own rules)
  const agentsRuleSrc = path.join(srcDir, "rules", "AGENTS.md");
  const agentsMdPath = path.join(destDir, "AGENTS.md");
  if (existsSync(agentsRuleSrc)) {
    const rulesContent = readFileSync(agentsRuleSrc, "utf8");
    upsertManagedAgentsMd(agentsMdPath, rulesContent);
  }

  // 3. Store bundled rules reference under <codexHome>/speccraft/rules/
  const destRulesDir = path.join(destDir, "speccraft", "rules");
  mkdirSync(destRulesDir, { recursive: true });
  if (existsSync(agentsRuleSrc)) {
    cpSync(agentsRuleSrc, path.join(destRulesDir, "AGENTS.md"));
  }
  const includedRules = writeBundledRules(destRulesDir, webkit);

  return {
    target: "codex",
    destDir,
    includedRules,
    skillsInstalled,
    agentsMdPath,
  };
}

export function installPlugin(
  opts: InstallPluginOptions = {}
): InstallPluginResult {
  const srcDir = getPluginDir();
  if (!existsSync(srcDir)) {
    throw new Error(`Plugin source directory not found at ${srcDir}`);
  }

  const target: PluginTarget = opts.target ?? "antigravity";
  if (target !== "antigravity" && target !== "codex" && target !== "all") {
    throw new Error(
      `Invalid target "${String(target)}". Use: antigravity | codex | all.`
    );
  }

  if (target === "all" && opts.destDir) {
    throw new Error(
      `Cannot use --dest with --target all because antigravity and codex use separate directories.`
    );
  }

  const webkit = Boolean(opts.webkit);
  const targetsToInstall: SinglePluginTarget[] =
    target === "all" ? ["antigravity", "codex"] : [target];

  const installations: TargetInstallDetail[] = [];

  for (const singleTarget of targetsToInstall) {
    if (singleTarget === "antigravity") {
      const destDir = opts.destDir
        ? path.resolve(opts.destDir)
        : path.join(os.homedir(), ".gemini", "config", "plugins", "speccraft");
      installations.push(installForAntigravity(srcDir, destDir, webkit));
    } else {
      const destDir = opts.destDir
        ? path.resolve(opts.destDir)
        : getCodexHomeDir();
      installations.push(installForCodex(srcDir, destDir, webkit));
    }
  }

  const primary = installations[0];
  return {
    target,
    destDir: primary.destDir,
    includedRules: primary.includedRules,
    webkit,
    installations,
  };
}
