# Frontend System Architecture Rules — {{PROJECT_NAME}}

> **Mandatory Read:** Frontend workers (`ui-worker`) and QA workers (`qa-worker`) MUST read this before designing or writing frontend code. Swarm Coordinator does NOT need to load this file.
> Edit via `/speccraft-arch-frontend` or `speccraft rule frontend --add "..."`.

## 1. Modular UI & Design System
- Mirror domain modules in frontend structure (e.g., `src/modules/<module>/{pages,components,hooks,api}`) with shared primitives in `src/shared/`.
- Consume design tokens strictly from `docs/design/tokens.json` and `docs/design/DESIGN.md` — avoid arbitrary hardcoded colors/spacing.
- Every interactive screen MUST handle all 4 states: `Loading`, `Empty`, `Error`, `Success`.

## 2. State, Data Fetching & Accessibility
- Keep API client types aligned with each module's API Contract in `docs/modules/<module>/MODULE.md`.
- Prefer server/query state caching over duplicating remote data in global client stores.
- Ensure keyboard navigation, semantic HTML, and accessible labels on interactive controls.

## 3. Custom Frontend Rules
- (Add stack-specific frontend rules below: framework, routing, state library, styling, component library, etc.)
