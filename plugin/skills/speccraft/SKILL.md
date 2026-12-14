---
name: speccraft
description: Unified entry point for the SpecCraft framework (Product Spec + Technical Architecture + UI/UX Design + Modular Living Docs + Docker Preview + Rules + Quick Spec + Brownfield Onboard + DevOps Production Readiness). Runs the full automated 2-Gate workflow by default, or routes explicit subcommands (init, onboard, quick, explore, propose, ui-sync, review, implement, preview, sync, devops, status, constitution, arch-backend, arch-frontend, design-guideline).
---

# SpecCraft Unified Workflow (2-Gate Auto-Flow)

By default, when the user gives a feature request with `/speccraft <feature>` (or `/speccraft run <feature>`, including inside `/swarm`), run the **entire lifecycle automatically** and **stop ONLY at the 2 Human Gates** below.

> **Strict Context Boundary**: Always read `docs/INDEX.md`, `docs/modules/`, `.speccraft/rules/*`, and ONLY the single active `.speccraft/changes/<slug>/`. **NEVER** read or grep `.speccraft/archive/**` or unrelated changes.

---

## Default Mode: Automated 2-Gate Workflow

### Phase A — Docs, Design & Review (Auto-run until Gate 1)
1. **Preflight & Rules (First-Time Guideline Check)**:
   - Check whether `.speccraft/config.yaml` and the 3 core project guideline files exist:
     - `.speccraft/rules/backend-architecture.md`
     - `.speccraft/rules/frontend-architecture.md`
     - `.speccraft/rules/design-guideline.md`
   - **If this is the first run (`.speccraft/config.yaml` is missing) OR any of those 3 guideline files do not exist yet in the current project**:
     - **STOP and ask the user** before scaffolding or authoring specs:
       1. **Input / provide** their own guidelines (paste rules or point to existing files for each missing guideline), OR
       2. **Generate** them automatically (either inferred from the existing codebase via `speccraft scan` / short Q&A, or generated from SpecCraft default / `--webkit` templates).
     - Initialize `.speccraft/` (`speccraft init --yes`, or `speccraft init --webkit --yes` if WebKit preset is chosen) and populate the missing guideline file(s) according to the user's choice before continuing Phase A.
   - Read `.speccraft/rules/constitution.md` (always). Single agents and workers also read `engineering-principles.md` and `behaviour-guidline.md` in the same directory when available.
   - **If inside `/swarm` (Thin Coordinator)**: Do **NOT** read `backend-architecture.md`, `frontend-architecture.md`, `design-guideline.md`, `DESIGN.md`, `tokens.json`, or FE/BE skills in the Coordinator. Delegate `tech-design.md` / `ui-spec.md` drafting to domain subagents if needed, or keep Coordinator strictly at `proposal.md` + `spec-delta.md` + `swarm-dashboard.md` level.
   - **If single-agent (`standard`/`quick`)**: Read `.speccraft/rules/backend-architecture.md`, `.speccraft/rules/frontend-architecture.md`, and `.speccraft/rules/design-guideline.md` as needed for the layers you will edit.
2. **Read Living Truth (Modular Monolith)**:
   - Read `docs/INDEX.md`, `docs/modules/README.md`, and affected `docs/modules/<module>/MODULE.md` (if `docs/` has >10 files, run `plugin/workflows/index_docs.py` via `run_workflow`, or if `run_workflow` is unavailable, list filenames under `docs/` and read only affected module docs).
3. **Scaffold & Author Concise Docs**:
   - Pick mode automatically: `swarm` (`--shard-tasks`) if inside an active `/swarm` session (or user explicitly requests parallel multi-workstream execution); `quick` for tiny fixes; `standard` otherwise (default on Codex / single-agent runtimes).
   - Identify affected modular-monolith modules and run `speccraft new <slug> --mode <mode> --modules <m1,m2>`.
   - Fill only mode-specific artifacts (quick uses just proposal.md and tasks.md alongside the manifest) concisely (<= 250 lines/file):
     - `proposal.md` (summary, decisions and ten review checks)
     - `tech-design.md` (Mermaid delta + Module Contract table + **Tiered Verification Matrix** incl. Docker Preview)
     - `ui-spec.md` (Mermaid user flow + 4 UI states + **co-located User Stories & ACs**)
     - `spec-delta.md` (`Given / When / Then`)
     - `tasks.md` (or `tasks/backend.md`, `tasks/frontend.md`, `tasks/qa.md` with disjoint `<!-- owns: ... -->` globs and `<!-- rules: ... -->` headers)
     - `swarm-dashboard.md` (when `swarm` mode: populate Worker Roster, module scope, and Resume Checkpoint so implementation can also be deferred & resumed later)
   - If `uiIntegration` is `stitch` in `.speccraft/config.yaml`, also run `speccraft-ui-sync`.
4. **Auto-Validate & Auto-Review**:
   - Update `change.yaml` (`status: "in-review"`), run `speccraft validate <slug>`, and fix any schema/link issues.
   - Follow `speccraft-review` for the four-angle review and its Gate 1 handoff. Use the in-agent fallback when needed.
5. **HUMAN GATE 1 (STOP & WAIT)**:
   - Deliver the handoff exactly once. One chat message links only the completed `proposal.md` checklist and detailed checkbox plan (`tasks.md`, or `swarm-dashboard.md` for sharded work), then restates the user's goal and problem using the exact heading in `speccraft-review`.
   - Wait for approval and resolve blockers before coding or spawning coding workers.

### Phase B — Implement, Verify & Docker Preview (Auto-run until Gate 2)
Once the user approves Gate 1 (now or resumed later from `swarm-dashboard.md`), run the entire implementation pipeline without stopping:
1. Update `change.yaml` to `status: "implementing"` (and `swarm.status: "running"` if Swarm).
2. **Execute Implementation**:
   - **If in `/swarm` session (or `mode: swarm`) — Thin Coordinator Protocol**:
     - Read ONLY `constitution.md`, `change.yaml`, `proposal.md`, and `swarm-dashboard.md` (if resuming, spawn only `pending`/`paused` workers). **DO NOT** read FE/BE architecture rules, `tech-design.md`, `ui-spec.md`, `DESIGN.md`, `tokens.json`, or FE/BE skills in the Coordinator.
     - Run `speccraft context <slug> --role <backend|frontend|qa>` only to extract each worker's strict file path allowlist for its `brief` (do not open those files in Coordinator).
     - Spawn `tech-worker` (writes `results/backend.md`), `ui-worker` (writes `results/frontend.md`), and `qa-worker` (runs Verification Matrix + Docker Preview, writes `results/qa.md`) with `workspace:"share"`. Each worker self-loads its own rules, docs, and domain skills.
     - Once workers finish, Coordinator reads **ONLY** `.speccraft/changes/<slug>/results/*.md`, updates verified plan checkboxes in `swarm-dashboard.md`, and compiles the Gate 2 report.
   - **Otherwise (or on Codex / when `/swarm` is unavailable)**: Execute tasks sequentially in the main agent (or via native subagents respecting disjoint `owns:` globs) while strictly following `.speccraft/rules/*`.
   - Strictly follow the **Tiered Verification Matrix** and check off `- [x]` in task files.
3. **Verify & Build Docker Preview**:
   - Run all enabled automated test tiers and verify passing status.
   - If `preview.enabled` is true in `.speccraft/config.yaml` (check via `speccraft preview`):
     - Build and start containers using `preview.buildCommand` (e.g. `docker compose up -d --build`). If `docker-compose.yml` is missing, inform the user or scaffold one if requested.
     - Verify container status (`docker compose ps`) and healthcheck (`preview.healthcheckUrl`).
     - Record the live **Preview URL(s)** in `swarm-dashboard.md` (if present).
4. **HUMAN GATE 2 (STOP & WAIT)**:
   - Present: **Implementation Summary + Test Results + Live Docker Preview Link(s) (with stop command) + `speccraft status`**.
   - Let the user test via the Docker Preview link and confirm final sign-off. If the user requests fixes or adjustments, apply them and re-verify before closing.
5. **Post-Gate 2 — Sync Modular Living Docs & Archive (Auto-run after Sign-Off)**:
   - Once the user confirms sign-off at Gate 2, run `speccraft-sync` end-to-end:
     - Run Code Mode `drift_check.py` via `run_workflow` (or if `run_workflow` is unavailable, run git-diff drift detection directly following `speccraft-sync`'s fallback procedure).
     - Sync **User Stories + API/Event Contracts + UI Screens** into each affected module's `docs/modules/<module>/MODULE.md` (and update `docs/modules/README.md`, `docs/product/CAPABILITIES.md`, `docs/architecture/SYSTEM.md` as needed).
     - Re-run `speccraft validate <slug>` + `speccraft status`.
     - Update `swarm-dashboard.md` to `completed` (if present) and run `speccraft archive <slug>`.
   - If the user is ready to ship to production, offer `/speccraft devops` (`speccraft-devops`) to set up CI/CD, monitoring, SSL, backups, and `docs/ops/RUNBOOK.md`.

---

## Manual Subcommands (Optional Override)
If the user explicitly asks for a single step:
- `init` → Check for missing `.speccraft/rules/{backend-architecture.md,frontend-architecture.md,design-guideline.md}`; if missing, ask the user whether to input/provide them or generate them, then run `speccraft init` and populate initial `docs/` & `.speccraft/rules/`.
- `onboard [--quick] [--focus <m1,m2>] [--incremental]` → Follow `speccraft-onboard` (0-token `speccraft scan` + parallel `onboard_repo.py` to generate Living Docs & rules for an existing codebase).
- `quick <description>` → Follow `speccraft-quick` (fast lightweight spec: `proposal.md` + `tasks.md` only, then sync `./docs` & archive).
- `constitution` → Follow `speccraft-constitution` (edit `.speccraft/rules/constitution.md`).
- `arch-backend` → Follow `speccraft-arch-backend` (edit `.speccraft/rules/backend-architecture.md`).
- `arch-frontend` → Follow `speccraft-arch-frontend` (edit `.speccraft/rules/frontend-architecture.md`).
- `design-guideline` → Follow `speccraft-design-guideline` (edit `.speccraft/rules/design-guideline.md`).
- `explore` → Follow `speccraft-explore`.
- `propose <slug>` → Follow `speccraft-propose`.
- `ui-sync <slug>` → Follow `speccraft-ui-sync`.
- `review <slug>` → Follow `speccraft-review` (`review_change.py`).
- `implement <slug>` → Follow `speccraft-implement`.
- `preview` → Run `speccraft preview`, execute Docker build/up, and return clickable test URL(s).
- `sync <slug>` → Follow `speccraft-sync` (`drift_check.py` + sync `docs/modules/` + `speccraft archive`).
- `devops [--target selfhost|cloud]` → Follow `speccraft-devops` (audit production readiness, let user select DevOps modules such as CI/CD, self-host log/resource monitoring, reverse proxy/SSL, backups & runbook, then implement and verify).
- `status` → Run `speccraft status`.
