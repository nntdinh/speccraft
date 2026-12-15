---
name: speccraft-implement
description: Execute an approved module plan, verify real behavior and hand over a running preview.
---

Apply speccraft-caveman to replies and documentation by default.

1. Read the approved active CHECKLIST.md and PLAN.md, applicable .speccraft/rules, docs/INDEX.md and affected modules. Resolve blockers before coding. No unrelated changes or new dependencies without approval.
2. Follow the plan by module. Test core logic and API contracts red then green. For UI reuse project components, tokens and web samples when present. Verify UI states visually. Run relevant tests, typecheck and build. Record results and tick each step only after proof.
3. Update docs/modules/<module>/MODULE.md using templates/module/MODULE.md. Include user stories, acceptance criteria, a real Mermaid workflow, rules, APIs, data and screens where relevant. Keep docs/INDEX.md current. Compare the diff against the plan and docs.
4. Review trusted .speccraft/config.yaml commands. For non-HTTP projects build and test a real invocation or platform launch. For HTTP apps from project root invoke plugin/skills/speccraft-implement/preview.mjs with actual values as separate arguments:
```sh
node "plugin/skills/speccraft-implement/preview.mjs" --build "<build>" --start "<start>" --health "<healthcheck>" --url "<feature URL>"
```
Use a terminating rebuild command. For Docker use the configured compose up -d --build and omit --start. For local apps use --start for a background server. Stop only a preview you own before restarting. Optional --timeout is readiness time in ms. Respect disabled preview and report it. Check the actual feature with real input beyond HTTP readiness. Never report success on failure.
5. Record evidence in PLAN.md. Send short results, a feature URL or launch command and 1–3 test steps. Leave runnable previews available. Iterate on feedback and repeat verification. Mark complete only after user sign-off.
