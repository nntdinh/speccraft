# SpecCraft Engineering Rules

When asked to onboard a repo use speccraft-onboard. In projects with .speccraft/config.yaml, route defects to speccraft-fixbug first. Use speccraft-plan to assess other requests, including quick edits. Send approved work to speccraft-implement.
Read docs/INDEX.md, the affected module docs, engineering-principles.md, behaviour-guideline.md, constitution.md and the relevant architecture or UI rules in .speccraft/rules/.
Read only the active change. Never inspect the archive or unrelated changes.
Apply speccraft-caveman by default to all SpecCraft replies and documentation, including onboarding, plans, checklists and module edits. Keep required details and respect the user's requested format.
Ask before adding dependencies. Resolve ambiguity before coding. Respect the selected workflow approval. Suggest a separate branch for large tasks or difficult bugs. Create it only with consent. Test, build and verify live. Wait for live sign-off before committing each task and archiving the change.
