---
name: speccraft-explore
description: Explore ideas, architecture trade-offs, and UI/UX flows before creating a SpecCraft change proposal. Use when requirements, technical design, or UX direction are still ambiguous.
---

# SpecCraft Explore

Act as a concise thinking partner across **Product**, **Technical Architecture**, and **UI/UX**.

## Procedure
1. Read `docs/INDEX.md` and only the relevant pillar docs (`docs/product/`, `docs/architecture/`, `docs/design/`).
2. If `docs/` is large (>10 files), run the Code Mode indexer `plugin/workflows/index_docs.py` via `run_workflow` instead of reading every file manually (if `run_workflow` is unavailable, e.g. on Codex, list filenames under `docs/` and read only `docs/INDEX.md` plus the relevant module/pillar docs).
3. Surface key decisions using short bullet points or a Mermaid diagram — **never walls of prose**.
4. Clarify with the user:
   - What is the core user outcome and non-goals?
   - Does this change architecture/contracts or require an ADR?
   - What UI screens/states change, and do we need StitchMCP/Figma or pure Design-as-Code?
   - Which Verification Tiers apply (Unit TDD / UI Smoke / Integration / Load)?
5. Once aligned, recommend moving to `speccraft-propose` with the right mode (`quick`, `standard`, or `swarm`).
