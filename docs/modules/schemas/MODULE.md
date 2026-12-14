# Module: `schemas`

## Executive Summary
The `schemas` module defines Zod runtime validation schemas and inferred TypeScript types for SpecCraft's core data contracts. Configuration, manifests and design tokens have typed defaults. Component metadata and the generated index have separate validation boundaries.

## Schema Validation & Composition Flow
```mermaid
flowchart LR
  RawCfg["Raw Config Input"] --> SpecCraftConfigSchema
  SpecCraftConfigSchema --> PreviewConfigSchema
  SpecCraftConfigSchema --> ContextBoundarySchema
  SpecCraftConfigSchema --> SpecCraftConfig["SpecCraftConfig (inferred type)"]

  RawChg["Raw Manifest Input"] --> ChangeManifestSchema
  ChangeManifestSchema --> PillarsAffectedSchema
  ChangeManifestSchema --> VerificationTierSchema
  ChangeManifestSchema --> SwarmStateSchema
  ChangeManifestSchema --> ChangeManifest["ChangeManifest (inferred type)"]

  BlockMetadata --> ComponentMetadataSchema
  RegistryJSON --> ComponentRegistrySchema
  RawTok["Raw Token Input"] --> DesignTokensSchema
  DesignTokensSchema --> DesignTokens["DesignTokens (inferred type)"]
```

## Contracts & Interfaces

### Exported Schemas
| Schema | File | Purpose & Key Constraints / Defaults |
| :--- | :--- | :--- |
| `SpecCraftConfigSchema` | `src/schemas/config.ts` | Root config; requires `projectName` (`min(1)`), defaults `version` (`"0.1.0"`), roots (`"docs"`, `".speccraft/changes"`, `".speccraft/archive"`, `".speccraft/rules"`), `architectureStyle` (`"modular-monolith"`), `uiIntegration` (`"design-as-code"`), `targets` (`["antigravity"]`, `min(1)`), `pillars`, `preview`, `contextBoundary`, and `conventions` (`maxDocLinesPerFile: 250`, `defaultMode: "standard"`). |
| `TargetAgentSchema` | `src/schemas/config.ts` | Enum of `"antigravity"`, `"claude"`, `"cursor"`, `"codex"`. |
| `UiIntegrationSchema` | `src/schemas/config.ts` | Enum of `"design-as-code"`, `"stitch"`, `"figma"`. |
| `ArchitectureStyleSchema` | `src/schemas/config.ts` | Enum of `"modular-monolith"`, `"layered"`, `"microservices"`. |
| `PreviewUrlSchema` | `src/schemas/config.ts` | Object with non-empty `label` and `url` strings (`min(1)`). |
| `PreviewConfigSchema` | `src/schemas/config.ts` | Docker preview config; defaults `enabled: true`, `composeFile: "docker-compose.yml"`, `buildCommand: "docker compose up -d --build"`, `downCommand: "docker compose down"`, `healthcheckUrl: "http://localhost:3000"`, `urls: [{ label: "App Preview", url: "http://localhost:3000" }]`. |
| `ContextBoundarySchema` | `src/schemas/config.ts` | Context isolation config; defaults `denyGlobs: [".speccraft/archive/**"]`, `requireActiveSlugForChanges: true`. |
| `ChangeManifestSchema` | `src/schemas/change.ts` | Change metadata; requires kebab-case `id` (`/^[a-z0-9][a-z0-9-]*$/`), `title` (`min(1)`), `createdAt`, `updatedAt`; defaults `status: "draft"`, `mode: "standard"`, `shardedTasks: false`, `modulesAffected: []`, `owners: []`, nested defaults, and optional `swarm`. |
| `ChangeStatusSchema` | `src/schemas/change.ts` | Enum of `"draft"`, `"in-review"`, `"approved"`, `"implementing"`, `"synced"`. |
| `ChangeModeSchema` | `src/schemas/change.ts` | Enum of `"quick"`, `"standard"`, `"swarm"`. |
| `VerificationTierSchema` | `src/schemas/change.ts` | Verification flags defaulting to `unitTdd: true`, `uiSmoke: true`, `integration: false`, `load: false`, `dockerPreview: true`. |
| `PillarsAffectedSchema` | `src/schemas/change.ts` | String arrays defaulting to `[]` for `product`, `architecture`, `design`, and `modules`. |
| `SwarmStatusSchema` | `src/schemas/change.ts` | Enum of `"planned"`, `"running"`, `"paused"`, `"completed"`. |
| `SwarmStateSchema` | `src/schemas/change.ts` | Swarm tracking; defaults `dashboardPath: "swarm-dashboard.md"`, `status: "planned"`, optional `sessionId`. |
| `DesignTokensSchema` | `src/schemas/tokens.ts` | Design tokens; defaults `version: "1.0.0"`, requires `colors` and `typography.fontSans`, optional `typography.fontMono`, `typography.scale`, `spacing`, `radii` as string/number record maps. |
| `ComponentMetadataSchema` | `src/schemas/component.ts` | Nonempty name without pipes, angle brackets or newlines. Status is `used` or `planned`. A nonempty source is required for `used` |
| `ComponentRegistrySchema` | `src/schemas/component.ts` | Version 1, source fingerprint and one or more unique, ordered, non-overlapping tag ranges |

### Exported Types
| Type | Source Schema | File |
| :--- | :--- | :--- |
| `SpecCraftConfig`, `TargetAgent`, `UiIntegration`, `ArchitectureStyle`, `PreviewConfig` | Corresponding `*Schema` via `z.infer` | `src/schemas/config.ts` |
| `ChangeManifest`, `ChangeStatus`, `ChangeMode`, `SwarmStatus` | Corresponding `*Schema` via `z.infer` | `src/schemas/change.ts` |
| `DesignTokens` | `DesignTokensSchema` via `z.infer` | `src/schemas/tokens.ts` |
| `ComponentMetadata`, `ComponentRegistry` | Inferred from the component schemas | `src/schemas/component.ts` |

## User story and acceptance criteria

A developer can retrieve an exact [component example](../../design/DESIGN.md) even after multibyte text. The index contains file attributes and byte positions. All HTML/CSS stays in the source and rendered page.

In `.speccraft/component-ref/all-components.html`, wrap each block in one matching pair of markers. Put the metadata comment first, then the scoped CSS and HTML. Nesting and duplicated tags fail validation.

```html
<!-- component:button-primary -->
<!-- {"name":"Nút chính","status":"planned"} -->
<style>.ref-primary { font: inherit }</style>
<button type="button" class="ref-primary">Lưu</button>
<!-- /component:button-primary -->
```

| Field | Contract |
| --- | --- |
| `source` | String values for `size`, `mtimeNs`, `ctimeNs`, `dev`, `ino`. Rebuild after changing the file or moving machines |
| `components[]` | Kebab-case `tag`, nonnegative UTF-8 byte `offset`, positive byte `length`, lowercase SHA-256 hex digest `sha256` covering the marked block |

Duplicate tags, overlapping ranges and out-of-bounds reads fail. The [reader](../core/MODULE.md) also verifies the source fingerprint and selected block before returning content.

## Key Files & Responsibilities
- `src/schemas/config.ts`: Defines `SpecCraftConfigSchema` and nested schemas/enums for target agents, UI integrations, architecture styles, Docker preview settings, context boundaries, and documentation/mode conventions.
- `src/schemas/change.ts`: Defines `ChangeManifestSchema` alongside change lifecycle status, execution mode, verification tier, affected pillar, and swarm state schemas.
- `src/schemas/tokens.ts`: Defines `DesignTokensSchema` and a local `TokenGroupSchema` (`z.record(z.string(), z.union([z.string(), z.number()]))`) for color, typography, spacing, and radii tokens.
