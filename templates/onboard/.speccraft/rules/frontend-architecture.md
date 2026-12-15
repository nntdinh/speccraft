# Frontend System Architecture Rules — {{PROJECT_NAME}}


## 1. Modular UI & Design System
- Mirror domain modules in frontend structure (e.g., `src/modules/<module>/{pages,components,hooks,api}`) with shared primitives in `src/shared/`.
- Consume design tokens strictly from `.speccraft/design/tokens.json` and the project design guideline — avoid arbitrary hardcoded colors/spacing.
- Every interactive screen MUST handle all 4 states: `Loading`, `Empty`, `Error`, `Success`.

## 2. State, Data Fetching & Accessibility
- Keep API client types aligned with each module's API Contract in `docs/modules/<module>/MODULE.md`.
- Prefer server/query state caching over duplicating remote data in global client stores.
- Ensure keyboard navigation, semantic HTML, and accessible labels on interactive controls.

## 3. Custom Frontend Rules
- (Add stack-specific frontend rules below: framework, routing, state library, styling, component library, etc.)
