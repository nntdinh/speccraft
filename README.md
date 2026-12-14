# SpecCraft

Unified Spec-Driven Engineering framework for the AI era covering **Product Spec**, **Technical Architecture**, **UI/UX Design**, and **Centralized Living Docs** — packaged as a lightweight **TypeScript CLI** + **Antigravity Plugin** with `/swarm` and **Code Mode (`run_workflow`)** support.

## Core Principles
1. **Living Truth (`docs/`) vs. Active Changes (`.speccraft/changes/`)**: Keep `docs/` clean and human-readable; propose deltas in `.speccraft/changes/`, then sync back on completion.
2. **Human-First, No Wall of Text**: Visual-first templates (Mermaid diagrams, decision tables, <= 250-line budget) with **User Stories co-located right below UI Flows/Screens**.
3. **Right-Sized Ceremony**: Choose `quick`, `standard`, or `swarm` (`--shard-tasks` into `tasks/backend.md`, `tasks/frontend.md`, `tasks/qa.md` with disjoint file ownership).
4. **Tiered Verification (Pragmatic TDD)**: TDD Red→Green for core logic/contracts, visual+smoke for UI, opt-in Integration & Load tests by risk profile.
5. **Code Mode (`run_workflow`)**: Programmatic Python workflows for parallel 4-angle review, git-diff Living Docs drift detection, and context indexing.

## Quickstart

### Install from npm

```bash
npm install -g @nntdinh/speccraft

# Install or update the Antigravity plugin (~/.gemini/config/plugins/speccraft)
speccraft install-plugin

# Install or update for OpenAI Codex (~/.codex/skills + managed ~/.codex/AGENTS.md)
speccraft install-plugin --target codex

# Install for both Antigravity and Codex
speccraft install-plugin --target all

# Include WebKit default Backend & Frontend architecture rules for web projects
speccraft install-plugin --webkit
speccraft install-plugin --target codex --webkit
```

### Use in a project

```bash
# Initialize in a project (add --webkit for WebKit BE/FE rule presets)
speccraft init --ui design-as-code
speccraft init --ui design-as-code --webkit

# Start a change proposal (quick | standard | swarm)
speccraft new add-user-profile --mode standard
speccraft new rebuild-checkout --mode swarm --shard-tasks

# Validate schemas, tokens, doc budgets, and cross-pillar references
speccraft validate
speccraft status

# Archive once tasks are complete & docs are synced
speccraft archive add-user-profile

# Audit production readiness & list DevOps tasks (CI/CD, self-host monitoring, SSL, backups, runbook)
speccraft devops --target selfhost
```

## Project rules

Both `init` and `install-plugin` include `constitution.md`, `engineering-principles.md` and `behaviour-guidline.md`. The spelling of the last filename is intentional. Single agents and workers read the two common files when present. The swarm coordinator reads only the constitution among project rules.

| Command | Default architecture | With `--webkit` |
|---|---|---|
| `speccraft init` | Generic backend and frontend templates | .NET backend and Angular frontend |
| `speccraft install-plugin` for Codex or Antigravity | No bundled architecture presets | Add both .NET and Angular presets |

Re-running `init` preserves customized rules unless you pass `--force`. See [CLI rule scopes](docs/modules/cli/MODULE.md).

## Antigravity & Codex Plugins
- **Antigravity**: Run `speccraft install-plugin` (or `npm run install:plugin` from source) to copy `plugin/` into `~/.gemini/config/plugins/speccraft/` and activate:
  - Always-on guardrails (`plugin/rules/AGENTS.md`)
  - Lifecycle Skills (`speccraft`, `speccraft-onboard`, `speccraft-quick`, `speccraft-explore`, `speccraft-propose`, `speccraft-ui-sync`, `speccraft-review`, `speccraft-implement`, `speccraft-sync`, `speccraft-devops`, plus rule skills)
  - Code Mode Python Workflows (`plugin/workflows/review_change.py`, `drift_check.py`, `index_docs.py`, `onboard_repo.py`)
- **OpenAI Codex**: Run `speccraft install-plugin --target codex` (respects `CODEX_HOME`, defaults to `~/.codex`) to install all SpecCraft skills into `~/.codex/skills/` and upsert a managed SpecCraft block inside `~/.codex/AGENTS.md` without overwriting your existing rules. For project-level setup, run `speccraft init --target codex`. When `run_workflow` or `/swarm` are unavailable, SpecCraft skills automatically fall back to in-agent / subagent execution.

## Development

```bash
npm install
npm run build
npm test
npm run check:workflows
```
