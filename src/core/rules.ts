import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { getTemplatesDir } from "./paths.js";
import { loadConfig } from "./scaffold.js";

export const RULE_FILES = {
  general: "constitution.md",
  engineering: "engineering-principles.md",
  behaviour: "behaviour-guidline.md",
  backend: "backend-architecture.md",
  frontend: "frontend-architecture.md",
  design: "design-guideline.md",
};

export type RuleScope = keyof typeof RULE_FILES;
export const RULE_SCOPES = Object.keys(RULE_FILES) as RuleScope[];
export const COMMON_RULE_FILES = [RULE_FILES.engineering, RULE_FILES.behaviour];

export const GUIDELINE_SCOPES: RuleScope[] = ["backend", "frontend", "design"];

export interface RuleEntry {
  scope: RuleScope;
  filePath: string;
  relPath: string;
  exists: boolean;
}

export function getRuleFilePath(cwd: string, scope: RuleScope): string {
  const config = loadConfig(cwd);
  return path.join(cwd, config.rulesRoot, RULE_FILES[scope]);
}

export function diffRule(cwd: string, scope: RuleScope): string {
  const template = readFileSync(path.join(getTemplatesDir(), "rules", RULE_FILES[scope]), "utf8")
    .replaceAll("{{PROJECT_NAME}}", loadConfig(cwd).projectName)
    .replaceAll("{{DATE}}", new Date().toISOString().slice(0, 10));
  const result = spawnSync("git", ["diff","--no-index","--",getRuleFilePath(cwd,scope),"-"],
    {cwd,input:template,encoding:"utf8"});
  if (result.status !== 0 && result.status !== 1) throw new Error("Cannot compare rule: " + scope);
  return result.stdout;
}

export function listRules(cwd: string): RuleEntry[] {
  return RULE_SCOPES.map((scope) => {
    const filePath = getRuleFilePath(cwd, scope);
    return {
      scope,
      filePath,
      relPath: path.relative(cwd, filePath).replaceAll("\\", "/"),
      exists: existsSync(filePath),
    };
  });
}

export function findMissingGuidelineRules(
  cwd: string,
  rulesRoot = ".speccraft/rules"
): RuleEntry[] {
  return GUIDELINE_SCOPES.map((scope) => {
    const filePath = path.join(cwd, rulesRoot, RULE_FILES[scope]);
    return {
      scope,
      filePath,
      relPath: path.relative(cwd, filePath).replaceAll("\\", "/"),
      exists: existsSync(filePath),
    };
  }).filter((entry) => !entry.exists);
}

export function ensureRuleFile(
  cwd: string,
  scope: RuleScope,
  force = false
): { filePath: string; relPath: string; created: boolean } {
  const config = loadConfig(cwd);
  const rulesDir = path.join(cwd, config.rulesRoot);
  mkdirSync(rulesDir, { recursive: true });

  const fileName = RULE_FILES[scope];
  const destPath = path.join(rulesDir, fileName);
  const relPath = path.relative(cwd, destPath).replaceAll("\\", "/");

  if (existsSync(destPath) && !force) {
    return { filePath: destPath, relPath, created: false };
  }

  const tplPath = path.join(getTemplatesDir(), "rules", fileName);
  const today = new Date().toISOString().slice(0, 10);
  const raw = readFileSync(tplPath, "utf8")
    .replaceAll("{{PROJECT_NAME}}", config.projectName)
    .replaceAll("{{DATE}}", today);

  writeFileSync(destPath, raw, "utf8");
  return { filePath: destPath, relPath, created: true };
}

export function appendRule(
  cwd: string,
  scope: RuleScope,
  ruleText: string
): { filePath: string; relPath: string } {
  const ensured = ensureRuleFile(cwd, scope, false);
  const trimmed = ruleText.trim();
  if (!trimmed) {
    throw new Error("Rule text cannot be empty.");
  }

  const existing = readFileSync(ensured.filePath, "utf8");
  const separator = existing.endsWith("\n") ? "" : "\n";
  const line = trimmed.startsWith("- ") ? trimmed : `- ${trimmed}`;
  writeFileSync(ensured.filePath, `${existing}${separator}${line}\n`, "utf8");

  return { filePath: ensured.filePath, relPath: ensured.relPath };
}

export function getWorkerRulePaths(
  cwd: string,
  role: "coordinator" | "backend" | "frontend" | "qa"
): string[] {
  const config = loadConfig(cwd);
  const base = config.rulesRoot.replaceAll("\\", "/");
  const general = `${base}/${RULE_FILES.general}`;
  const common = COMMON_RULE_FILES
    .map((name) => `${base}/${name}`)
    .filter((file) => existsSync(path.join(cwd, file)));
  const backend = `${base}/${RULE_FILES.backend}`;
  const frontend = `${base}/${RULE_FILES.frontend}`;
  const design = `${base}/${RULE_FILES.design}`;

  switch (role) {
    case "coordinator":
      return [general];
    case "backend":
      return [general, ...common, backend];
    case "frontend":
      return [general, ...common, frontend, design];
    case "qa":
      return [general, ...common, backend, frontend, design];
  }
}
