---
name: speccraft-onboard
description: Initialize a project from user requirements or existing code, preserving project decisions.
---

Apply speccraft-caveman to replies and documentation by default.

1. Read the request. For an existing project inspect its docs, manifests, entry points, API routes, UI, tests and build configuration. Skip secrets, archives and unrelated changes. For a new project identify users, scope, stack, modules and constraints. Ask about unresolved decisions and missing architecture or UI rules (import or generate).
2. From the project root run `node "plugin/skills/speccraft-onboard/onboard.mjs" "<project name>"` using the repository helper. It creates missing files only. Preserve existing rules, design and docs. Reuse old equivalents when upgrading.
3. Fill .speccraft/rules/constitution.md, backend-architecture.md, frontend-architecture.md and design-guideline.md with agreed conventions or observed behavior. Apply engineering-principles.md and behaviour-guideline.md. Match .speccraft/design/tokens.json to the project. Show the local components.html catalog and prefer existing UI.
4. Write docs/INDEX.md with purpose, stack, how to run, module links and source paths. Use the implement skill's MODULE.md template for each module. Mark proposed behavior in a greenfield project and distinguish it from implemented behavior.
5. Verify .speccraft/config.yaml against the real build, start, port, health and page routes. Replace npm defaults for other stacks. Use the implement preview helper if runnable. Report what is ready and any missing inputs briefly.
