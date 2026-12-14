# Modules Directory

SpecCraft is organized into four cohesive modules spanning the TypeScript CLI/core engine and the Python AI-agent plugin layer.

| Module | Purpose | Key Contracts |
| :--- | :--- | :--- |
| [cli](cli/MODULE.md) | Commander-based CLI entrypoint (`src/cli/index.ts`) defining all 13 `speccraft` subcommands, flag parsing, console/JSON formatting, and delegation to `core` services. | `speccraft init`, `new`, `quick`, `validate [--json]`, `status [--json]`, `archive`, `rule`, `context`, `preview`, `scan`, `devops`, `install-plugin`, `component` |
| [core](core/MODULE.md) | Core domain engine implementing workspace/change scaffolding, cross-pillar validation, 0-token static repository scanning, DevOps readiness auditing, and multi-agent target export. | `loadConfig()`, `initProject()`, `createChange()`, `validateWorkspace()`, `scanRepository()`, `DEVOPS_CATALOG`, `DevopsAuditResult`, `component()`, `initGitScripts()` |
| [schemas](schemas/MODULE.md) | Zod validation schemas and inferred TypeScript types governing project config, change proposal manifests/swarm metadata, and Design-as-Code tokens. | `SpecCraftConfigSchema` (`SpecCraftConfig`), `ChangeManifestSchema` (`ChangeManifest`), `DesignTokensSchema`, `ComponentMetadataSchema`, `ComponentRegistrySchema` |
| [plugin](plugin/MODULE.md) | Component reference and DevOps skills plus Python Code-Mode orchestration workflows combining deterministic repo filtering with parallel schema-constrained sub-agent execution. | `onboard_repo.py`, `review_change.py`, `drift_check.py`, `index_docs.py` (using Code-Mode globals `args`, `WORKSPACES`, `phase`, `agent`, `parallel`) |

Create new module documentation from [the module template](../../templates/module/MODULE.md).

For project rules, see [CLI selection](cli/MODULE.md), [initialization and overrides](core/MODULE.md) and [worker access](plugin/MODULE.md).
