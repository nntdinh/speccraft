# SpecCraft Engineering Rules

When working in a SpecCraft-enabled repository (`.speccraft/config.yaml` exists):

1. **Strict Context Isolation (Prevent Mixing Old & New Specs)**:
   - **Read Living Truth First**: Always start with `docs/INDEX.md` and `docs/modules/README.md` (plus affected `docs/modules/<module>/MODULE.md`).
   - **Read Project Rules**: Load `.speccraft/rules/constitution.md` (all agents), `.speccraft/rules/backend-architecture.md` (Backend/Coordinator/QA), and `.speccraft/rules/frontend-architecture.md` (Frontend/Coordinator/QA).
   - **Single Active Change Only**: Inside `.speccraft/changes/`, read ONLY the single active change directory `.speccraft/changes/<active-slug>/` (use `speccraft context <slug> --role <role>` to get the exact allowlist).
   - **Hard Ban**: NEVER read, grep, or glob `.speccraft/archive/**` or unrelated `.speccraft/changes/<other-slug>/**` unless the user explicitly asks for historical lookup.
2. **Modular Monolith Living Docs (No Wall of Text)**:
   - Group **User Stories + Acceptance Criteria + API/Event Contracts + UI Screens** per domain module inside `docs/modules/<module>/MODULE.md` instead of scattering them across global files.
   - Keep every doc concise (target <= 150 lines, hard budget 250 lines). Lead with a **5-line Executive Summary**, **Mermaid diagrams**, and **Decision/Contract tables**.
3. **Right-Size the Ceremony & Persistent Swarm Dashboard**:
   - Small bugfixes, simple UI tweaks, or minor features → `quick` mode via `/speccraft-quick` or `speccraft quick <slug> "<summary>"` (`proposal.md` + `tasks.md` only — no architecture/design docs, still syncs `./docs` & archives).
   - Standard features → `standard` mode (all pillars in one `tasks.md`).
   - Large multi-workstream features or `/swarm` runs → `swarm` mode (`--shard-tasks` into `tasks/backend.md`, `tasks/frontend.md`, `tasks/qa.md` with disjoint `owns:` globs + persistent `swarm-dashboard.md` for tracking & resuming later).
4. **Tiered Testing (Pragmatic TDD) & Docker Preview**:
   - Core business logic, parsers, validators, API contracts → **TDD (Red → Green)** first.
   - UI layout/styling → implement first, verify visually + smoke test.
   - Integration & Load tests → only when enabled in `tech-design.md`'s Verification Matrix.
   - **Docker Preview**: After implementation & tests pass (when `preview.enabled: true` in `.speccraft/config.yaml`), build and start Docker (`preview.buildCommand`), verify `preview.healthcheckUrl`, and present clickable **Preview URL(s)** at Gate 2 so the user can test live.
5. **2-Gate Auto-Workflow & Swarm Enforcement Protocol**:
   - **Never stop between micro-steps**: Run Phase A (Explore → Propose → Validate → `review_change.py`) end-to-end and stop at **Human Gate 1 (Docs & Plan Approval)**; after approval, run Phase B (Implement → Tests → Docker Preview → `drift_check.py` → Sync `docs/modules/`) end-to-end and stop at **Human Gate 2 (Live Test & Final Sign-Off before `speccraft archive`)**.
   - **Swarm Coordinator**: Never spawn coding workers before Gate 1 approval and a passing `speccraft validate <slug>`. Always maintain `.speccraft/changes/<slug>/swarm-dashboard.md` (plan at Gate 1, update worker states/handoff checkpoints so work can be paused and resumed later). Always assign `workspace:"share"` and pass in each worker's `brief`: (a) its `tasks/<shard>.md`, (b) disjoint `owns:` globs, (c) its mandatory `.speccraft/rules/*` files (`constitution.md` + `backend-architecture.md` for backend, `constitution.md` + `frontend-architecture.md` for frontend), (d) the strict allowlist from `speccraft context <slug> --role <role>`, and (e) the Tiered Verification Matrix.
   - **Swarm Workers**: Always read your assigned `.speccraft/rules/*` files first. Never read `.speccraft/archive/` or unrelated changes. Never modify files outside your `owns:` globs. Tick `- [x]` in your task shard and run your tier tests before reporting completion on the board.
   - **Close Gate**: Never close a swarm or mark a change done until `speccraft status` shows 100% tasks complete, Docker preview is verified (if enabled), `drift_check.py` has run, `docs/modules/` is synced, and `swarm-dashboard.md` is updated to `completed`.
