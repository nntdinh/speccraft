# SpecCraft

Developers describe a problem and approve two short planning documents.
The agent implements by module, tests, writes docs and keeps a preview running.
One command installs three workflow skills and Caveman for Codex or Antigravity.
Caveman keeps chat and docs concise by default.
Standalone helpers preserve project files and require no project dependencies.
The user tests the feature before sign-off.

```mermaid
flowchart LR
    Install --> Onboard --> Plan --> Approval --> Implement --> Preview
    Preview -->|Feedback| Implement
    Preview -->|Accepted| Done
```

| Module | Responsibility | Source |
| --- | --- | --- |
| [CLI](modules/cli/MODULE.md) | Installation | src/cli |
| [Core](modules/core/MODULE.md) | Target folders and managed rules | src/core |
| [Plugin](modules/plugin/MODULE.md) | Skills, checklist, module docs and preview | plugin/skills |
| [Schemas](modules/schemas/MODULE.md) | Design tokens and UI references | src/schemas, templates/onboard |

[Build and test](../README.md) · [Module directory](modules/README.md)
