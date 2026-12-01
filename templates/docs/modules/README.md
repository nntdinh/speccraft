# Modular Monolith — Module Registry ({{PROJECT_NAME}})

> **Single Source of Truth per Module:** Instead of scattering User Stories and API Contracts across separate global files, each domain module groups its **Boundaries + User Stories + API Contracts + UI Screens** in `docs/modules/<module>/MODULE.md`.

## Active Modules

| Module | Bounded Context / Responsibility | Living Doc | Source Paths | Status |
| --- | --- | --- | --- | --- |
| `_template` | Copy this folder when adding a new domain module | [MODULE.md](./_template/MODULE.md) | `src/modules/<name>/**` | Template |

## Cross-Module Rules
- Modules communicate only via their **Public Contracts / Events** documented in their `MODULE.md`.
- Never reach into another module's private DB tables or internal implementation files.
