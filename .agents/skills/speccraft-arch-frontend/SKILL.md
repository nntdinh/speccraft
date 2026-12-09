---
name: speccraft-arch-frontend
description: Create or update the project's default Frontend System Architecture rules (.speccraft/rules/frontend-architecture.md), automatically read by Frontend workers and QA workers (never loaded by the Thin Swarm Coordinator).
---

# SpecCraft Frontend System Architecture Rules

Define or update the project's default **Frontend System Architecture** standards in `.speccraft/rules/frontend-architecture.md`.

## Procedure
1. **Ensure Rule File Exists**:
   - Run `speccraft rule frontend` (or check `.speccraft/rules/frontend-architecture.md`). If `.speccraft/config.yaml` is missing, run `speccraft init` first.
2. **Read Current Frontend Rules & Design System**:
   - Read `.speccraft/rules/frontend-architecture.md`, `docs/design/DESIGN.md`, and `docs/design/tokens.json` so frontend rules stay aligned with the design system.
3. **Apply User's Frontend Architecture Rules**:
   - Capture framework/routing, module folder structure (`src/modules/<module>/...`), state management, data fetching/caching, design token usage, component composition, form validation, and accessibility rules.
   - Update `.speccraft/rules/frontend-architecture.md` concisely (target <= 100 lines) or append via `speccraft rule frontend --add "<rule>"`.
4. **Confirm Swarm Wiring**:
   - Every Frontend Swarm worker (`ui-worker`), the UI/UX Reviewer in `review_change.py`, and `qa-worker` automatically load `.speccraft/rules/frontend-architecture.md` (the Thin Swarm Coordinator intentionally skips it).
