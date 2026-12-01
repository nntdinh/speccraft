# Project Constitution (General Rules) — {{PROJECT_NAME}}

> **Mandatory Read:** Every AI agent and Swarm worker (`coordinator`, `tech-worker`, `ui-worker`, `qa-worker`) MUST read and follow these rules.
> Keep this file concise (<= 100 lines). Edit via `/speccraft-constitution` or `speccraft rule general --add "..."`.

## 1. Core Engineering Principles
- Follow **Modular Monolith** boundaries: each domain module owns its data, API contracts, and user stories in `docs/modules/<module>/MODULE.md`.
- Keep changes minimal, readable, and strictly scoped to the active change `.speccraft/changes/<slug>/`.
- Never read `.speccraft/archive/` or unrelated `.speccraft/changes/<other>/` folders when implementing.

## 2. Quality, Security & Git Conventions
- Never commit secrets, `.env` credentials, or debug artifacts.
- Follow the Tiered Verification Matrix: write unit/contract tests first (TDD) for core logic and validators.
- Run build, typecheck, and enabled tests before marking any task `- [x]`.

## 3. Custom Project Rules
- (Add team-specific conventions below via `/speccraft-constitution` or `speccraft rule general --add "..."`)
