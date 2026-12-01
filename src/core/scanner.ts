import { execSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

export interface ScanOptions {
  cwd: string;
  maxDepth?: number;
  focus?: string[];
  incremental?: boolean;
  maxFilesPerModule?: number;
  writeOutput?: boolean;
}

export interface ModuleCandidate {
  name: string;
  dir: string;
  fileCount: number;
  approxLoc: number;
  representativeFiles: string[];
}

export interface RouteEntry {
  kind: "http" | "cli" | "page";
  signature: string;
  file: string;
}

export interface RepoMap {
  projectName: string;
  scannedAt: string;
  commitSha: string | null;
  branch: string | null;
  incrementalBase: string | null;
  changedFilesSinceBase: string[];
  techStack: string[];
  manifests: string[];
  entrypoints: string[];
  schemas: string[];
  routes: RouteEntry[];
  directoryTree: string[];
  modules: ModuleCandidate[];
  stats: {
    totalFiles: number;
    totalApproxLoc: number;
    ignoredDirsCount: number;
  };
}

export interface ScanResult {
  repoMap: RepoMap;
  markdown: string;
  mdPath?: string;
  jsonPath?: string;
}

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  ".next",
  ".nuxt",
  ".svelte-kit",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "env",
  "vendor",
  "target",
  ".turbo",
  ".cache",
  ".idea",
  ".vscode",
  ".speccraft",
]);

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "poetry.lock",
  "Cargo.lock",
  "go.sum",
  "composer.lock",
  ".DS_Store",
]);

const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".cs",
  ".rb",
  ".php",
  ".vue",
  ".svelte",
  ".prisma",
  ".sql",
  ".graphql",
  ".gql",
]);

const MANIFEST_NAMES = new Set([
  "package.json",
  "pyproject.toml",
  "requirements.txt",
  "go.mod",
  "Cargo.toml",
  "pom.xml",
  "build.gradle",
  "composer.json",
  "Gemfile",
  "Dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "compose.yml",
  "compose.yaml",
  ".env.example",
  "tsconfig.json",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "vite.config.ts",
  "vite.config.js",
  "vitest.config.ts",
  "jest.config.js",
  "jest.config.ts",
]);

const ENTRYPOINT_PATTERNS = [
  /(^|\/)(index|main|app|server|cli|bootstrap|program)\.(ts|tsx|js|jsx|mjs|py|go|rs)$/i,
  /(^|\/)app\/(layout|page)\.(ts|tsx|js|jsx)$/i,
  /(^|\/)manage\.py$/i,
  /(^|\/)cmd\/[^/]+\/main\.go$/i,
];

const SCHEMA_PATTERNS = [
  /prisma\/schema\.prisma$/i,
  /(^|\/)(schema|schemas|models|entities|dto|types)\//i,
  /(^|\/).*\.(prisma|graphql|gql|sql)$/i,
  /(^|\/).*(schema|model|entity)\.(ts|js|py|go)$/i,
];

const FRAMEWORK_DEPS: Record<string, string> = {
  next: "Next.js",
  react: "React",
  vue: "Vue",
  nuxt: "Nuxt",
  svelte: "Svelte",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  hono: "Hono",
  koa: "Koa",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  "drizzle-orm": "Drizzle ORM",
  typeorm: "TypeORM",
  mongoose: "Mongoose",
  tailwindcss: "Tailwind CSS",
  commander: "Commander CLI",
  zod: "Zod",
  vitest: "Vitest",
  jest: "Jest",
  playwright: "Playwright",
  typescript: "TypeScript",
};

function toPosix(p: string): string {
  return p.split(path.sep).join("/");
}

function tryGit(cwd: string, cmd: string): string | null {
  try {
    return execSync(`git ${cmd}`, {
      cwd,
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim();
  } catch {
    return null;
  }
}

function countLinesFast(filePath: string, maxBytes = 64 * 1024): number {
  try {
    const stat = statSync(filePath);
    if (stat.size === 0) return 0;
    if (stat.size > maxBytes) {
      // Estimate lines for very large files without reading the entire file
      const sample = readFileSync(filePath, { encoding: "utf8" }).slice(0, maxBytes);
      const sampleLines = sample.split("\n").length;
      return Math.round((sampleLines / maxBytes) * stat.size);
    }
    const content = readFileSync(filePath, "utf8");
    return content.split("\n").length;
  } catch {
    return 0;
  }
}

function detectTechStack(cwd: string, manifests: string[]): string[] {
  const stack = new Set<string>();

  const pkgPath = path.join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const allDeps = {
        ...(pkg.dependencies ?? {}),
        ...(pkg.devDependencies ?? {}),
      };
      stack.add("Node.js");
      for (const [dep, label] of Object.entries(FRAMEWORK_DEPS)) {
        if (dep in allDeps) {
          stack.add(label);
        }
      }
    } catch {
      // ignore malformed package.json
    }
  }

  if (manifests.some((m) => m.endsWith("pyproject.toml") || m.endsWith("requirements.txt"))) {
    stack.add("Python");
    const pyText = ["pyproject.toml", "requirements.txt"]
      .map((f) => path.join(cwd, f))
      .filter((p) => existsSync(p))
      .map((p) => readFileSync(p, "utf8").toLowerCase())
      .join("\n");
    if (pyText.includes("fastapi")) stack.add("FastAPI");
    if (pyText.includes("django")) stack.add("Django");
    if (pyText.includes("flask")) stack.add("Flask");
    if (pyText.includes("sqlalchemy")) stack.add("SQLAlchemy");
    if (pyText.includes("pydantic")) stack.add("Pydantic");
    if (pyText.includes("pytest")) stack.add("pytest");
  }

  if (manifests.some((m) => m.endsWith("go.mod"))) stack.add("Go");
  if (manifests.some((m) => m.endsWith("Cargo.toml"))) stack.add("Rust");
  if (manifests.some((m) => m.endsWith("Dockerfile") || m.includes("compose"))) {
    stack.add("Docker");
  }

  return Array.from(stack).sort();
}

function extractRoutesFromFile(absPath: string, relPosix: string): RouteEntry[] {
  const results: RouteEntry[] = [];

  // Next.js App Router API routes or pages
  const nextApiMatch = relPosix.match(/(?:^|\/)app\/(api\/.+)\/route\.(ts|js|tsx|jsx)$/);
  if (nextApiMatch) {
    results.push({
      kind: "http",
      signature: `NEXT_ROUTE /${nextApiMatch[1]}`,
      file: relPosix,
    });
  }

  let content: string;
  try {
    const stat = statSync(absPath);
    if (stat.size > 128 * 1024) return results;
    content = readFileSync(absPath, "utf8");
  } catch {
    return results;
  }

  // Express / Fastify / Hono / Koa / Router routes
  const httpRegex =
    /\b(?:app|router|server|fastify|api)\.(get|post|put|patch|delete|options|head)\(\s*["'`]([^"'`]+)["'`]/gi;
  for (const m of content.matchAll(httpRegex)) {
    results.push({
      kind: "http",
      signature: `${m[1].toUpperCase()} ${m[2]}`,
      file: relPosix,
    });
  }

  // NestJS / FastAPI decorators
  const decoratorRegex =
    /@(?:Get|Post|Put|Patch|Delete|app\.get|app\.post|app\.put|app\.patch|app\.delete|router\.get|router\.post|router\.put|router\.patch|router\.delete)\(\s*["'`]([^"'`]*)["'`]/gi;
  for (const m of content.matchAll(decoratorRegex)) {
    const raw = m[0].split("(")[0].replace(/^@/, "");
    results.push({
      kind: "http",
      signature: `${raw.toUpperCase()} ${m[1] || "/"}`,
      file: relPosix,
    });
  }

  // Commander CLI commands
  const cliRegex = /\.command\(\s*["'`]([^"'`]+)["'`]\s*\)/g;
  for (const m of content.matchAll(cliRegex)) {
    results.push({
      kind: "cli",
      signature: `CLI ${m[1]}`,
      file: relPosix,
    });
  }

  return results;
}

function scoreRepresentativeFile(relPosix: string): number {
  const lower = relPosix.toLowerCase();
  let score = 0;
  if (/(route|router|controller|handler|cli|index|main)\./.test(lower)) score += 30;
  if (/(service|usecase|manager|engine|core|workflow|store)\./.test(lower)) score += 25;
  if (/(schema|model|entity|types|contract)\./.test(lower)) score += 20;
  if (/(page|layout|screen)\./.test(lower)) score += 15;
  if (/\.(test|spec)\.|__tests__|mock|fixture/.test(lower)) score -= 50;
  return score;
}

function inferProjectName(cwd: string): string {
  const pkgPath = path.join(cwd, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { name?: string };
      if (pkg.name) return pkg.name;
    } catch {
      // ignore
    }
  }
  return path.basename(cwd);
}

/**
 * Deterministic 0-token repository scanner.
 * Produces a compact RepoMap + markdown skeleton suitable for Tier 2 LLM Recon.
 */
export function scanRepository(options: ScanOptions): ScanResult {
  const cwd = path.resolve(options.cwd);
  const maxDepth = options.maxDepth ?? 3;
  const maxFilesPerModule = options.maxFilesPerModule ?? 5;
  const focusSet = options.focus?.length
    ? new Set(options.focus.map((f) => f.trim().replace(/\/+$/, "").toLowerCase()))
    : null;

  const commitSha = tryGit(cwd, "rev-parse --short HEAD");
  const branch = tryGit(cwd, "rev-parse --abbrev-ref HEAD");

  // Incremental diff check against previous .speccraft/repo-map.json
  let incrementalBase: string | null = null;
  let changedFilesSinceBase: string[] = [];
  const prevJsonPath = path.join(cwd, ".speccraft", "repo-map.json");
  if (options.incremental && existsSync(prevJsonPath)) {
    try {
      const prev = JSON.parse(readFileSync(prevJsonPath, "utf8")) as {
        commitSha?: string | null;
      };
      if (prev.commitSha) {
        incrementalBase = prev.commitSha;
        const diffOut = tryGit(cwd, `diff --name-only ${prev.commitSha}..HEAD`);
        if (diffOut) {
          changedFilesSinceBase = diffOut
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
    } catch {
      // ignore corrupted cache
    }
  }

  const manifests: string[] = [];
  const entrypoints: string[] = [];
  const schemas: string[] = [];
  const routes: RouteEntry[] = [];
  const directoryTree: string[] = [];
  const allCodeFiles: Array<{ rel: string; loc: number }> = [];

  let totalFiles = 0;
  let totalApproxLoc = 0;
  let ignoredDirsCount = 0;

  function walk(currentDir: string, depth: number): { files: number; loc: number } {
    let dirFiles = 0;
    let dirLoc = 0;

    let entries: string[];
    try {
      entries = readdirSync(currentDir).sort();
    } catch {
      return { files: 0, loc: 0 };
    }

    for (const entry of entries) {
      const absPath = path.join(currentDir, entry);
      const relPosix = toPosix(path.relative(cwd, absPath));

      let stat;
      try {
        stat = statSync(absPath);
      } catch {
        continue;
      }

      if (stat.isDirectory()) {
        if (IGNORED_DIRS.has(entry) || entry.startsWith(".") && entry !== ".github") {
          ignoredDirsCount += 1;
          continue;
        }
        const sub = walk(absPath, depth + 1);
        dirFiles += sub.files;
        dirLoc += sub.loc;

        if (depth < maxDepth && sub.files > 0) {
          const indent = "  ".repeat(depth);
          directoryTree.push(
            `${indent}- \`${relPosix}/\` (${sub.files} files, ~${sub.loc} LOC)`
          );
        }
        continue;
      }

      if (IGNORED_FILES.has(entry)) continue;

      totalFiles += 1;
      dirFiles += 1;

      if (
        MANIFEST_NAMES.has(entry) ||
        relPosix.startsWith(".github/workflows/")
      ) {
        manifests.push(relPosix);
      }

      const ext = path.extname(entry).toLowerCase();
      if (CODE_EXTENSIONS.has(ext)) {
        const loc = countLinesFast(absPath);
        totalApproxLoc += loc;
        dirLoc += loc;
        allCodeFiles.push({ rel: relPosix, loc });

        if (ENTRYPOINT_PATTERNS.some((p) => p.test(relPosix))) {
          entrypoints.push(relPosix);
        }
        if (SCHEMA_PATTERNS.some((p) => p.test(relPosix))) {
          schemas.push(relPosix);
        }

        const isTestFile = /\.(test|spec)\.|^tests?\//i.test(relPosix);
        if (!isTestFile) {
          const extracted = extractRoutesFromFile(absPath, relPosix);
          routes.push(...extracted);
        }
      }
    }

    return { files: dirFiles, loc: dirLoc };
  }

  walk(cwd, 0);

  // Group code files into candidate domain modules
  const moduleBuckets = new Map<
    string,
    { dir: string; files: Array<{ rel: string; loc: number }> }
  >();

  for (const f of allCodeFiles) {
    if (/^(tests?|__tests__|e2e|docs)\//i.test(f.rel)) continue;
    const parts = f.rel.split("/");
    let modKey: string;
    let modDir: string;

    if (
      parts.length >= 3 &&
      ["src", "app", "packages", "services", "apps", "lib", "internal", "pkg"].includes(
        parts[0]
      )
    ) {
      if (
        parts.length >= 4 &&
        ["modules", "features", "domains"].includes(parts[1])
      ) {
        modKey = parts[2];
        modDir = `${parts[0]}/${parts[1]}/${parts[2]}`;
      } else {
        modKey = parts[1];
        modDir = `${parts[0]}/${parts[1]}`;
      }
    } else if (parts.length >= 2) {
      modKey = parts[0];
      modDir = parts[0];
    } else {
      modKey = "root";
      modDir = ".";
    }

    if (focusSet && !focusSet.has(modKey.toLowerCase()) && !focusSet.has(modDir.toLowerCase())) {
      continue;
    }

    const bucket = moduleBuckets.get(modKey) ?? { dir: modDir, files: [] };
    bucket.files.push(f);
    moduleBuckets.set(modKey, bucket);
  }

  const modules: ModuleCandidate[] = Array.from(moduleBuckets.entries())
    .map(([name, bucket]) => {
      const approxLoc = bucket.files.reduce((sum, f) => sum + f.loc, 0);
      const representativeFiles = [...bucket.files]
        .sort((a, b) => {
          const scoreDiff =
            scoreRepresentativeFile(b.rel) - scoreRepresentativeFile(a.rel);
          if (scoreDiff !== 0) return scoreDiff;
          return b.loc - a.loc;
        })
        .slice(0, maxFilesPerModule)
        .map((f) => f.rel);

      return {
        name,
        dir: bucket.dir,
        fileCount: bucket.files.length,
        approxLoc,
        representativeFiles,
      };
    })
    .sort((a, b) => b.approxLoc - a.approxLoc);

  // Deduplicate & cap lists to keep token footprint compact
  const dedupRoutes = Array.from(
    new Map(routes.map((r) => [`${r.signature}::${r.file}`, r])).values()
  ).slice(0, 80);

  const repoMap: RepoMap = {
    projectName: inferProjectName(cwd),
    scannedAt: new Date().toISOString(),
    commitSha,
    branch,
    incrementalBase,
    changedFilesSinceBase,
    techStack: detectTechStack(cwd, manifests),
    manifests: manifests.sort().slice(0, 40),
    entrypoints: entrypoints.sort().slice(0, 30),
    schemas: schemas.sort().slice(0, 40),
    routes: dedupRoutes,
    directoryTree: directoryTree.slice(0, 80),
    modules,
    stats: {
      totalFiles,
      totalApproxLoc,
      ignoredDirsCount,
    },
  };

  const markdown = renderRepoMapMarkdown(repoMap);

  let mdPath: string | undefined;
  let jsonPath: string | undefined;
  if (options.writeOutput !== false) {
    const outDir = path.join(cwd, ".speccraft");
    mkdirSync(outDir, { recursive: true });
    mdPath = path.join(outDir, "repo-map.md");
    jsonPath = path.join(outDir, "repo-map.json");
    writeFileSync(mdPath, markdown, "utf8");
    writeFileSync(jsonPath, JSON.stringify(repoMap, null, 2) + "\n", "utf8");
  }

  return { repoMap, markdown, mdPath, jsonPath };
}

export function renderRepoMapMarkdown(map: RepoMap): string {
  const lines: string[] = [
    `# Repository Scan Map — ${map.projectName}`,
    "",
    `> Generated by \`speccraft scan\` (0-token static scan) at \`${map.scannedAt}\``,
    `> Git: branch \`${map.branch ?? "n/a"}\` | commit \`${map.commitSha ?? "n/a"}\` | Files: **${map.stats.totalFiles}** (~${map.stats.totalApproxLoc} LOC)`,
    "",
  ];

  if (map.incrementalBase) {
    lines.push("## Incremental Diff");
    lines.push(
      `Base commit: \`${map.incrementalBase}\` → **${map.changedFilesSinceBase.length}** changed file(s):`
    );
    for (const f of map.changedFilesSinceBase.slice(0, 40)) {
      lines.push(`- \`${f}\``);
    }
    lines.push("");
  }

  lines.push("## Tech Stack");
  lines.push(
    map.techStack.length > 0
      ? map.techStack.map((t) => `\`${t}\``).join(" · ")
      : "_Undetected_"
  );
  lines.push("");

  lines.push("## Candidate Domain Modules (Reading Budget)");
  if (map.modules.length === 0) {
    lines.push("_No code modules detected._");
  } else {
    lines.push("| Module | Directory | Files | ~LOC | Representative Files (Max Budget) |");
    lines.push("| --- | --- | ---: | ---: | --- |");
    for (const m of map.modules) {
      const reps = m.representativeFiles.map((f) => `\`${f}\``).join(", ");
      lines.push(`| **${m.name}** | \`${m.dir}/\` | ${m.fileCount} | ${m.approxLoc} | ${reps} |`);
    }
  }
  lines.push("");

  lines.push("## Entrypoints & Schemas");
  lines.push(
    `- **Entrypoints (${map.entrypoints.length})**: ${
      map.entrypoints.length > 0
        ? map.entrypoints.map((e) => `\`${e}\``).join(", ")
        : "_None_"
    }`
  );
  lines.push(
    `- **Schemas / Models (${map.schemas.length})**: ${
      map.schemas.length > 0
        ? map.schemas.map((s) => `\`${s}\``).join(", ")
        : "_None_"
    }`
  );
  lines.push(
    `- **Manifests / Config (${map.manifests.length})**: ${
      map.manifests.length > 0
        ? map.manifests.map((m) => `\`${m}\``).join(", ")
        : "_None_"
    }`
  );
  lines.push("");

  if (map.routes.length > 0) {
    lines.push(`## Extracted Routes & Commands (${map.routes.length})`);
    lines.push("| Kind | Signature | File |");
    lines.push("| --- | --- | --- |");
    for (const r of map.routes) {
      lines.push(`| ${r.kind} | \`${r.signature}\` | \`${r.file}\` |`);
    }
    lines.push("");
  }

  lines.push("## Directory Tree");
  if (map.directoryTree.length === 0) {
    lines.push("_Flat repository._");
  } else {
    lines.push(...map.directoryTree);
  }
  lines.push("");

  return lines.join("\n");
}
