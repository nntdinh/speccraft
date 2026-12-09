---
name: speccraft-sync
description: Run Code Mode drift detection comparing implemented code against Modular Living Docs (docs/modules/ + pillars), sync deltas back into docs/, and archive the completed SpecCraft change.
---

# SpecCraft Sync & Archive

Run after **Human Gate 2** sign-off (or manually via `/speccraft sync <slug>`) to prevent Living Docs from going stale — keeping **User Stories & API Contracts grouped by module** under `docs/modules/<module>/MODULE.md` — and then archive the completed change in one go.

## Procedure
1. Run the Code Mode drift detector via `run_workflow`:
   - `ScriptPath`: `<repo-or-plugin-path>/plugin/workflows/drift_check.py`
   - `Args`: `{ "slug": "<slug>" }`
   - `Description`: `"Detect Living Docs drift for <slug>"`
   - **Fallback (Codex / without `run_workflow`)**: Run `git status --short` and `git diff --name-only` (against the base branch or last commit) to list all changed code files, then compare those changes against `docs/modules/<module>/MODULE.md`, `docs/product/CAPABILITIES.md`, `docs/architecture/SYSTEM.md`, and `docs/design/` to identify drifted docs.
2. Review the exact list of `docs/` files flagged as drifted (`modules/`, `product/`, `architecture/`, `design/`).
3. Apply concise updates to the Living Docs:
   - **Per-module truth (`docs/modules/<module>/MODULE.md`)**: Group the module's updated **User Stories + Acceptance Criteria**, **HTTP/RPC & Event API Contracts**, and **UI Screen links** inside its `MODULE.md` (create from `docs/modules/_template/MODULE.md` and register in `docs/modules/README.md` if it is a new module).
   - **Cross-cutting docs**: Update `docs/product/CAPABILITIES.md`, `docs/architecture/SYSTEM.md`, `docs/architecture/contracts/API.md` (thin index only), `docs/design/DESIGN.md`, `tokens.json`, or add an ADR if triggered.
4. Run `speccraft validate <slug>` to verify zero broken links or token schema errors.
5. Update `swarm-dashboard.md` (if present) to `Swarm Status: completed` and `change.yaml` (`swarm.status: "completed"`).
6. Once Living Docs are synced and validation passes, immediately run `speccraft archive <slug>` to mark the change `synced` and move it to `.speccraft/archive/` (which AI agents never read for future active work).
