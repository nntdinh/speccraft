# Design System — test-spec-gemini

> Compatible with Design-as-Code workflows and StitchMCP (`upload_design_md`) / Figma.

## Visual Direction
- **Tone:** {{TODO: e.g., Clean, high-contrast utility UI}}
- **Layout Grid:** {{TODO: e.g., 12-column responsive, max-width 1280px}}
- **Tokens Source:** See [`tokens.json`](./tokens.json)

## Core Component Rules
- **Buttons:** Primary (solid accent), Secondary (subtle surface + border), Ghost (text only).
- **Forms:** Inline validation, clear focus rings, never hide labels.
- **States:** Every data-driven screen must explicitly define `Loading`, `Empty`, `Error`, and `Success` states.
