---
name: speccraft-quick
description: Fast lightweight spec & execution flow for simple UI tweaks, bugfixes, or small feature additions (only proposal.md + tasks.md — no heavy architecture/design docs), still syncing ./docs (Source of Truth) and archiving on completion.
---

# SpecCraft Quick Spec (Fast-Track Small Changes)

Use this command for simple UI edits, small tweaks, or minor feature additions where full `tech-design.md`, `ui-spec.md`, `spec-delta.md` are unnecessary overhead.

> **Strict Context Boundary**: Read `.speccraft/rules/constitution.md` (and relevant backend/frontend rule if applicable) + only the affected doc(s) in `./docs`. **NEVER** read `.speccraft/archive/` or unrelated changes.

## Procedure

### 1. Scaffold Quick Spec (No Heavy Docs)
- Derive a short kebab-case `<slug>` from the user's request.
- Run:
  ```bash
  speccraft quick <slug> "<1-line summary>" --modules <affected-module>
  ```
  (Creates ONLY `change.yaml`, `proposal.md`, and `tasks.md` — no `tech-design.md`, `ui-spec.md`, or `spec-delta.md`.)
- Fill `proposal.md` with the requested outcome, scope, decisions, acceptance checks, affected docs and ten review criteria.
- Write the detailed implementation plan in `tasks.md`. Use ordered checkboxes with exact files, dependencies, expected results and rollback where relevant.

### 2. Gate 1
- Set status to `in-review`, validate and follow `speccraft-review` using only quick artifacts. Send its single message with links to `proposal.md` and `tasks.md` followed by the goal and problem in your own words. Wait for approval before implementation.

### 3. Implement & Lightweight Verify
- Apply the code/UI changes cleanly while respecting `.speccraft/rules/*`.
- Run a lightweight verification (typecheck/build, unit test if logic changed, or UI smoke check). Skip heavy integration/load suites unless needed.
- Tick `- [x]` on completed tasks in `tasks.md`.

### 4. Update `./docs` (Single Source of Truth) & Archive
- **Sync Living Docs**: Update only the affected Living Doc(s) in `./docs` (e.g., `docs/modules/<module>/MODULE.md`, `docs/design/`, or `docs/product/CAPABILITIES.md`) so `./docs` stays 100% accurate as the Source of Truth.
- Run `speccraft validate <slug>` and check off remaining tasks in `tasks.md`.
- Show the short summary of changes + updated `./docs` files. Once the user confirms (or immediately if they asked to auto-finish), run:
  ```bash
  speccraft archive <slug>
  ```
