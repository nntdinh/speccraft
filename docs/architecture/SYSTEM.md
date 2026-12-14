# System Architecture

## Executive Summary
`@nntdinh/speccraft` follows a **CLI + Plugin** architecture: a layered TypeScript Commander CLI backed by Zod-validated domain services, paired with Python Code-Mode workflows for parallel AI-agent orchestration. Deterministic operations (scaffolding, validation, static scanning, DevOps auditing, plugin export) execute locally in Node.js at zero LLM token cost, while synthesis, review, drift detection, and indexing run as bounded, schema-constrained Python agent pipelines.

**Architecture Style**: CLI + Plugin (Layered TypeScript CLI with Zod Schema Validation & Python Agent-Orchestration Workflows)

## Component Topology

```mermaid
flowchart TD
    user["Developer / AI Agent"] --> cli["cli (src/cli/index.ts)"]
    user --> plugin["plugin (plugin/workflows/*.py)"]

    core --> catalog["Tagged HTML/CSS"] --> preview["Preview + byte index"]
    reader["Script or CLI lookup"] --> catalog
    core --> scripts["Git script"] --> git["Git and npm"]
    cli --> core["core (src/core/*.ts)"]
    core --> schemas["schemas (src/schemas/*.ts)"]

    plugin -->|"0-token scan"| cli
    plugin -->|"parallel LLM map/reduce"| agents["Schema-Constrained Sub-Agents"]

    core -->|"read/write YAML, JSON, MD"| workspace["Workspace (.speccraft/, docs/)"]
    plugin -->|"read diff & docs, write living docs"| workspace
```

## Entrypoints & Data Contracts

| Entrypoint / Store | Location | Responsibility & Contract |
| :--- | :--- | :--- |
| CLI Entrypoint | `src/cli/index.ts` | Thin Commander adapter exposing 13 subcommands (`init`, `new`, `quick`, `validate`, `status`, `archive`, `rule`, `context`, `preview`, `scan`, `devops`, `install-plugin`, `component`). |
| Core Services | `src/core/*.ts` | Domain logic for scaffolding (`scaffold.ts`), validation (`validator.ts`), 0-token scanning (`scanner.ts`), DevOps audit (`devops.ts`), and agent export (`export-targets.ts`). |
| Schema Contracts | `src/schemas/*.ts` | Zod schemas and `z.infer` types for `.speccraft/config.yaml` (`SpecCraftConfig`), change manifests (`ChangeManifest`), and design tokens (`DesignTokens`). |
| Plugin Workflows | `plugin/workflows/*.py` | Python Code-Mode pipelines (`onboard_repo.py`, `review_change.py`, `drift_check.py`, `index_docs.py`) using `args`, `WORKSPACES`, `phase()`, `agent()`, and `parallel()`. |
| Workspace Artifacts | `.speccraft/`, `docs/` | Project config, active change proposals, isolated `.speccraft/archive/` (guarded by banner & `.cursorignore`), and modular living docs (`docs/modules/*/MODULE.md`). |
| Component catalog | `.speccraft/component-ref/` | `all-components.html` is authoritative. `index.html` and `registry.json` are generated locally using [component contracts](../modules/schemas/MODULE.md) |
| Reusable templates | `templates/` | Module, ADR and screen templates stay separate from initialized living docs. See [migration behavior](../modules/core/MODULE.md) |
| Delivery | [Git workflow](../../.github/workflows/git-flow.yml) | PRs run checks with read permission. A manual run on the default branch can apply a release after successful verification with a write-enabled job serialized per branch |

## Core Workflows

1. **Brownfield Onboarding & Static Scan (`speccraft scan` -> `onboard_repo.py`)**: Runs deterministic 0-token repository scanning in `src/core/scanner.ts` to map tech stack, entrypoints, and modules, then feeds bounded file slices into `onboard_repo.py` to synthesize living docs and inferred rules.
2. **Change Proposal, Validation & Review (`speccraft new/quick` -> `validate` -> `review_change.py`)**: Scaffolds mode-driven artifacts (`quick`, `standard`, or `swarm` with sharded tasks) via `src/core/scaffold.ts`, validates config/manifests/tokens against Zod schemas in `src/core/validator.ts`, and runs a 4-angle parallel review (`GO | NEEDS CHANGES | NO-GO`).
3. **Context-Isolated Implementation, Preview & Drift Sync (`speccraft context` -> `preview` -> `drift_check.py` -> `archive`)**: Produces strict role-based context allowlists, verifies live Docker previews, runs filtered git-diff drift checks across `docs/`, syncs living docs, and archives completed changes.
4. **DevOps Readiness Audit & Plugin Distribution (`speccraft devops` / `install-plugin`)**: Audits production-readiness via `src/core/devops.ts` and exports skills, rules, and workflows across Antigravity, Codex, Claude Code, and Cursor via `src/core/export-targets.ts`.
5. **Component reference** — The [skill](../modules/plugin/MODULE.md) reconciles usage and local CSS with the guideline. The [CLI](../modules/cli/MODULE.md) maintains the table, preview and byte index. Both readers validate the requested range before returning it. The local preview serves only the generated HTML.
6. **Release safeguards** — The generated script defaults to simulation for write scenarios. A release uses npm version hooks, verifies the changed files and pushes the exact branch and tag together. No npm publish or deployment is triggered.

Use [the ADR template](../../templates/adr/0001-template.md) when recording a new decision.
