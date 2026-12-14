---
name: speccraft-review
description: Run the Code Mode parallel 4-angle review workflow (Product Spec, Tech Architecture, UI/UX Consistency, Tasks) on an active SpecCraft change proposal.
---

# SpecCraft Review (Code Mode)

Run a deterministic, low-token multi-angle review before implementation begins.

## Procedure
1. Ensure the target change `<slug>` exists under `.speccraft/changes/<slug>`.
2. Validate with `speccraft validate <slug>`. Review product requirements, technical impact, UI consistency and tasks/verification. Use `run_workflow` with `plugin/workflows/review_change.py` and `{"slug":"<slug>"}` when available for full changes. For quick changes or without that runtime, review in-agent using only existing, authorized artifacts and applicable rules. A swarm coordinator only uses permitted summaries and review results, never opens shards or domain specs.
3. Resolve clear errors, record the review verdict and decisions in the proposal summary and prepare the handoff below. Keep raw reviewer logs internal.

## Gate 1 handoff

Apply this once, including when called from another skill. Work in the active change only.

1. **Implementation plan** — Use `tasks.md` for unsharded work. For sharded work, put the full plan at the top of `swarm-dashboard.md` by role, leaving progress counting to the task shards. Each ordered checkbox names an action, exact file, prerequisites, expected result, verification and rollback if relevant. Preserve verified progress on revisions. Leave new work unchecked until executed and verified.
2. **Checklist** — In `proposal.md`, assess all ten template criteria against the request and plan. Replace prompts with concrete evidence for each checked item. Explain why an irrelevant risk cannot arise. A checked plan criterion never claims implementation or tests passed. Leave violations and missing evidence unchecked.
3. **Findings** — Immediately after group 4 add `### 5. Violations & Unverified Items` only when boxes remain open. For each open box write one short finding in this order:
   - **Violation** (confirmed conflict) or **Unverified** (missing evidence) — first name the criterion by number and title, then identify the exact step/file and offending action or missing fact.
   - **Explanation** — explain the conflict or uncertainty and impact.
   - **Proposed fix** or **Question** — state the correction or ask for the missing decision.
   Example: **Violation — 2.2 No over-engineer & no rogue packages — Step 2 installs lodash without approval.** Explain the dependency impact next, then propose using existing utilities.
4. Reconcile findings with open boxes on every revision. Remove resolved findings and omit section 5 when all pass. Revalidate and check both link targets. Stop and report any missing file, edit conflict or validation failure. Never silently guess or retry indefinitely.
5. **Send one chat message** with exactly two clickable file links in this order: the review checklist, then the detailed implementation plan. Follow them in the same message with this exact heading:

   ### Restate in its own words what it think the user's goals are and what problem they're trying to solve

   In the user's language, briefly paraphrase their desired outcome and the problem they want to solve. Avoid invented motives. Keep this restatement in chat. Include any blocking question and wait for Gate 1 approval. Only set `change.yaml` to `approved` after blockers are resolved and the user approves.
