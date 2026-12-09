---
name: speccraft-arch-backend
description: Create or update the project's default Backend System Architecture rules (.speccraft/rules/backend-architecture.md), automatically read by Backend workers and QA workers (never loaded by the Thin Swarm Coordinator).
---

# SpecCraft Backend System Architecture Rules

Define or update the project's default **Backend System Architecture** standards in `.speccraft/rules/backend-architecture.md`.

## Procedure
1. **Ensure Rule File Exists**:
   - Run `speccraft rule backend` (or check `.speccraft/rules/backend-architecture.md`). If `.speccraft/config.yaml` is missing, run `speccraft init` first.
2. **Read Current Backend Rules & Living Architecture**:
   - Read `.speccraft/rules/backend-architecture.md` and `docs/architecture/SYSTEM.md` so architecture rules stay consistent with Living Docs.
3. **Apply User's Backend Architecture Rules**:
   - Capture stack, Modular Monolith module boundaries (`src/modules/<module>/...`), API/DTO validation, DB/ORM patterns, auth/RBAC, error handling, background jobs, and observability rules.
   - Update `.speccraft/rules/backend-architecture.md` concisely (target <= 100 lines) or append via `speccraft rule backend --add "<rule>"`.
4. **Confirm Swarm Wiring**:
   - Every Backend Swarm worker (`tech-worker`), the Tech Architecture Reviewer in `review_change.py`, and `qa-worker` automatically load `.speccraft/rules/backend-architecture.md` (the Thin Swarm Coordinator intentionally skips it).
