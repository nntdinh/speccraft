---
name: speccraft-implement
description: Implement or resume an approved SpecCraft change (sequential or /swarm with persistent swarm-dashboard.md), enforcing project rules, Tiered TDD, and Docker Preview before Gate 2.
---

# SpecCraft Implement

Execute (or resume) an approved change proposal cleanly with strict context isolation, rule compliance, testing rigor, and a live Docker Preview link.

## Step 1: Load Scoped Context & Check Resume State
1. Run `speccraft context <slug> --role coordinator` — read ONLY the allowlisted files (never `.speccraft/archive/` or unrelated changes).
2. Update `change.yaml` to `status: "implementing"` (and `swarm.status: "running"` if Swarm).
3. Choose execution path:
   - **`quick` or `standard` (single `tasks.md`)**: Read `change.yaml`, `proposal.md`, `tech-design.md`, `ui-spec.md`, `tasks.md`, and `.speccraft/rules/*`, then execute sequentially in the main agent.
   - **`swarm` (sharded `tasks/*.md` or `swarm-dashboard.md` present) — Thin Coordinator Protocol**:
     - Coordinator reads **ONLY** `.speccraft/rules/constitution.md`, `change.yaml`, `proposal.md`, and `swarm-dashboard.md` (skip already `done` workers when resuming!). **DO NOT** read `backend-architecture.md`, `frontend-architecture.md`, `design-guideline.md`, `tech-design.md`, `ui-spec.md`, `DESIGN.md`, `tokens.json`, `tasks/*.md`, or FE/BE skills in the Coordinator.
     - Run `speccraft context <slug> --role <backend|frontend|qa>` only to pass each worker's path allowlist + mandatory rules + result output file in its `brief`:
       - `tech-worker`: owns `tasks/backend.md`, self-loads `constitution.md` + `backend-architecture.md` + `tech-design.md` + `spec-delta.md` + BE skills, writes completion report to `results/backend.md`.
       - `ui-worker`: owns `tasks/frontend.md`, self-loads `constitution.md` + `frontend-architecture.md` + `design-guideline.md` + `ui-spec.md` + `spec-delta.md` + `docs/design/tokens.json` + FE skills, writes completion report to `results/frontend.md`.
       - `qa-worker`: owns `tasks/qa.md`, self-loads `constitution.md` + backend/frontend/design rules + `results/backend.md` + `results/frontend.md`, runs Verification Matrix & Docker Preview, writes completion report to `results/qa.md` (Living Docs sync runs after Gate 2 sign-off via `speccraft-sync`).
     - Keep `owns:` file globs strictly disjoint. Each worker writes a concise report (<= 40 lines: `Status`, `Summary`, `Files Changed`, `Verification`, `Contract/Handoff Notes`) to its `results/<role>.md`.
     - When workers finish, Coordinator reads **ONLY** `results/*.md`, updates `swarm-dashboard.md`, and presents the Gate 2 summary to the user.
   - **Fallback (Codex / without `/swarm`)**: If `/swarm` is unavailable, execute `tasks.md` (or each shard in `tasks/*.md` in order: backend → frontend → qa) sequentially in the main agent or via native subagents with disjoint `owns:` globs, still enforcing `.speccraft/rules/*`, Tiered Verification, and Docker Preview.

## Step 2: Apply the Tiered Verification Matrix
Follow the enabled tiers in `tech-design.md` (and `change.yaml -> verification`):
- **Unit (TDD Red → Green)**: Write failing tests *first* for core business logic, validators, parsers, and API contracts; implement until green.
- **UI Smoke / Visual**: Implement layout/states first, then verify all 4 states (`Loading`, `Empty`, `Error`, `Success`) against `docs/design/tokens.json` and run a smoke test.
- **Integration**: Only when enabled — test real DB/API/cross-module boundaries.
- **Load / Perf**: Only when enabled — benchmark hot paths or SLA-critical endpoints.

## Step 3: Build Docker Preview & Deliver Test Link
If `verification.dockerPreview` is true and `preview.enabled` is true in `.speccraft/config.yaml`:
1. Run `speccraft preview` to inspect `composeFile`, `buildCommand`, `healthcheckUrl`, and `urls`.
2. Execute `preview.buildCommand` (e.g. `docker compose up -d --build`).
3. Verify containers are healthy (`docker compose ps` and check `healthcheckUrl`).
4. Record the live **Preview URL(s)** in `swarm-dashboard.md` (if present) and present them clearly to the user along with `preview.downCommand` for teardown.

## Step 4: Update Checklists & Dashboard
- Check off each completed item (`- [x]`) in `tasks.md` (or `tasks/*.md`).
- If pausing mid-way, update `swarm-dashboard.md` (`Swarm Status: paused`, remaining work, blockers) and `change.yaml` (`swarm.status: "paused"`) so it can be cleanly resumed later.
- Once all implementation tasks and Docker preview are green, stop at **Human Gate 2** for user live testing & sign-off; once approved, proceed to `speccraft-sync` (sync Living Docs + archive).
