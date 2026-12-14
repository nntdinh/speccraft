# Module: `core`

## Executive Summary
The `core` module is SpecCraft's domain engine responsible for workspace initialization, change proposal scaffolding, and artifact validation. It also provides deterministic, 0-token static repository scanning for onboarding, a DevOps readiness catalog and stack detector, and multi-target agent integration exports. Zod validates configuration, manifests, tokens and component data.

## Primary Workflow

```mermaid
flowchart TD
    Init["initProject(opts)"] --> Cfg["Write .speccraft/config.yaml + archive/README.md"]
    Cfg --> Templates["Render docs & rules templates"]
    Templates --> Export["exportTargetIntegrations(targets)"]

    Create["createChange(opts)"] --> LoadCfg["loadConfig(cwd)"]
    LoadCfg --> Manifest["Write change.yaml (ChangeManifestSchema)"]
    Manifest --> Docs["Write quick or full proposal/spec/design docs + tasks"]

    Validate["validateWorkspace(cwd, targetSlug?)"] --> LoadCfg
    Validate --> Tokens["Check design tokens.json (DesignTokensSchema)"]
    Validate --> ChangeCheck["Check change.yaml, required docs, tasks, TODOs, line budget & living doc refs"]

    Scan["scanRepository(options)"] --> RepoMap["Extract git info, tech stack, schemas, routes & module candidates"]
```

## Contracts & Interfaces

| Symbol | Kind | File | Purpose |
| :--- | :--- | :--- | :--- |
| `initProject(opts)` | Function | `src/core/scaffold.ts` | Creates `.speccraft/` dirs, `config.yaml`, `archive/README.md` guard, docs/rules templates, and target exports (`InitOptions` -> `InitResult`). |
| `loadConfig(cwd)` | Function | `src/core/scaffold.ts` | Loads and parses `.speccraft/config.yaml` using `SpecCraftConfigSchema`. |
| `createChange(opts)` | Function | `src/core/scaffold.ts` | Validates kebab-case `slug`, builds `change.yaml` (`ChangeManifestSchema`), renders mode-specific docs, and scaffolds `tasks/` shards + `swarm-dashboard.md` when sharded (`NewChangeOptions` -> `NewChangeResult`). |
| `validateWorkspace(cwd, targetSlug?)` | Function | `src/core/validator.ts` | Validates config, `tokens.json` (`DesignTokensSchema`), change manifests, required docs by mode, `tasks.md`/`tasks/*.md`, line budgets, `{{TODO` markers, living-doc refs, and swarm dashboard (`ValidationResult`). |
| `scanRepository(options)` | Function | `src/core/scanner.ts` | 0-token static scanner extracting git metadata, incremental diffs from `.speccraft/repo-map.json`, stack, manifests, entrypoints, schemas, HTTP/CLI routes, and scored module candidates (`ScanOptions` -> `ScanResult`). |
| `DEVOPS_CATALOG` / `DEVOPS_CATEGORY_LABELS` | Constants | `src/core/devops.ts` | Defines 5 DevOps readiness categories (`build-cicd`, `networking-security`, `observability`, `database-safety`, `ops-docs`) and 13 target-aware catalog items (`DevopsAuditResult`, `DevopsCatalogItem`). |
| `exportTargetIntegrations(...)` | Function | `src/core/export-targets.ts` | Exports plugin skills, workflows, and rules to `.agents/` (`antigravity`/`codex`), `.claude/commands/` (`claude`), and `.cursor/rules/speccraft.mdc` + `.cursorignore` (`cursor`). |
| `component(cwd, action, tag?)` | Function | `src/core/component.ts` | Sync the used table, build or verify the catalog, list tags and read a single range |
| `initGitScripts(cwd)` | Function | `src/core/devops.ts` | Copy the Git script from `templates/devops/` once and return `{relPath,created}` |

## User stories and acceptance criteria

- A project owner can separate reusable templates from living documents. On the first upgrade, `--migrate-templates` moves matching originals only if their destinations are free. The comparison tolerates CRLF and rendered ADR dates. Edited or conflicting originals remain in place, with details in `templateNotes`.

| Legacy file under the docs root | New path from the workspace root |
| --- | --- |
| `modules/_template/MODULE.md` | [templates/module/MODULE.md](../../../templates/module/MODULE.md) |
| `architecture/adr/0001-template.md` | [templates/adr/0001-template.md](../../../templates/adr/0001-template.md) |
| `design/screens/SCREEN_TEMPLATE.md` | [templates/screen/SCREEN_TEMPLATE.md](../../../templates/screen/SCREEN_TEMPLATE.md) |

- A maintainer can initialize an app repeatedly. Existing catalog sources and lookup scripts are preserved. The optional Git script also skips an existing file.
- The [reference screen](../../design/DESIGN.md) and both readers use the same tagged HTML/CSS. Build validates all pairs before writing the page and index. Check compares those outputs and the managed guideline table without writing. Lookup validates the file fingerprint, tag pair and block hash, then returns only the selected example.

## Key Files & Responsibilities

- **`src/core/scaffold.ts`**: Implements `loadConfig`, `initProject`, and `createChange`. Enforces context-isolation guardrails in `.speccraft/archive/README.md`, renders `{{KEY}}` template variables, and generates sharded `tasks/` files (`backend.md`, `frontend.md`, `qa.md`) with `owns:` and `rules:` headers.
- **`src/core/validator.ts`**: Implements `validateWorkspace` and `collectTaskFiles`. Enforces schema validity (`SpecCraftConfigSchema`, `DesignTokensSchema`, `ChangeManifestSchema`), mode-specific doc requirements (`quick` vs full), `maxDocLinesPerFile` budgets, strict `{{TODO` errors once status leaves `draft`, and cross-pillar living-doc existence (allowing `new:` prefixes).
- **`src/core/scanner.ts`**: Implements deterministic `scanRepository` with ignore lists (`IGNORED_DIRS`, `IGNORED_FILES`), git branch/SHA and incremental diff detection, `detectTechStack` (Node.js, Python, Go, Rust, Docker), `extractRoutesFromFile` (Next.js, Express/Fastify/Hono/Koa, NestJS/FastAPI, Commander CLI), and `scoreRepresentativeFile`.
- **`src/core/devops.ts`**: Defines DevOps audit types (`DevopsTarget`, `DevopsCategory`, `DevopsItemStatus`, `DevopsAuditResult`), `DEVOPS_CATEGORY_LABELS`, `DEVOPS_CATALOG` (covering containerization, CI/CD, rollback, reverse proxy, secrets, security, logs, resources, uptime, APM, DB backup/migration, and runbook), and `detectStackAndDatabases` for `package.json` dependency inspection.
- **`src/core/export-targets.ts`**: Implements `exportTargetIntegrations` to distribute skills, workflows, and `AGENTS.md` engineering rules from the plugin directory into Antigravity/Codex, Claude Code (stripping frontmatter and appending `$ARGUMENTS`), and Cursor (`.mdc` with `alwaysApply: true` plus `.cursorignore` archive isolation).

## Project rule initialization

`initProject` maps the `engineering` and `behaviour` scopes to `engineering-principles.md` and `behaviour-guidline.md` alongside the constitution. The WebKit preset changes only the backend and frontend defaults. Explicit `ruleOverrides` and `skipRuleScopes` remain effective. A repeat initialization preserves edited rules unless forced. Worker context includes the common files when available, so older projects can omit them.
