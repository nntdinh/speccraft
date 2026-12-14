# Module: `plugin`

## Executive Summary
The `plugin` module implements SpecCraft's Code-Mode Python orchestration workflows for automated documentation and spec quality gates. It runs deterministic Python preprocessing (file discovery, character-budgeted reads, and `git diff` filtering) before fanning out schema-constrained `agent()` calls via `await parallel(...)`. Its four workflows cover token-efficient brownfield onboarding, 4-angle change review, code-to-docs drift detection, and compact living-docs indexing. Heavy reasoning steps use `"inherit"`, while parallel map workers default to `"flash"` or `"flash_lite"`.

## User stories and acceptance criteria

| User goal | Skill and handoff | Observable result |
| --- | --- | --- |
| Maintain an app-specific [reference screen](../../design/DESIGN.md) | [speccraft-component-ref](../../../plugin/skills/speccraft-component-ref/SKILL.md) reads the design guideline, tokens, design docs and actual UI usage | The catalog keeps custom entries. Only entries with usage evidence appear in the two-column guideline table |
| Reuse a component | Look up the exact tag and invoke [the single-tag reader](../cli/MODULE.md) | The agent receives only the requested HTML/CSS. A stale index prompts a rebuild |
| Prepare Git delivery | [speccraft-devops](../../../plugin/skills/speccraft-devops/SKILL.md) uses `speccraft devops --init-git-scripts` | Existing scripts are preserved. Separate check, commit-push and release scenarios are available |
| Document a new module | [speccraft-sync](../../../plugin/skills/speccraft-sync/SKILL.md) starts from `templates/module/MODULE.md` | The completed file lives in the module directory and is listed in [the registry](../README.md) |

Component maintenance uses `speccraft component sync`, then `build` and `check`. Review conflicts before replacing custom examples. The CLI initializes the source and reader, and the skill guides app-specific edits.

## Primary Workflow: Map-Reduce & Parallel Verification

```mermaid
flowchart TD
    A["Pre-check: Deterministic Python Scan & Budgeted Read"] --> B{"Workflow Script"}
    B -->|onboard_repo.py| C["Tier 2: Architecture Recon (model=inherit)"]
    C --> D["Tier 3a: parallel() Per-Module Deep-Dive (model=flash)"]
    D --> E["Tier 3b: Synthesize Docs & Rules (model=inherit)"]
    E --> F{"writeDocs?"}
    F -->|true| G["Write docs/INDEX.md, SYSTEM.md, modules/"]
    F -->|false| H["Print JSON output with drafts"]
    B -->|review_change.py| I["parallel() 4-Angle Review: Spec, Tech, UI/UX, Tasks"]
    I --> J["Print GO / NEEDS CHANGES / NO-GO Report"]
    B -->|drift_check.py| K["Filtered git diff -> parallel() 4-Pillar Drift Check"]
    K --> L["Print Living Docs Drift Report"]
    B -->|index_docs.py| M["Discover docs/ -> parallel() Summarize (flash_lite)"]
    M --> N["Print Compact Living Docs Map"]
```

## Contracts & Interfaces

| Workflow Script | Input `args` (Defaults) | Structured LLM Schema (`agent`) | Output |
|---|---|---|---|
| `onboard_repo.py` | `mode` (`"full"`), `focus` (`""`), `model` (`"flash"`), `maxFilesPerModule` (`5`), `maxCharsPerFile` (`10000`), `maxModules` (`12`), `writeDocs` (`False`) | `recon_schema`, `module_schema`, `synth_schema` | JSON stdout (`writtenFiles` or `drafts`, `extractedRules`); optionally writes `docs/` |
| `review_change.py` | `slug` (required), `model` (`"flash"`) | `review_schema` (`angle`, `verdict`: `pass\|needs_changes\|blocked`, `blockers`, `warnings`, `summary`) | Markdown report (`GO`, `NEEDS CHANGES`, or `NO-GO (BLOCKED)`) |
| `drift_check.py` | `slug` (required), `baseRef` (`"HEAD"`), `model` (`"flash"`) | `drift_schema` (`pillar`, `hasDrift`, `updates[{docPath, reason, suggestedPatch}]`) | Markdown drift report across `modules`, `product`, `architecture`, `design` |
| `index_docs.py` | `docsRoot` (`"docs"`), `model` (`"flash_lite"`) | `summary_schema` (`path`, `purpose`, `keyFacts`) | Markdown `# SpecCraft Compact Living Docs Map` |

### Runtime & Budget Contracts
- **Code-Mode Runtime Primitives**: Scripts invoke injected globals `args`, `WORKSPACES`, `phase()`, `log()`, `agent()`, and `parallel()`.
- **Character Budgets**: Deterministic truncation caps prompts (`24000` for `.speccraft/repo-map.md`; `maxCharsPerFile` in onboarding; `12000`/`6000`/`4000` in review; `18000` for `git diff`; `8000` per drift pillar bundle or indexed doc).
- **Precondition Errors**: `review_change.py` raises `FileNotFoundError` when `.speccraft/changes/<slug>` is absent; `index_docs.py` raises `FileNotFoundError` when `docsRoot` is absent.

## Key Files & Responsibilities

| File | Responsibility |
|---|---|
| `plugin/workflows/onboard_repo.py` | Executes the 3-tier brownfield onboarding funnel: loads `.speccraft/repo-map.md` (with a 120-file Python `rglob` fallback), runs Architecture Recon, analyzes modules in parallel (skipped when `mode == "quick"`), and synthesizes `docs/INDEX.md`, `docs/architecture/SYSTEM.md`, `docs/modules/README.md`, per-module `MODULE.md`, and extracted rule lists. |
| `plugin/workflows/review_change.py` | Loads `.speccraft/changes/<slug>/` artifacts, `docs/`, and `.speccraft/rules/`, then runs 4 parallel reviewers (Product Spec, Tech Architecture, UI/UX Consistency, Execution & Tasks) and prints an aggregated Go/No-Go report. |
| `plugin/workflows/drift_check.py` | Runs `git diff --stat` and a filtered `git diff` (excluding `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, and `dist/*`) against `baseRef`, checks `docs/{modules,product,architecture,design}/` in parallel, and prints suggested doc patches prior to `speccraft archive`. |
| `plugin/workflows/index_docs.py` | Recursively collects `.md`, `.json`, and `.yaml` files under `docsRoot` and summarizes each in parallel using `flash_lite` into a compact living-docs map. |

## Rule bundles and access

Codex and Antigravity installations include AGENTS instructions, the constitution, `engineering-principles.md` and `behaviour-guidline.md`. With `--webkit` the bundle adds the .NET and Angular architecture files. Single agents and workers read the available common rules. Backend and frontend workers keep their own architecture scopes, frontend also reads design guidance, and QA reads both architectures and design guidance. The coordinator loads only the constitution from the rules directory.
