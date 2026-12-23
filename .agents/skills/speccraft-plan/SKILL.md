---
name: speccraft-plan
description: Assess new requirements, offer a quick edit or prepare a detailed plan for approval.
---

Apply speccraft-caveman to replies and documentation by default.

1. Read project rules, docs/INDEX.md, affected modules and their code. Stay within the active change. Restate the user's problem, intended outcome, scope and exclusions in your own words. Ask focused questions about missing decisions. Never invent business rules.
   - Route defects to speccraft-fixbug before any edit. Honor explicit planning requests.
   - Before creating files, offer a one-line quick edit for clear, local, reversible presentation changes such as text, padding, placement or removing a redundant button. If already asked to proceed immediately, use that consent. Otherwise wait for OK. Hand off to speccraft-implement without PLAN.md or CHECKLIST.md. If declined, use the full plan.
   - Use the full plan for behavior changes, broad impact or unresolved risk. For large tasks suggest feature/<slug> from the current branch and explain why. Ask separately from plan approval.
2. From project root run `node "plugin/skills/speccraft-plan/plan.mjs" <slug> "<summary>"` using the repository helper. Resume an existing slug only for the same request. Edit the two generated files in .speccraft/changes/<slug>/ using the user's language.
3. Complete PLAN.md first. Map requirements to acceptance checks. Group atomic checkboxes by module with exact paths, dependencies, expected results, test inputs, outputs and rollback. Include docs and live verification. No new dependency without permission.
4. Review all ten CHECKLIST.md criteria against the plan and code. Tick only supported claims and add concise evidence. Leave failed or unverified checks empty. For N/A give a reason. Include section 5 directly below the checks only for gaps, unknowns or exceptions. State impact, corrective action or question. Omit section 5 if all ten pass. Never claim a planned test has run.
5. Send two file links, a short problem and outcome summary, 2–4 steps, checklist result and blockers. Wait for explicit approval. Resolve outstanding ambiguity before coding.
