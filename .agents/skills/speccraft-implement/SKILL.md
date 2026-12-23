---
name: speccraft-implement
description: Implement an approved plan, quick edit or diagnosed bug. Verify live, then commit and archive after acceptance.
---

Apply speccraft-caveman to replies and documentation by default.

1. Read the approved active CHECKLIST.md and PLAN.md or the approved quick request or bug report in chat. Read applicable .speccraft/rules, docs/INDEX.md and affected modules. Resolve blockers before coding. No unrelated changes or new dependencies without approval.
   - Record branch, HEAD (or unborn state), staged, unstaged and untracked changes before edits. Preserve user work. For large tasks or difficult bugs offer a separate feature/<slug> or fix/<slug> branch from the current branch if not discussed. Only switch with explicit consent. Never force a switch or reuse a conflicting name.
   - For bugs require approval of the diagnosis, reproduction and fix. Apply only approved optional rules or tests. Keep mandatory project checks. For an approved rule, update the agreed location and verify it covers the missed step. For a new unit or integration test, confirm it fails for the reported cause before fixing and passes afterward. Repeat the reproducer and control. Reassess material changes with the user.
2. Work by task. Track each task's files and hunks for separate commits. No commits yet. Test core logic and API contracts red then green. For UI reuse project components, tokens and web samples when present. Verify UI states visually. Run relevant tests, typecheck and build. Record results and tick each step only after proof.
3. When behavior or contracts change, update docs/modules/<module>/MODULE.md using templates/module/MODULE.md. Include user stories, acceptance criteria, a real Mermaid workflow, rules, APIs, data and screens where relevant. Keep docs/INDEX.md current. Compare the diff against the approved scope. Capture the version tested, including new files.
4. Review trusted .speccraft/config.yaml commands. For non-HTTP projects build and test a real invocation or platform launch. For HTTP apps from project root invoke the repository preview helper with actual values as separate arguments:
```sh
node "plugin/skills/speccraft-implement/preview.mjs" --build "<build>" --start "<start>" --health "<healthcheck>" --url "<feature URL>"
```
Use a terminating rebuild command. For Docker use the configured compose up -d --build and omit --start. For local apps use --start for a background server. Stop only a preview you own before restarting. Optional --timeout is readiness time in ms. Respect disabled preview and report it. Check the actual feature with real input beyond HTTP readiness. Never report success on failure.
5. Record evidence in PLAN.md for planned work or chat for quick edits and bugs. Send short results, a feature URL or launch command and 1–3 test steps. Leave runnable previews available. Iterate on feedback and repeat verification.

## Finish only after explicit live acceptance

Approval to code is separate from acceptance. Failed checks, feedback or changes to the tested version require another verification and sign-off. Never commit before acceptance, including before Docker builds.

1. Compare branch, HEAD and tested contents again. Commit only reviewed task changes locally, one commit per task. Preserve unrelated staged content using explicit paths. If hunks overlap or ownership is unclear, stop and ask. Never include secrets, force-add ignored files, bypass hooks, push or merge. Check each commit diff and record its SHA. If Git fails or a required commit is missing, keep the change active. On retry verify existing commits and resume the missing step. Never create empty commits.
2. Record results, acceptance and task SHAs in the active PLAN.md or create a short .speccraft/changes/<slug>/SUMMARY.md for quick edits and bugs. Include the three bug report items when relevant. Use a fresh kebab-case slug for work without a plan. Never overwrite another change. Confirm the committed scope matches the accepted version.
3. From the repository root run once per change:
```sh
node "plugin/skills/speccraft-implement/archive.mjs" <slug> <full-final-task-SHA> --accepted
```
The flag attests to actual user acceptance. The helper checks HEAD and moves the active folder to .speccraft/archive/<slug>/ without reading archived contents. Use only these default roots. Stop on custom paths, a collision or an error. Report the failed step and retain existing commits. Keep ignored records local. If records are Git-managed, commit only their move separately. Retry a failed documentation commit without repeating the move. Report task SHAs and archive path.
