import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { getTemplatesDir } from "./paths.js";
import { loadConfig } from "./scaffold.js";

export type RuleScope = "general" | "backend" | "frontend" | "design";

export const RULE_FILES: Record<RuleScope, string> = {
  general: "constitution.md",
  backend: "backend-architecture.md",
  frontend: "frontend-architecture.md",
  design: "design-guideline.md",
};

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

export function listRules(cwd: string): RuleEntry[] {
  const scopes: RuleScope[] = ["general", "backend", "frontend", "design"];
  return scopes.map((scope) => {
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
  const backend = `${base}/${RULE_FILES.backend}`;
  const frontend = `${base}/${RULE_FILES.frontend}`;
  const design = `${base}/${RULE_FILES.design}`;

  switch (role) {
    case "coordinator":
      return [general];
    case "backend":
      return [general, backend];
    case "frontend":
      return [general, frontend, design];
    case "qa":
      return [general, backend, frontend, design];
  }
}
