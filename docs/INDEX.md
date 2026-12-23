# SpecCraft

Developers approve a plan, quick edit or diagnosed fix.
The agent implements by module, tests, writes docs and keeps a preview running.
One command installs four workflow skills and Caveman for Codex or Antigravity.
Caveman keeps chat and docs concise by default.
Standalone helpers preserve project files and require no project dependencies.
Live acceptance precedes task commits and archival.

```mermaid
flowchart LR
    Install --> Onboard --> Route
    Route --> Plan & Quick & Fixbug
    Plan & Quick & Fixbug --> Approval --> Implement --> Test --> Build --> Preview
    Preview -->|Feedback| Implement
    Preview -->|Accepted| Commit --> Archive
```

| Module | Responsibility | Source |
| --- | --- | --- |
| [CLI](modules/cli/MODULE.md) | Installation | src/cli |
| [Core](modules/core/MODULE.md) | Target folders and managed rules | src/core |
| [Plugin](modules/plugin/MODULE.md) | Skills, checklist, module docs and preview | plugin/skills |
| [Schemas](modules/schemas/MODULE.md) | Design tokens and UI references | src/schemas, templates/onboard |

[Build and test](../README.md) · [Module directory](modules/README.md)
