---
name: speccraft-implement
description: Implement or resume an approved SpecCraft change (sequential or /swarm with persistent swarm-dashboard.md), enforcing project rules, Tiered TDD, and Docker Preview before Gate 2.
---

# SpecCraft Implement

Execute (or resume) an approved change proposal cleanly with strict context isolation, rule compliance, testing rigor, and a live Docker Preview link.

## Step 1: Load Scoped Context & Check Resume State
1. Run `speccraft context <slug> --role coordinator` — read ONLY the allowlisted files (never `.speccraft/archive/` or unrelated changes).
2. Read `.speccraft/changes/<slug>/change.yaml`, `tech-design.md`, `ui-spec.md`, `tasks.md` (or `tasks/*.md`), and `swarm-dashboard.md` (if present).
3. Update `change.yaml` to `status: "implementing"` (and `swarm.status: "running"` if Swarm).
4. Choose execution path:
   - **`quick` or `standard` (single `tasks.md`)**: Read `.speccraft/rules/*` and execute sequentially in the main agent.
   - **`swarm` (sharded `tasks/*.md` or `swarm-dashboard.md` present)**:
     - Check `swarm-dashboard.md` to see which workers are `pending` or `paused` (skip already `done` workers when resuming!).
     - Run `speccraft context <slug> --role <backend|frontend|qa>` and pass each worker's allowlist + mandatory rules in its `brief`:
       - `tech-worker`: owns `tasks/backend.md`, MUST read `.speccraft/rules/constitution.md` + `.speccraft/rules/backend-architecture.md` + `tech-design.md` + `spec-delta.md`.
       - `ui-worker`: owns `tasks/frontend.md`, MUST read `.speccraft/rules/constitution.md` + `.speccraft/rules/frontend-architecture.md` + `ui-spec.md` + `docs/design/tokens.json`.
       - `qa-worker`: owns `tasks/qa.md`, MUST read `.speccraft/rules/constitution.md` + both architecture rules, runs Verification Matrix, Docker Preview, and Living Docs sync.
     - Keep `owns:` file globs strictly disjoint and update `swarm-dashboard.md` as workers start, pause, or complete.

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
- Once all tasks and Docker preview are green, proceed to `speccraft-sync`.
