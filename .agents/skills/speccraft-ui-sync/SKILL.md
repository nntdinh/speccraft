---
name: speccraft-ui-sync
description: Bridge SpecCraft Design-as-Code (DESIGN.md, tokens.json, ui-spec.md) with StitchMCP or Figma when visual mockups/screens are needed.
---

# SpecCraft UI Sync

Keep `docs/design/DESIGN.md`, `docs/design/tokens.json`, and `.speccraft/changes/<slug>/ui-spec.md` synchronized with optional visual design tools.

## Modes
Check `uiIntegration` in `.speccraft/config.yaml`:

1. **`design-as-code` (default)**:
   - Maintain `DESIGN.md`, `tokens.json`, Mermaid user flows, and screen state tables purely in Git.
   - Validate `tokens.json` via `speccraft validate`.
2. **`stitch` (StitchMCP)**:
   - Sync design system: call StitchMCP `upload_design_md` / `create_design_system_from_design_md` using `docs/design/DESIGN.md`.
   - Generate or update screens from `ui-spec.md` using `generate_screen_from_text` or `edit_screens`.
   - Record the resulting Stitch `projectId` and `screenId` inside `ui-spec.md` under **Design Tool Sync**.
3. **`figma`**:
   - Reference Figma frame URLs in `ui-spec.md` and reconcile token changes back into `docs/design/tokens.json`.
