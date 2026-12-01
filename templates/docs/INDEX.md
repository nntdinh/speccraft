# {{PROJECT_NAME}} — Living Documentation Index

> Single Source of Truth for **Modules (Modular Monolith)**, **Product**, **Architecture**, and **UI/UX Design**.
> Rule: Keep every doc concise, visual (Mermaid/tables), and synced after every completed change.
> **AI Context Rule:** Read `docs/` for living truth; NEVER scan `.speccraft/archive/` or unrelated `.speccraft/changes/`.

## 1. Domain Modules (`docs/modules/`) — Modular Monolith Hub
- [Module Registry](./modules/README.md) — **Start here**: Each module co-locates its **User Stories + API Contracts + UI Screens** in `docs/modules/<module>/MODULE.md`.

## 2. Product (`docs/product/`)
- [VISION.md](./product/VISION.md) — Problem statement, target users, core goals
- [CAPABILITIES.md](./product/CAPABILITIES.md) — High-level capability index mapped to modules

## 3. Technical Architecture (`docs/architecture/`)
- [SYSTEM.md](./architecture/SYSTEM.md) — Cross-cutting system topology, stack, boundaries, data flow
- [API Gateway / Cross-Module Contracts](./architecture/contracts/API.md) — Thin index linking to each module's `MODULE.md` + shared gateway contracts
- [ADRs](./architecture/adr/) — Architecture Decision Records

## 4. UI/UX Design (`docs/design/`)
- [DESIGN.md](./design/DESIGN.md) — Design system guidelines (compatible with StitchMCP / Figma)
- [tokens.json](./design/tokens.json) — Machine-readable design tokens
- [CORE_FLOWS.md](./design/flows/CORE_FLOWS.md) — Cross-module user journeys (Mermaid)
- [Screens](./design/screens/) — Screen specs with states & token mapping

## 5. Operations & Production (`docs/ops/`)
- [RUNBOOK.md](./ops/RUNBOOK.md) — Production deploy, rollback, monitoring, backup/restore, and incident playbooks (generated via `/speccraft devops`)

## 6. Project Rules (`.speccraft/rules/`)
- `constitution.md` — General rules (all agents & Swarm workers)
- `backend-architecture.md` — Backend System Architecture rules
- `frontend-architecture.md` — Frontend System Architecture rules
