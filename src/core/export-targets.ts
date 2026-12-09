import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { TargetAgent } from "../schemas/config.js";
import { getPluginDir } from "./paths.js";
import { SPECCRAFT_AGENTS_START, upsertManagedAgentsMd } from "./plugin.js";

function copyDirRecursive(
  srcDir: string,
  destDir: string,
  cwd: string,
  force: boolean,
  created: string[],
  skipped: string[]
): void {
  if (!existsSync(srcDir)) return;
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir)) {
    const srcPath = path.join(srcDir, entry);
    const destPath = path.join(destDir, entry);
    if (statSync(srcPath).isDirectory()) {
      copyDirRecursive(srcPath, destPath, cwd, force, created, skipped);
    } else {
      const rel = path.relative(cwd, destPath);
      if (existsSync(destPath) && !force) {
        skipped.push(rel);
        continue;
      }
      copyFileSync(srcPath, destPath);
      created.push(rel);
    }
  }
}

function stripFrontmatter(markdown: string): string {
  return markdown.replace(/^---[\s\S]*?---\s*/, "").trim();
}

export function exportTargetIntegrations(
  cwd: string,
  targets: TargetAgent[],
  force: boolean,
  created: string[],
  skipped: string[]
): void {
  const pluginDir = getPluginDir();
  const skillsSrc = path.join(pluginDir, "skills");
  const workflowsSrc = path.join(pluginDir, "workflows");
  const rulesSrc = path.join(pluginDir, "rules", "AGENTS.md");

  const targetSet = new Set(targets);

  // 1. Universal Agent Skills (.agents/skills + .agents/workflows) for Antigravity & Codex
  if (targetSet.has("antigravity") || targetSet.has("codex")) {
    copyDirRecursive(
      skillsSrc,
      path.join(cwd, ".agents", "skills"),
      cwd,
      force,
      created,
      skipped
    );
    copyDirRecursive(
      workflowsSrc,
      path.join(cwd, ".agents", "workflows"),
      cwd,
      force,
      created,
      skipped
    );
  }

  // 1b. Codex project-level AGENTS.md (managed block so existing instructions are preserved)
  if (targetSet.has("codex") && existsSync(rulesSrc)) {
    const agentsMdPath = path.join(cwd, "AGENTS.md");
    const rel = path.relative(cwd, agentsMdPath);
    const alreadyExists = existsSync(agentsMdPath);
    const alreadyManaged =
      alreadyExists &&
      readFileSync(agentsMdPath, "utf8").includes(SPECCRAFT_AGENTS_START);

    if (alreadyManaged && !force) {
      skipped.push(rel);
    } else {
      upsertManagedAgentsMd(agentsMdPath, readFileSync(rulesSrc, "utf8"));
      created.push(rel);
    }
  }

  // 2. Claude Code slash commands (.claude/commands/speccraft*.md)
  if (targetSet.has("claude") && existsSync(skillsSrc)) {
    const claudeCmdDir = path.join(cwd, ".claude", "commands");
    mkdirSync(claudeCmdDir, { recursive: true });

    for (const skillName of readdirSync(skillsSrc)) {
      const skillFile = path.join(skillsSrc, skillName, "SKILL.md");
      if (!existsSync(skillFile)) continue;

      const destPath = path.join(claudeCmdDir, `${skillName}.md`);
      const rel = path.relative(cwd, destPath);
      if (existsSync(destPath) && !force) {
        skipped.push(rel);
        continue;
      }
      const body = stripFrontmatter(readFileSync(skillFile, "utf8"));
      writeFileSync(
        destPath,
        `${body}\n\n---\nArguments passed by user: $ARGUMENTS\n`,
        "utf8"
      );
      created.push(rel);
    }
  }

  // 3. Cursor rules (.cursor/rules/speccraft.mdc) + .cursorignore archive isolation
  if (targetSet.has("cursor") && existsSync(rulesSrc)) {
    const cursorDir = path.join(cwd, ".cursor", "rules");
    mkdirSync(cursorDir, { recursive: true });
    const destPath = path.join(cursorDir, "speccraft.mdc");
    const rel = path.relative(cwd, destPath);
    if (existsSync(destPath) && !force) {
      skipped.push(rel);
    } else {
      const rulesBody = readFileSync(rulesSrc, "utf8");
      const mdc = [
        "---",
        "description: SpecCraft Spec-Driven Engineering Rules (Product + Tech + UI/UX + Living Docs)",
        "alwaysApply: true",
        "---",
        "",
        rulesBody,
      ].join("\n");
      writeFileSync(destPath, mdc, "utf8");
      created.push(rel);
    }

    const cursorIgnorePath = path.join(cwd, ".cursorignore");
    const ignoreRel = path.relative(cwd, cursorIgnorePath);
    const ignoreEntry = ".speccraft/archive/";
    if (existsSync(cursorIgnorePath)) {
      const current = readFileSync(cursorIgnorePath, "utf8");
      if (!current.includes(ignoreEntry)) {
        writeFileSync(
          cursorIgnorePath,
          `${current.trimEnd()}\n# SpecCraft: keep archived specs out of AI context\n${ignoreEntry}\n`,
          "utf8"
        );
      }
    } else {
      writeFileSync(
        cursorIgnorePath,
        `# SpecCraft: keep archived specs out of AI context\n${ignoreEntry}\n`,
        "utf8"
      );
      created.push(ignoreRel);
    }
  }
}
