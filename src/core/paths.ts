import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolves the package root directory whether running via `tsx` (src/) or compiled `dist/`.
 */
export function getPackageRoot(): string {
  // src/core/paths.ts or dist/core/paths.js -> 2 levels up
  const candidate = path.resolve(__dirname, "..", "..");
  if (existsSync(path.join(candidate, "templates"))) {
    return candidate;
  }
  return process.cwd();
}

export function getTemplatesDir(): string {
  return path.join(getPackageRoot(), "templates");
}

export function getPluginDir(): string {
  return path.join(getPackageRoot(), "plugin");
}

export function getConfigPath(cwd: string): string {
  return path.join(cwd, ".speccraft", "config.yaml");
}
