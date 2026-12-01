---
name: speccraft-quick
description: Fast lightweight spec & execution flow for simple UI tweaks, bugfixes, or small feature additions (only proposal.md + tasks.md — no heavy architecture/design docs), still syncing ./docs (Source of Truth) and archiving on completion.
---

# SpecCraft Quick Spec (Fast-Track Small Changes)

Use this command for simple UI edits, small tweaks, or minor feature additions where full `tech-design.md`, `ui-spec.md`, `spec-delta.md`, and 4-angle review are unnecessary overhead.

> **Strict Context Boundary**: Read `.speccraft/rules/constitution.md` (and relevant backend/frontend rule if applicable) + only the affected doc(s) in `./docs`. **NEVER** read `.speccraft/archive/` or unrelated changes.

## Procedure

### 1. Scaffold Quick Spec (No Heavy Docs)
- Derive a short kebab-case `<slug>` from the user's request.
- Run:
  ```bash
  speccraft quick <slug> "<1-line summary>" --modules <affected-module>
  ```
  (Creates ONLY `change.yaml`, `proposal.md`, and `tasks.md` — no `tech-design.md`, `ui-spec.md`, or `spec-delta.md`.)
- Fill `proposal.md` concisely (<= 40 lines):
  - **What Will Change** (clear bullet list of exact edits)
  - **Acceptance Checks** (2-3 quick observable checks)
  - **Living Docs to Update (`./docs`)**
- Update `tasks.md` with 3-5 concrete checkboxes.

### 2. Quick Confirm (or Proceed Directly)
- Present a crisp 5-line summary of what will change and the link to `.speccraft/changes/<slug>/proposal.md`.
- If the user asked to implement immediately (e.g., "làm luôn" / "implement now"), proceed directly; otherwise wait for a quick "OK".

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
