---
name: speccraft-fixbug
description: Investigate unexpected behavior, regressions and intermittent failures in SpecCraft projects. Reproduce and propose a fix for approval before any edits.
---

Use speccraft-caveman. Read project rules, docs/INDEX.md, affected module docs and relevant code. Stay within the active change. A small defect still follows this workflow.

1. Trace the symptom to a candidate cause. Compare expected behavior with evidence from relevant code, sanitized logs, inputs and recent changes. Explain the mechanism. Label hypotheses until tested.
2. Reproduce on the unmodified version in a safe local or disposable environment. Use existing tests, commands or a temporary fixture outside project files. Avoid production writes and sensitive data. Minimize the input. Vary the suspected trigger against a control. For intermittent failures record attempts and failures. Revisit the hypothesis if evidence conflicts.
3. Choose the smallest fix that addresses the cause. Identify affected paths, risks, verification and how to undo it. For a difficult bug (e.g. race, cross-module state), offer a fix/<slug> branch from the current branch.

For severe impact **or** likely recurrence, recommend the smallest prevention measure that addresses the confirmed cause. Check existing rules and tests first. Explain why the proposal would catch this failure. Combine measures only for distinct gaps.

| Cause | Suggestion |
| --- | --- |
| A step or convention is easy to forget | Propose exact wording and location for a project rule. State when it applies, what to do and how to verify it. |
| A function mishandles a value or boundary | Propose a unit test with the failing input, expected output and a control. |
| Components disagree or fail together | Propose an integration test naming the boundary, interaction and observable outcome. Include a control. |

Report three short items in the user's language:
- Root cause — mechanism, evidence and remaining uncertainty.
- Reproduction — environment, exact steps, expected vs actual result and frequency.
- Proposed fix — scope, risks, verification and any branch suggestion and the recommended prevention measure.

If reproduction or cause is unconfirmed, report the gap and request the smallest missing evidence. Stop before editing. Otherwise ask for approval of the fix and separate approval for each optional branch, rule or test. A bug report alone never approves the solution.

After approval hand the report and choices to speccraft-implement. If adding a unit or integration test, run it against the original behavior and confirm it fails for the right reason before fixing. Repeat the reproducer, control and adjacent checks after the fix. Reopen diagnosis and approval if the cause or solution changes materially.
