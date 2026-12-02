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
3. Present only the synthesized **Go / No-Go** summary (blockers & actionable fixes) to the user — do not dump raw reviewer logs.
4. Once blockers are resolved and the user approves, update `change.yaml` to `status: "approved"`.
