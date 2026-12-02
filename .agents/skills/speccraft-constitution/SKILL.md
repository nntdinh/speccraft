---
name: speccraft-constitution
description: Create or update the project's default General Rules / Constitution (.speccraft/rules/constitution.md), automatically read by all AI agents and every Swarm worker.
---

# SpecCraft Constitution (General Project Rules)

Define or update the project's non-negotiable general engineering rules in `.speccraft/rules/constitution.md`.

## Procedure
1. **Ensure Rule File Exists**:
   - Run `speccraft rule general` (or check `.speccraft/rules/constitution.md`). If `.speccraft/config.yaml` is missing, run `speccraft init` first.
2. **Read Current Constitution**:
   - Read `.speccraft/rules/constitution.md` to avoid duplicating or contradicting existing rules.
3. **Apply User's Rules**:
   - If the user passed rule instructions inline (e.g., `/speccraft-constitution Always use pnpm, strict TypeScript, and conventional commits`), organize them cleanly into `.speccraft/rules/constitution.md` (or run `speccraft rule general --add "<rule>"`).
   - If the user invoked `/speccraft-constitution` without arguments, ask 2-3 focused questions (coding conventions, git/PR policy, testing/security invariants) and update the file.
4. **Keep It Concise**:
   - Target <= 100 lines so every Swarm worker can load it cheaply without context bloat.
5. **Confirm Swarm Wiring**:
   - Remind the user that every Swarm worker (`tech-worker`, `ui-worker`, `qa-worker`) and the Coordinator automatically load `.speccraft/rules/constitution.md` via `speccraft context <slug>` and task shard headers.
