---
name: speccraft-onboard
description: Initialize a project from user requirements or existing code, preserving project decisions.
---

Apply speccraft-caveman to replies and documentation by default.

1. Read the request. For an existing project inspect its docs, manifests, entry points, API routes, UI, tests and build configuration. Skip secrets, archives and unrelated changes. For a new project identify users, scope, stack, modules and constraints. Ask about unresolved decisions. Missing backend or frontend rules are normal.
2. Choose one profile per project root from the brief or actual stack. Check existing .speccraft/config.yaml and local rules first. If ambiguous or conflicting, ask before writing. For mixed workspaces identify the requested app root.
   - `web` for full-stack web apps including .NET + Angular. Keep legacy `webkit` profiles. `backend` for services only. `frontend` for web UI only.
   - `mobile` for mobile apps, `desktop` for desktop apps, `cli` for CLI or automation.
3. From project root run `node "plugin/skills/speccraft-onboard/onboard.mjs" "<project name>" "<profile>"` using the repository helper. Default to no backend or frontend architecture files. Never infer consent from stack or profile. Only on explicit request append `backend`, `frontend`, both, or `webkit` for the .NET + Angular pair. It creates missing files only. Preserve existing rules, config, design and docs. Reuse old equivalents. For legacy configs without a profile, pass the confirmed choice each run.
4. Apply engineering-principles.md and behaviour-guideline.md. Tailor the new constitution and only the generated architecture files to the actual stack, boundaries and conventions. Keep WebKit conventions for WebKit only. For UI, align design guidelines and tokens with the project. Show the web components.html catalog when present. For mobile or desktop document a platform component example.
5. Write docs/INDEX.md with purpose, stack, how to run, module links and source paths. Use the implement skill's MODULE.md template for each module. Mark proposed behavior in a greenfield project and distinguish it from implemented behavior.
6. Fill new preview settings from verified commands. For HTTP apps check build, start, health and feature URL with the implement helper. For other apps verify a real invocation or platform launch. Report profile, files, test steps and blockers. Never invent commands or ports.
