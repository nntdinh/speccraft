---
name: speccraft-review
description: Run the Code Mode parallel 4-angle review workflow (Product Spec, Tech Architecture, UI/UX Consistency, Tasks) on an active SpecCraft change proposal.
---

# SpecCraft Review (Code Mode)

Run a deterministic, low-token multi-angle review before implementation begins.

## Procedure
1. Ensure the target change `<slug>` exists under `.speccraft/changes/<slug>`.
2. Run the Code Mode workflow using `run_workflow`:
   - `ScriptPath`: `<repo-or-plugin-path>/plugin/workflows/review_change.py`
   - `Args`: `{ "slug": "<slug>" }`
   - `Description`: `"Parallel 4-angle SpecCraft review for <slug>"`
   - **Fallback (Codex / without `run_workflow`)**: Run `speccraft validate <slug>`, then review the active change files (`proposal.md`, `spec-delta.md`, `tech-design.md`, `ui-spec.md`, `tasks.md` or `tasks/*.md`) against `.speccraft/rules/*` across all 4 angles — **Product Spec**, **Tech Architecture**, **UI/UX Consistency**, and **Tasks/Verification** — directly (or via parallel subagents if available) and synthesize the Go/No-Go verdict.
3. Present only the synthesized **Go / No-Go** summary (blockers & actionable fixes) to the user — do not dump raw reviewer logs.
4. Once blockers are resolved and the user approves, update `change.yaml` to `status: "approved"`.
