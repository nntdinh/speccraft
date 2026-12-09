# Design Guideline Rules — {{PROJECT_NAME}}

> **Mandatory Read:** Frontend workers (`ui-worker`), UI/UX reviewers, and QA workers (`qa-worker`) MUST read this before designing or implementing UI. Swarm Coordinator does NOT need to load this file.
> Edit via `/speccraft-design-guideline` or `speccraft rule design --add "..."`.

## 1. Visual Direction & Brand Identity
- Define the product's visual tone (e.g., clean utility, editorial, minimal SaaS) and keep all screens consistent with `docs/design/DESIGN.md`.
- Maintain clear visual hierarchy: one primary call-to-action per view, generous whitespace, and scannable groupings.

## 2. Tokens, Color & Typography
- Source all colors, typography, spacing, border radii, and elevation strictly from `docs/design/tokens.json` — never hardcode arbitrary hex values or magic pixel spacing.
- Enforce WCAG AA contrast ratios (minimum 4.5:1 for normal text, 3:1 for large text and UI controls).
- Limit font families and follow a consistent type scale for headings, body, captions, and monospace data.

## 3. Layout, Interaction & States
- Design responsive layouts across mobile, tablet, and desktop breakpoints without horizontal overflow.
- Every data-driven or async screen MUST implement all 4 states: `Loading`, `Empty`, `Error`, and `Success`.
- Provide clear hover, active, disabled, and keyboard focus-visible states on all interactive elements.

## 4. Custom Design Guidelines
- (Add project-specific design guidelines below: brand palette, icon set, motion/transitions, density, dark mode rules, etc.)
