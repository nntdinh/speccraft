# Project Constitution (General Rules) — {{PROJECT_NAME}}

> **Mandatory Read:** Every AI agent and Swarm worker (`coordinator`, `tech-worker`, `ui-worker`, `qa-worker`) MUST read and follow these rules.
> Keep this file concise (<= 100 lines). Edit via `/speccraft-constitution` or `speccraft rule general --add "..."`.

## 1. Single Responsibility & Modularity
- **One File, One Responsibility (SRP):** Never let a single file mix unrelated concerns (e.g., transport/UI + business logic + persistence + generic helpers).
- **File & Function Size Guardrails:** Split files once they grow beyond ~250–300 lines and refactor functions exceeding ~40–50 lines or > 3 levels of nesting (prefer early returns / guard clauses).
- **No Junk-Drawer Files:** Avoid catch-all `utils.ts` or `helpers.ts`; group helpers by cohesive purpose (e.g., `date.util.ts`, `currency.util.ts`).
- **Modular Monolith Boundaries:** Each domain module owns its data, API contracts, and user stories in `docs/modules/<module>/MODULE.md`.

## 2. Clean Code & Error Hygiene
- Prefer explicit, self-documenting names over comments explaining convoluted logic.
- **Fail Fast, Never Swallow Errors:** Validate inputs at boundaries; never leave empty `catch {}` blocks.
- Remove dead code, commented-out blocks, and leftover debug `console.log` before finishing.

## 3. Security, Quality & SpecCraft Discipline
- Never commit secrets, `.env` credentials, or log PII/passwords/tokens.
- Scope changes strictly to `.speccraft/changes/<slug>/`; never read `.speccraft/archive/` or unrelated changes.
- Follow the Tiered Verification Matrix (TDD for core logic & validators) and run build, typecheck, and enabled tests before marking `- [x]`.

## 4. Custom Project Rules
- (Add team-specific conventions below via `/speccraft-constitution` or `speccraft rule general --add "..."`)
