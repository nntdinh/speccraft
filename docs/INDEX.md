# @nntdinh/speccraft — Living Documentation Index

## Executive Summary
- `@nntdinh/speccraft` is a TypeScript CLI and AI-agent plugin framework for spec-driven software engineering.
- It unifies Product Specs, Technical Architecture, Design-as-Code tokens, and Modular Living Docs end-to-end.
- A 13-command Commander CLI delegates to Zod-validated core engines for scaffolding, validation, 0-token static scanning, DevOps auditing, and multi-target plugin export.
- Python Code-Mode workflows orchestrate parallel sub-agents for brownfield onboarding, 4-angle spec review, code-to-docs drift detection, and documentation indexing.
- Strict context isolation boundaries keep agents scoped to living truth and a single active change.

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| Language & Runtime | TypeScript, Node.js | Core CLI and domain services (ESM) |
| CLI Interface | Commander CLI, `picocolors` | 13 `speccraft` subcommands and terminal/JSON output |
| Schema & Validation | Zod | YAML/JSON validation for config, changes, and design tokens |
| Testing | Vitest | Automated unit and integration test suite |
| Agent Orchestration | Python (Code-Mode Workflows) | Parallel LLM workflows for onboarding, review, drift, and indexing |

## Core Workflows

| Workflow | Command / Pipeline | Purpose |
| :--- | :--- | :--- |
| Brownfield Onboarding & Scan | `speccraft scan` -> `onboard_repo.py` | 0-token static repo scan feeding parallel synthesis of living docs and inferred rules. |
| Change Proposal & Review | `speccraft new/quick` -> `validate` -> `review_change.py` | Scaffolds mode-driven proposals, validates Zod schemas, and runs 4-angle parallel review. |
| Context-Isolated Delivery & Sync | `speccraft context` -> `preview` -> `drift_check.py` -> `archive` | Enforces role allowlists, verifies Docker preview, detects doc drift, syncs docs, and archives. |
| DevOps Audit & Plugin Export | `speccraft devops` / `install-plugin` | Audits production readiness and exports skills, rules, and workflows across agent platforms. |
| Component reference | `component sync` → `build` → `check` | Preview 24 starter samples and retrieve one tagged HTML/CSS block with `component get <tag>`. |
| Git delivery | `devops --init-git-scripts` | Generate a script to check Git state, commit selected files or prepare a versioned release. |

## Navigation
- [Capabilities](product/CAPABILITIES.md) · [Design and component preview](design/DESIGN.md) · [Cross-module contracts](architecture/contracts/API.md)
- **System Architecture**: [docs/architecture/SYSTEM.md](architecture/SYSTEM.md)
- **Modules Directory**: [docs/modules/README.md](modules/README.md)
- **Module Specs**:
  - [cli](modules/cli/MODULE.md) — Commander CLI entrypoint & subcommands
  - [core](modules/core/MODULE.md) — Scaffolding, validation, scanning, DevOps & export engines
  - [schemas](modules/schemas/MODULE.md) — Zod schemas & TypeScript contracts
  - [plugin](modules/plugin/MODULE.md) — Python Code-Mode orchestration workflows
