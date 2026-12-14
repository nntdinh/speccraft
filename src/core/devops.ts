import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { getTemplatesDir } from "./paths.js";

export function initGitScripts(cwd: string) {
  const relPath = "scripts/git-flow.mjs";
  const file = path.join(cwd, relPath);
  if (existsSync(file)) return {relPath, created:false};
  mkdirSync(path.dirname(file), {recursive:true});
  writeFileSync(file, readFileSync(path.join(getTemplatesDir(), "devops/git-flow.mjs")), {flag:"wx"});
  return {relPath, created:true};
}

export type DevopsTarget = "selfhost" | "cloud" | "all";

export type DevopsCategory =
  | "build-cicd"
  | "networking-security"
  | "observability"
  | "database-safety"
  | "ops-docs";

export type DevopsItemStatus = "configured" | "recommended" | "optional";

export interface DevopsCatalogItem {
  id: string;
  category: DevopsCategory;
  categoryLabel: string;
  name: string;
  description: string;
  targets: Array<"selfhost" | "cloud">;
  recommendedFor: Array<"selfhost" | "cloud">;
  selfhostOptions?: string[];
  cloudOptions?: string[];
  requiresDatabase?: boolean;
}

export interface DevopsAuditItem extends DevopsCatalogItem {
  status: DevopsItemStatus;
  detectedFiles: string[];
  reason: string;
}

export interface DevopsPreflightWarning {
  code: string;
  message: string;
}

export interface DevopsAuditResult {
  projectName: string;
  target: DevopsTarget;
  detectedStack: string[];
  detectedDatabases: string[];
  hasDatabase: boolean;
  items: DevopsAuditItem[];
  warnings: DevopsPreflightWarning[];
  summary: {
    configured: number;
    recommended: number;
    optional: number;
    total: number;
  };
}

export const DEVOPS_CATEGORY_LABELS: Record<DevopsCategory, string> = {
  "build-cicd": "1. Build, Container & CI/CD",
  "networking-security": "2. Networking, SSL & Security",
  observability: "3. Observability (Logs, Metrics & Alerts)",
  "database-safety": "4. Database & Data Safety",
  "ops-docs": "5. Ops Runbook & Go-Live Docs",
};

export const DEVOPS_CATALOG: DevopsCatalogItem[] = [
  {
    id: "container",
    category: "build-cicd",
    categoryLabel: DEVOPS_CATEGORY_LABELS["build-cicd"],
    name: "Production Containerization",
    description:
      "Multi-stage non-root Dockerfile, .dockerignore, and docker-compose.prod.yml with healthcheck, restart policy, and CPU/RAM limits",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost"],
    selfhostOptions: ["Multi-stage Dockerfile + docker-compose.prod.yml"],
    cloudOptions: ["Multi-stage Dockerfile (Cloud Run / Fly.io / ECS)"],
  },
  {
    id: "cicd",
    category: "build-cicd",
    categoryLabel: DEVOPS_CATEGORY_LABELS["build-cicd"],
    name: "CI/CD Pipeline",
    description:
      "Automated lint -> test -> build/push image -> deploy to staging/prod",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
    selfhostOptions: ["GitHub Actions -> GHCR -> SSH/Docker Compose deploy", "GitLab CI"],
    cloudOptions: ["GitHub Actions -> Cloud provider deploy", "GitLab CI"],
  },
  {
    id: "rollback",
    category: "build-cicd",
    categoryLabel: DEVOPS_CATEGORY_LABELS["build-cicd"],
    name: "Zero-Downtime & Rollback Strategy",
    description:
      "Deploy script with healthcheck verification and fast rollback to previous image tag",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost"],
    selfhostOptions: ["ops/scripts/deploy.sh + ops/scripts/rollback.sh (tagged images)"],
    cloudOptions: ["Platform native revision rollback + smoke check"],
  },
  {
    id: "reverse-proxy",
    category: "networking-security",
    categoryLabel: DEVOPS_CATEGORY_LABELS["networking-security"],
    name: "Reverse Proxy & Auto HTTPS/SSL",
    description:
      "TLS termination with Let's Encrypt, HTTP->HTTPS redirect, gzip/brotli, security headers, and rate limiting",
    targets: ["selfhost"],
    recommendedFor: ["selfhost"],
    selfhostOptions: ["Caddy (auto-HTTPS, minimal config)", "Traefik", "Nginx + Certbot"],
  },
  {
    id: "secrets-env",
    category: "networking-security",
    categoryLabel: DEVOPS_CATEGORY_LABELS["networking-security"],
    name: "Env & Secrets Management",
    description:
      "Standardized .env.prod.example, startup env validation, and secrets setup guide (GitHub Secrets / Docker Secrets / Infisical)",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
  },
  {
    id: "security",
    category: "networking-security",
    categoryLabel: DEVOPS_CATEGORY_LABELS["networking-security"],
    name: "Security Hardening & Pre-flight Scan",
    description:
      "Production CORS/headers check, dependency & Trivy container vulnerability scan, and VPS UFW firewall checklist",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
  },
  {
    id: "log-monitoring",
    category: "observability",
    categoryLabel: DEVOPS_CATEGORY_LABELS["observability"],
    name: "Log Monitoring System",
    description:
      "Centralized container & application log viewing, retention, and search",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
    selfhostOptions: [
      "Dozzle (ultra-light realtime Docker log UI)",
      "Grafana Loki + Alloy/Promtail (searchable log storage)",
    ],
    cloudOptions: ["Better Stack", "Datadog", "CloudWatch / Cloud Logging"],
  },
  {
    id: "resource-monitoring",
    category: "observability",
    categoryLabel: DEVOPS_CATEGORY_LABELS["observability"],
    name: "Resource Monitoring System",
    description:
      "Track host & container CPU, RAM, Disk, and Network usage with dashboards and thresholds",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost"],
    selfhostOptions: [
      "Prometheus + Grafana + Node Exporter + cAdvisor (full stack)",
      "Beszel (lightweight VPS & Docker monitoring)",
      "Netdata (1-click realtime metrics)",
    ],
    cloudOptions: ["Provider native metrics & alerts"],
  },
  {
    id: "uptime-alerting",
    category: "observability",
    categoryLabel: DEVOPS_CATEGORY_LABELS["observability"],
    name: "Uptime & Alerting",
    description:
      "Periodic HTTP/TCP/SSL expiry checks with instant alerts to Telegram, Discord, or Slack",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
    selfhostOptions: ["Uptime Kuma (Docker)"],
    cloudOptions: ["Better Stack Uptime", "UptimeRobot", "Checkly"],
  },
  {
    id: "error-tracking",
    category: "observability",
    categoryLabel: DEVOPS_CATEGORY_LABELS["observability"],
    name: "Error Tracking (APM)",
    description:
      "Capture runtime 500s, unhandled exceptions, and stack traces with release versions",
    targets: ["selfhost", "cloud"],
    recommendedFor: [],
    selfhostOptions: ["GlitchTip (lightweight Sentry-compatible self-host)"],
    cloudOptions: ["Sentry (cloud free tier)"],
  },
  {
    id: "db-backup",
    category: "database-safety",
    categoryLabel: DEVOPS_CATEGORY_LABELS["database-safety"],
    name: "Automated DB Backup & Restore",
    description:
      "Scheduled database dump -> compress -> upload to S3/R2/B2 with retention policy + tested restore script",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost"],
    requiresDatabase: true,
    selfhostOptions: ["Cron container + rclone/aws-cli -> Cloudflare R2 / S3 / B2"],
    cloudOptions: ["Managed DB automated snapshots + point-in-time recovery"],
  },
  {
    id: "db-migration",
    category: "database-safety",
    categoryLabel: DEVOPS_CATEGORY_LABELS["database-safety"],
    name: "Production DB Migration Strategy",
    description:
      "Safe pre-swap migration step integrated into CI/CD or deploy script before routing traffic",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
    requiresDatabase: true,
  },
  {
    id: "runbook",
    category: "ops-docs",
    categoryLabel: DEVOPS_CATEGORY_LABELS["ops-docs"],
    name: "Ops Runbook & Go-Live Checklist",
    description:
      "Living docs/ops/RUNBOOK.md covering deploy, rollback, log inspection, backup restore, and incident playbooks",
    targets: ["selfhost", "cloud"],
    recommendedFor: ["selfhost", "cloud"],
  },
];

function safeReadText(filePath: string): string | null {
  try {
    return readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function listDirFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

function existingRelPaths(cwd: string, candidates: string[]): string[] {
  return candidates.filter((rel) => existsSync(path.join(cwd, rel)));
}

function detectStackAndDatabases(cwd: string): {
  projectName: string;
  stack: string[];
  databases: string[];
  allDeps: Set<string>;
} {
  let projectName = path.basename(cwd);
  const stack = new Set<string>();
  const databases = new Set<string>();
  const allDeps = new Set<string>();

  const pkgPath = path.join(cwd, "package.json");
  const pkgText = safeReadText(pkgPath);
  if (pkgText) {
    try {
      const pkg = JSON.parse(pkgText) as {
        name?: string;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      if (pkg.name) projectName = pkg.name;
      stack.add("Node.js");
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      for (const dep of Object.keys(deps)) {
        allDeps.add(dep.toLowerCase());
      }
      if (allDeps.has("typescript")) stack.add("TypeScript");
      if (allDeps.has("next")) stack.add("Next.js");
      if (allDeps.has("express")) stack.add("Express");
      if (allDeps.has("fastify")) stack.add("Fastify");
      if (allDeps.has("@nestjs/core")) stack.add("NestJS");
      if (allDeps.has("hono")) stack.add("Hono");
      if (allDeps.has("react")) stack.add("React");
      if (allDeps.has("vue")) stack.add("Vue");
      if (allDeps.has("vite")) stack.add("Vite");

      if (allDeps.has("prisma") || allDeps.has("@prisma/client")) {
        stack.add("Prisma");
        databases.add("SQL (Prisma)");
      }
      if (allDeps.has("drizzle-orm")) {
        stack.add("Drizzle");
        databases.add("SQL (Drizzle)");
      }
      if (allDeps.has("pg") || allDeps.has("postgres")) databases.add("PostgreSQL");
      if (allDeps.has("mysql2") || allDeps.has("mysql")) databases.add("MySQL");
      if (allDeps.has("mongoose") || allDeps.has("mongodb")) databases.add("MongoDB");
      if (allDeps.has("better-sqlite3") || allDeps.has("sqlite3")) databases.add("SQLite");
      if (allDeps.has("redis") || allDeps.has("ioredis")) databases.add("Redis");
    } catch {
      // ignore invalid JSON
    }
  }

  if (existsSync(path.join(cwd, "pyproject.toml")) || existsSync(path.join(cwd, "requirements.txt"))) {
    stack.add("Python");
    const pyText =
      (safeReadText(path.join(cwd, "pyproject.toml")) ?? "") +
      "\n" +
      (safeReadText(path.join(cwd, "requirements.txt")) ?? "");
    const lower = pyText.toLowerCase();
    if (lower.includes("fastapi")) stack.add("FastAPI");
    if (lower.includes("django")) stack.add("Django");
    if (lower.includes("psycopg") || lower.includes("asyncpg")) databases.add("PostgreSQL");
    if (lower.includes("pymongo")) databases.add("MongoDB");
    if (lower.includes("redis")) databases.add("Redis");
    if (lower.includes("alembic") || lower.includes("sqlalchemy")) databases.add("SQL (SQLAlchemy)");
  }

  if (existsSync(path.join(cwd, "go.mod"))) {
    stack.add("Go");
    const goMod = (safeReadText(path.join(cwd, "go.mod")) ?? "").toLowerCase();
    if (goMod.includes("pgx") || goMod.includes("lib/pq")) databases.add("PostgreSQL");
    if (goMod.includes("go-sql-driver/mysql")) databases.add("MySQL");
    if (goMod.includes("mongo-driver")) databases.add("MongoDB");
  }

  if (existsSync(path.join(cwd, "Cargo.toml"))) {
    stack.add("Rust");
  }

  if (existsSync(path.join(cwd, "prisma", "schema.prisma"))) {
    const schema = (safeReadText(path.join(cwd, "prisma", "schema.prisma")) ?? "").toLowerCase();
    if (schema.includes("postgresql")) databases.add("PostgreSQL");
    else if (schema.includes("mysql")) databases.add("MySQL");
    else if (schema.includes("sqlite")) databases.add("SQLite");
    else if (schema.includes("mongodb")) databases.add("MongoDB");
  }

  for (const composeName of ["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"]) {
    const text = safeReadText(path.join(cwd, composeName));
    if (!text) continue;
    stack.add("Docker Compose");
    const lower = text.toLowerCase();
    if (lower.includes("postgres")) databases.add("PostgreSQL");
    if (lower.includes("mysql") || lower.includes("mariadb")) databases.add("MySQL/MariaDB");
    if (lower.includes("mongo")) databases.add("MongoDB");
    if (lower.includes("redis")) databases.add("Redis");
  }

  if (existsSync(path.join(cwd, "Dockerfile"))) {
    stack.add("Docker");
  }

  return {
    projectName,
    stack: [...stack],
    databases: [...databases],
    allDeps,
  };
}

function detectItemFiles(cwd: string, id: string, allDeps: Set<string>): string[] {
  switch (id) {
    case "container":
      return existingRelPaths(cwd, [
        "Dockerfile",
        "docker-compose.prod.yml",
        "docker-compose.prod.yaml",
        "compose.prod.yml",
      ]);

    case "cicd": {
      const found: string[] = [];
      const ghDir = path.join(cwd, ".github", "workflows");
      for (const f of listDirFiles(ghDir)) {
        if (f.endsWith(".yml") || f.endsWith(".yaml")) {
          found.push(`.github/workflows/${f}`);
        }
      }
      found.push(...existingRelPaths(cwd, [".gitlab-ci.yml", "Jenkinsfile", ".circleci/config.yml"]));
      return found;
    }

    case "rollback":
      return existingRelPaths(cwd, [
        "ops/scripts/rollback.sh",
        "ops/scripts/deploy.sh",
        "scripts/rollback.sh",
        "scripts/deploy.sh",
      ]);

    case "reverse-proxy":
      return existingRelPaths(cwd, [
        "Caddyfile",
        "ops/proxy/Caddyfile",
        "nginx.conf",
        "ops/proxy/nginx.conf",
        "traefik.yml",
        "traefik.yaml",
        "ops/proxy/traefik.yml",
      ]);

    case "secrets-env":
      return existingRelPaths(cwd, [
        ".env.prod.example",
        ".env.production.example",
        ".env.example",
      ]);

    case "security": {
      const found = existingRelPaths(cwd, [
        "ops/security/hardening.md",
        ".trivyignore",
        "trivy.yaml",
        ".github/workflows/security.yml",
      ]);
      return found;
    }

    case "log-monitoring":
      return existingRelPaths(cwd, [
        "ops/monitoring/loki-config.yml",
        "ops/monitoring/promtail-config.yml",
        "ops/monitoring/alloy-config.alloy",
        "ops/monitoring/docker-compose.logs.yml",
        "ops/monitoring/docker-compose.monitoring.yml",
        "loki-config.yml",
      ]);

    case "resource-monitoring":
      return existingRelPaths(cwd, [
        "ops/monitoring/prometheus.yml",
        "ops/monitoring/docker-compose.monitoring.yml",
        "ops/monitoring/docker-compose.metrics.yml",
        "prometheus.yml",
      ]);

    case "uptime-alerting":
      return existingRelPaths(cwd, [
        "ops/monitoring/docker-compose.uptime.yml",
        "ops/monitoring/uptime-kuma.yml",
      ]);

    case "error-tracking": {
      const found = existingRelPaths(cwd, [
        "sentry.client.config.ts",
        "sentry.server.config.ts",
        "ops/monitoring/docker-compose.glitchtip.yml",
      ]);
      for (const dep of allDeps) {
        if (dep.startsWith("@sentry/") || dep === "sentry-sdk") {
          found.push(`dependency:${dep}`);
          break;
        }
      }
      return found;
    }

    case "db-backup":
      return existingRelPaths(cwd, [
        "ops/backup/backup.sh",
        "ops/backup/restore.sh",
        "ops/backup/docker-compose.backup.yml",
        "scripts/backup.sh",
      ]);

    case "db-migration":
      return existingRelPaths(cwd, [
        "ops/scripts/migrate.sh",
        "prisma/migrations",
        "drizzle",
        "migrations",
      ]);

    case "runbook":
      return existingRelPaths(cwd, ["docs/ops/RUNBOOK.md", "RUNBOOK.md"]);

    default:
      return [];
  }
}

export function auditDevopsReadiness(
  cwd: string,
  target: DevopsTarget = "all"
): DevopsAuditResult {
  const { projectName, stack, databases, allDeps } = detectStackAndDatabases(cwd);
  const hasDatabase = databases.length > 0;

  const filteredCatalog = DEVOPS_CATALOG.filter((item) => {
    if (target === "all") return true;
    return item.targets.includes(target);
  });

  const items: DevopsAuditItem[] = filteredCatalog.map((item) => {
    const detectedFiles = detectItemFiles(cwd, item.id, allDeps);

    let status: DevopsItemStatus;
    let reason: string;

    if (detectedFiles.length > 0) {
      status = "configured";
      reason = `Detected: ${detectedFiles.slice(0, 3).join(", ")}`;
    } else if (item.requiresDatabase && !hasDatabase) {
      status = "optional";
      reason = "No database detected in project dependencies or compose files";
    } else {
      const isRecommended =
        target === "all"
          ? item.recommendedFor.length > 0
          : item.recommendedFor.includes(target);
      status = isRecommended ? "recommended" : "optional";
      reason = isRecommended
        ? target === "all"
          ? `Recommended for ${item.recommendedFor.join(" / ")}`
          : `Recommended for ${target} production`
        : "Optional enhancement";
    }

    return {
      ...item,
      status,
      detectedFiles,
      reason,
    };
  });

  const warnings: DevopsPreflightWarning[] = [];

  if (existsSync(path.join(cwd, "Dockerfile")) && !existsSync(path.join(cwd, ".dockerignore"))) {
    warnings.push({
      code: "MISSING_DOCKERIGNORE",
      message: "Dockerfile exists but .dockerignore is missing (risk of bloating image or leaking .env/node_modules).",
    });
  }

  if (
    !existsSync(path.join(cwd, ".env.example")) &&
    !existsSync(path.join(cwd, ".env.prod.example")) &&
    !existsSync(path.join(cwd, ".env.production.example"))
  ) {
    warnings.push({
      code: "MISSING_ENV_EXAMPLE",
      message: "No .env.example or .env.prod.example found to document required production environment variables.",
    });
  }

  if (existsSync(path.join(cwd, "Dockerfile")) && !existsSync(path.join(cwd, "docker-compose.prod.yml")) && target !== "cloud") {
    warnings.push({
      code: "MISSING_PROD_COMPOSE",
      message: "Dockerfile found, but no docker-compose.prod.yml with production limits/healthcheck detected.",
    });
  }

  const configured = items.filter((i) => i.status === "configured").length;
  const recommended = items.filter((i) => i.status === "recommended").length;
  const optional = items.filter((i) => i.status === "optional").length;

  return {
    projectName,
    target,
    detectedStack: stack,
    detectedDatabases: databases,
    hasDatabase,
    items,
    warnings,
    summary: {
      configured,
      recommended,
      optional,
      total: items.length,
    },
  };
}

export function renderDevopsPlanMarkdown(audit: DevopsAuditResult): string {
  const lines: string[] = [
    `# DevOps & Production Readiness Plan — ${audit.projectName}`,
    "",
    `> Target: \`${audit.target}\` | Stack: ${audit.detectedStack.length > 0 ? audit.detectedStack.join(", ") : "Unknown"} | Databases: ${audit.detectedDatabases.length > 0 ? audit.detectedDatabases.join(", ") : "None detected"}`,
    "",
    "## Summary",
    `- Configured: **${audit.summary.configured}** / ${audit.summary.total}`,
    `- Recommended to set up: **${audit.summary.recommended}**`,
    `- Optional: **${audit.summary.optional}**`,
    "",
  ];

  if (audit.warnings.length > 0) {
    lines.push("## Pre-flight Warnings");
    for (const w of audit.warnings) {
      lines.push(`- **[${w.code}]** ${w.message}`);
    }
    lines.push("");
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

    lines.push(`## ${DEVOPS_CATEGORY_LABELS[cat]}`);
    for (const item of catItems) {
      const box = item.status === "configured" ? "[x]" : "[ ]";
      const badge = item.status.toUpperCase();
      lines.push(`- ${box} **${item.name}** (\`${item.id}\` — ${badge}): ${item.description}`);
      if (item.detectedFiles.length > 0) {
        lines.push(`  - Detected: \`${item.detectedFiles.join("`, `")}\``);
      }
      if (audit.target !== "cloud" && item.selfhostOptions?.length) {
        lines.push(`  - Self-host options: ${item.selfhostOptions.join(" | ")}`);
      }
      if (audit.target !== "selfhost" && item.cloudOptions?.length) {
        lines.push(`  - Cloud options: ${item.cloudOptions.join(" | ")}`);
      }
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}

export function writeDevopsPlan(cwd: string, audit: DevopsAuditResult): string {
  const relPath = path.join(".speccraft", "devops-plan.md");
  const fullPath = path.join(cwd, relPath);
  mkdirSync(path.dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, renderDevopsPlanMarkdown(audit), "utf8");
  return relPath;
}

export function initOpsRunbook(cwd: string, projectName: string, force = false): {
  relPath: string;
  created: boolean;
} {
  const relPath = path.join("docs", "ops", "RUNBOOK.md");
  const fullPath = path.join(cwd, relPath);
  if (existsSync(fullPath) && !force) {
    return { relPath, created: false };
  }
  mkdirSync(path.dirname(fullPath), { recursive: true });
  const content = `# ${projectName} — Operations Runbook

> Living production operations guide. Keep concise (<= 250 lines) and update whenever deployment, monitoring, or backup procedures change.

## 1. Environment & Architecture Summary
- **Deployment Target**: _(Self-host VPS / Cloud PaaS)_
- **Production URL**: \`https://example.com\`
- **Healthcheck Endpoint**: \`GET /health\`
- **Monitoring / Logs URLs**: _(Grafana / Dozzle / Uptime Kuma)_

## 2. Deployment & Rollback
### Standard Deploy
\`\`\`bash
# Replace with your actual production deploy command or CI/CD trigger
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
\`\`\`

### Fast Rollback
\`\`\`bash
# Roll back to previous known-good image tag
IMAGE_TAG=<previous-tag> docker compose -f docker-compose.prod.yml up -d
\`\`\`

## 3. Logs & Resource Monitoring
- **Live Logs**: \`docker compose -f docker-compose.prod.yml logs -f --tail=200\`
- **Resource Usage**: \`docker stats --no-stream\` (or open Grafana / Beszel dashboard)
- **Uptime & Alerts**: Check Uptime Kuma / Alert channel (Telegram / Discord / Slack)

## 4. Database Backup & Restore
### Manual Backup
\`\`\`bash
# Run ops/backup/backup.sh or trigger managed snapshot
\`\`\`

### Restore Procedure
\`\`\`bash
# Run ops/backup/restore.sh <backup-file>
\`\`\`

## 5. Common Incident Playbooks
| Symptom | Likely Cause | First Action |
| :--- | :--- | :--- |
| 502 Bad Gateway | App container crashed or restarting | Check \`docker compose ps\` & recent logs |
| Disk 100% Full | Unpruned Docker images/logs | Run \`docker system prune -af\` & verify log rotation |
| SSL Cert Expired | Reverse proxy ACME challenge blocked | Verify ports 80/443 & DNS A/AAAA record |
| High Memory / OOM | Memory leak or missing container limit | Inspect container metrics & restart affected service |

## 6. Go-Live Manual Checklist
- [ ] DNS records pointed to production server
- [ ] All production secrets configured (no placeholder values)
- [ ] HTTPS certificate active & HTTP redirects to HTTPS
- [ ] Healthcheck verified & Uptime alert tested
- [ ] Backup job tested end-to-end (including restore)
`;
  writeFileSync(fullPath, content, "utf8");
  return { relPath, created: true };
}
