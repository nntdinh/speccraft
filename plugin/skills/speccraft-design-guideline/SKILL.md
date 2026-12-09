---
name: speccraft-design-guideline
description: Create or update the project's default Design Guideline rules (.speccraft/rules/design-guideline.md), automatically read by Frontend workers, UI/UX reviewers, and QA workers (never loaded by the Thin Swarm Coordinator).
---

# SpecCraft Design Guideline Rules

Define or update the project's default **Design Guideline** standards in `.speccraft/rules/design-guideline.md`.

## Procedure
1. **Ensure Rule File Exists**:
   - Run `speccraft rule design` (or check `.speccraft/rules/design-guideline.md`). If `.speccraft/config.yaml` is missing, run `speccraft init` first.
2. **Read Current Design Guidelines & Living Design System**:
   - Read `.speccraft/rules/design-guideline.md`, `docs/design/DESIGN.md`, and `docs/design/tokens.json` so design rules stay aligned with Living Docs.
3. **Apply User's Design Guidelines**:
   - Capture visual tone, brand palette, typography scale, spacing/grid rhythm, component interaction patterns, accessibility contrast targets, responsive breakpoints, and dark mode / theming rules.
   - Update `.speccraft/rules/design-guideline.md` concisely (target <= 100 lines) or append via `speccraft rule design --add "<rule>"`.
4. **Confirm Swarm Wiring**:
   - Every Frontend Swarm worker (`ui-worker`), the UI/UX Consistency Reviewer in `review_change.py`, and `qa-worker` automatically load `.speccraft/rules/design-guideline.md` (the Thin Swarm Coordinator intentionally skips it).
