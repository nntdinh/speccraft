import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { getPluginDir, getTemplatesDir } from "./paths.js";

export interface InstallPluginOptions {
  destDir?: string;
  webkit?: boolean;
}

export interface InstallPluginResult {
  destDir: string;
  includedRules: string[];
  webkit: boolean;
}

const WEBKIT_RULE_FILES = [
  "backend-architecture.md",
  "frontend-architecture.md",
] as const;

function renderPluginRule(raw: string): string {
  return raw
    .replaceAll(" — {{PROJECT_NAME}}", "")
    .replaceAll("{{PROJECT_NAME}}", "Default");
}

export function installPlugin(
  opts: InstallPluginOptions = {}
): InstallPluginResult {
  const srcDir = getPluginDir();
  if (!existsSync(srcDir)) {
    throw new Error(`Plugin source directory not found at ${srcDir}`);
  }

  const destDir = opts.destDir
    ? path.resolve(opts.destDir)
    : path.join(os.homedir(), ".gemini", "config", "plugins", "speccraft");

  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(path.dirname(destDir), { recursive: true });
  cpSync(srcDir, destDir, { recursive: true });

  const destRulesDir = path.join(destDir, "rules");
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
  const webkit = Boolean(opts.webkit);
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

  return {
    destDir,
    includedRules,
    webkit,
  };
}
