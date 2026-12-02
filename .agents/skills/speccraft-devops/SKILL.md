---
name: speccraft-devops
description: Interactive production-readiness & DevOps setup workflow after implementation is complete. Audits the repo (`speccraft devops --json`), lets the user pick target environment (Self-host VPS vs Cloud/PaaS) and DevOps modules (CI/CD, self-host log & resource monitoring, reverse proxy/SSL, uptime alerts, DB backup/migration, security hardening, Ops Runbook), then generates and validates configs and syncs `docs/ops/RUNBOOK.md`.
---

# SpecCraft DevOps & Production Readiness (`/speccraft-devops` / `/speccraft devops`)

Use this skill after feature implementation is complete (e.g., after **Gate 2**) to prepare the repository for production deployment.

## Execution Protocol

### 1. Zero-Token Repository Audit
- Run `speccraft devops --json` first (do not manually scan the whole repo).
- Inspect the JSON output:
  - `detectedStack` and `detectedDatabases`
  - `items` (with status `configured`, `recommended`, `optional`, plus `selfhostOptions` / `cloudOptions`)
  - `warnings` (e.g., `MISSING_DOCKERIGNORE`, `MISSING_ENV_EXAMPLE`, `MISSING_PROD_COMPOSE`)

### 2. Ask Target Environment & Checklist Selection (Interactive)
Use `ask_question` to let the user choose (skip only if the user already specified exact items in their prompt):

1. **Deployment Target** (single-select):
   - `Self-host VPS / Docker (Recommended)` → re-run or filter with `target: "selfhost"`
   - `Cloud / PaaS (Vercel, Fly.io, Render, AWS, GCP)` → filter with `target: "cloud"`
2. **DevOps Modules to Implement** (multi-select — show `[Recommended]` first and note `[Configured]` items so the user can skip or refresh them):
   - **Build, Container & CI/CD**:
     - `container` — Production `Dockerfile` (multi-stage, non-root), `.dockerignore`, `docker-compose.prod.yml` (healthcheck, restart policy, CPU/RAM limits)
     - `cicd` — CI/CD Pipeline (GitHub Actions / GitLab CI: lint → test → build/push → deploy)
     - `rollback` — Zero-downtime deploy & fast rollback scripts (`ops/scripts/deploy.sh`, `ops/scripts/rollback.sh`)
   - **Networking, SSL & Security**:
     - `reverse-proxy` *(self-host)* — Caddy (auto-HTTPS) / Traefik / Nginx + security headers & rate limiting
     - `secrets-env` — `.env.prod.example` + startup env validation + secrets guide
     - `security` — Prod CORS/headers check, Trivy/dependency scan workflow, VPS UFW firewall checklist
   - **Observability (Logs, Metrics & Alerts)**:
     - `log-monitoring` — Self-host: **Dozzle** (lightweight realtime Docker logs) or **Grafana Loki + Alloy/Promtail**; Cloud: Better Stack / Datadog
     - `resource-monitoring` — Self-host: **Prometheus + Grafana + Node Exporter + cAdvisor** or **Beszel / Netdata**; Cloud: native metrics
     - `uptime-alerting` — Self-host: **Uptime Kuma** (HTTP/SSL checks → Telegram/Discord/Slack); Cloud: Better Stack / UptimeRobot
     - `error-tracking` — **Sentry** (cloud free tier) or **GlitchTip** (self-host)
   - **Database & Data Safety** *(highlight when `hasDatabase: true`)*:
     - `db-backup` — Automated dump → compress → upload to Cloudflare R2 / S3 / B2 + retention + `ops/backup/restore.sh`
     - `db-migration` — Safe pre-swap DB migration step in CI/CD / deploy script
   - **Ops Runbook**:
     - `runbook` — Living `docs/ops/RUNBOOK.md` (deploy, rollback, logs, restore, incident playbooks) + link in `docs/INDEX.md`
3. **Tool Preferences (only when relevant)**:
   - If `log-monitoring` (self-host) is selected → ask: **Dozzle** (lightweight) vs **Grafana Loki + Alloy** (searchable retention).
   - If `resource-monitoring` (self-host) is selected → ask: **Prometheus + Grafana + Node Exporter + cAdvisor** vs **Beszel** (lightweight VPS) vs **Netdata**.
   - If `reverse-proxy` (self-host) is selected → ask: **Caddy** (Recommended, auto-HTTPS) vs **Traefik** vs **Nginx + Certbot**.

### 3. Implement Selected Modules Cleanly
Keep generated files organized and tailored to the detected stack/database:
- Root: `Dockerfile`, `.dockerignore`, `docker-compose.prod.yml`, `.env.prod.example`
- CI/CD: `.github/workflows/ci-cd.yml` (or `.gitlab-ci.yml`)
- Reverse Proxy: `ops/proxy/Caddyfile` (or `nginx.conf` / `traefik.yml`)
- Monitoring: `ops/monitoring/docker-compose.monitoring.yml` + configs (`prometheus.yml`, `loki-config.yml`, `alloy-config.alloy`)
- Backup & Scripts: `ops/backup/backup.sh`, `ops/backup/restore.sh`, `ops/scripts/deploy.sh`, `ops/scripts/rollback.sh`
- Living Docs: `docs/ops/RUNBOOK.md` (scaffold via `speccraft devops --init-runbook` then customize with exact commands/URLs; ensure `docs/INDEX.md` links to `docs/ops/RUNBOOK.md`).
- Security hygiene: NEVER commit real secrets, tokens, or private keys — always use placeholders (`CHANGE_ME`) and environment variables.

### 4. Validate & Sync
- Fix any pre-flight warnings relevant to the selected modules.
- Validate generated configs where tooling is available (e.g., `docker compose -f docker-compose.prod.yml config`, YAML parse check, shell script syntax check).
- Run `speccraft devops --target <chosen> --write-plan` to record the updated production-readiness state in `.speccraft/devops-plan.md`.

### 5. Present Go-Live Handoff Summary
Summarize concisely:
- **Implemented Modules & Clickable File Links**
- **Validation Results**
- **Manual Go-Live Actions Required from User** (exact list of GitHub Secrets / `.env.prod` keys, DNS A/AAAA records, VPS firewall ports `80/443/22`, Telegram/Discord alert webhook URLs, and first backup/restore test).
