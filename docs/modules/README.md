# Modules Directory

SpecCraft is organized into four cohesive modules spanning the TypeScript CLI/core engine and the Python AI-agent plugin layer.

| Module | Purpose | Key Contracts |
| :--- | :--- | :--- |
| [cli](docs/modules/cli/MODULE.md) | Commander-based CLI entrypoint (`src/cli/index.ts`) defining all 12 `speccraft` subcommands, flag parsing, console/JSON formatting, and delegation to `core` services. | `speccraft init`, `new`, `quick`, `validate [--json]`, `status [--json]`, `archive`, `rule`, `context`, `preview`, `scan`, `devops`, `install-plugin` |
| [core](docs/modules/core/MODULE.md) | Core domain engine implementing workspace/change scaffolding, cross-pillar validation, 0-token static repository scanning, DevOps readiness auditing, and multi-agent target export. | `loadConfig()`, `initProject()`, `createChange()`, `validateWorkspace()`, `scanRepository()`, `DEVOPS_CATALOG`, `DevopsAuditResult` |
| [schemas](docs/modules/schemas/MODULE.md) | Zod validation schemas and inferred TypeScript types governing project config, change proposal manifests/swarm metadata, and Design-as-Code tokens. | `SpecCraftConfigSchema` (`SpecCraftConfig`), `ChangeManifestSchema` (`ChangeManifest`), `DesignTokensSchema` (`DesignTokens`) |
| [plugin](docs/modules/plugin/MODULE.md) | Python Code-Mode orchestration workflows combining deterministic repo filtering with parallel schema-constrained sub-agent execution. | `onboard_repo.py`, `review_change.py`, `drift_check.py`, `index_docs.py` (using Code-Mode globals `args`, `WORKSPACES`, `phase`, `agent`, `parallel`) |
