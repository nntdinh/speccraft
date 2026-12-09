---
name: speccraft-onboard
description: Token-efficient brownfield onboarding for existing repositories. Runs a 3-tier funnel (0-token `speccraft scan` -> Architecture Recon & Reading Plan -> Parallel per-module Code Mode synthesis) to generate `docs/INDEX.md`, `docs/architecture/SYSTEM.md`, `docs/modules/*/MODULE.md`, and inferred `.speccraft/rules/*`.
---

# SpecCraft Brownfield Onboarding (`/speccraft-onboard`)

Use this skill when entering an existing codebase for the first time (or after major structural changes) to reverse-engineer its architecture, workflows, and conventions into concise SpecCraft Living Docs **without blowing up token budget**.

## Flags & Modes
- Default (full): 3-tier funnel → `docs/INDEX.md`, `docs/architecture/SYSTEM.md`, `docs/modules/README.md`, `docs/modules/<m>/MODULE.md`, and inferred `.speccraft/rules/*`.
- `--quick`: Tier 1 + Tier 2 only → `docs/INDEX.md` + `docs/architecture/SYSTEM.md` (skips per-module deep-dive).
- `--focus <m1,m2>`: Restrict deep-dive to specific modules/directories.
- `--incremental`: Diff against `commitSha` saved in `.speccraft/repo-map.json` and refresh only affected modules.

## 3-Tier Execution Protocol

1. **Preflight**:
   - If `.speccraft/config.yaml` does not exist, run `speccraft init` first so the base `docs/` and `.speccraft/rules/` folders exist.
2. **Tier 1 — Zero-Token Static Scan**:
   - Run `speccraft scan` (add `--focus <m1,m2>` or `--incremental` if requested).
   - Read **only** `.speccraft/repo-map.md`. **DO NOT** recursively read or grep the entire source tree manually.
3. **Human Checkpoint (Save Tokens)**:
   - Present a short summary from `.speccraft/repo-map.md`: detected **Tech Stack**, **Candidate Modules**, **Routes/Entrypoints**, and the **Reading Budget** (max 5 representative files per module).
   - Ask the user to confirm (or drop legacy/irrelevant folders, or switch to `--quick`) before launching Tier 2/3. Skip this pause only if the user explicitly asked to run unattended/auto.
4. **Tier 2 & 3 — Parallel Code Mode Synthesis**:
   - Run `onboard_repo.py` via `run_workflow` (located in `.agents/workflows/onboard_repo.py` or `plugin/workflows/onboard_repo.py`) with:
     - `mode`: `"quick"` or `"full"`
     - `focus`: comma-separated approved modules (if filtered)
     - `model`: `"flash"` (lightweight model for parallel module readers)
     - `maxFilesPerModule`: `5`
     - `writeDocs`: `true`
   - Never manually read all files in the main conversation; let the isolated parallel workflow agents read only their budgeted slices.
   - **Fallback (Codex / without `run_workflow`)**: Read `.speccraft/repo-map.json` (or `.speccraft/repo-map.md`), inspect **only** the budgeted `representativeFiles` (<= 5 files/module) for each approved module (using native subagents if available, or module-by-module sequentially), write `docs/INDEX.md`, `docs/architecture/SYSTEM.md`, `docs/modules/README.md`, and `docs/modules/<module>/MODULE.md`, and extract observed conventions into `.speccraft/rules/*`.
5. **Apply Observed Rules & Validate**:
   - Review `extractedRules` returned by `onboard_repo.py` and populate `.speccraft/rules/constitution.md`, `.speccraft/rules/backend-architecture.md`, `.speccraft/rules/frontend-architecture.md`, and `.speccraft/rules/design-guideline.md` (using `speccraft rule <scope> --add "<rule>"` or direct edit).
   - Run `speccraft validate` to verify Living Docs integrity.
6. **Report**:
   - Present clickable links to `docs/INDEX.md`, `docs/architecture/SYSTEM.md`, `docs/modules/README.md`, and the updated `.speccraft/rules/*` files, plus note that `.speccraft/repo-map.json` stores the Git commit SHA for future `--incremental` updates.
