# Frontend System Architecture Rules (WebKit) — {{PROJECT_NAME}}

> **Mandatory Read:** Frontend workers (`ui-worker`) and QA workers (`qa-worker`) MUST read this before designing or writing frontend code. Swarm Coordinator does NOT need to load this file.
> Edit via `/speccraft-arch-frontend` or `speccraft rule frontend --add "..."`.

## 1. Modular Frontend Structure
- Mirror domain modules: `src/modules/<module>/{pages,components,hooks,services,types}` with shared primitives in `src/shared/{components,hooks,http,styles}`.
- Cross-module imports MUST go through a module's public barrel (`index.ts`) — never import another module's internal components or private state.

## 2. Smart & Dumb (Container / Presentational) Components
- **Smart (Container / Page) Components:** Handle data fetching, store/hook wiring, routing, and side effects; pass plain data + callbacks down and keep markup thin.
- **Dumb (Presentational) Components:** Pure UI driven strictly by props/events; NO direct API calls, NO global store coupling — easy to reuse and test.
- Keep each component focused on one UI responsibility; split large views into smaller sub-components and custom hooks.

## 3. Separation of Markup, Styling & Logic
- **Separate Stylesheets:** Write CSS/SCSS in dedicated files (e.g., `Component.module.css` / `Component.scss` / `Component.css`) instead of inline `style={{...}}` blocks or mixing large styles into logic files.
- **Separate Logic from Markup:** Extract non-trivial state, effects, and data transforms into custom hooks / view-models (or separate `.html` / `.scss` / `.ts` files in template-based frameworks) so templates/JSX stay clean and declarative.
- Consume design tokens from `docs/design/tokens.json` and `docs/design/DESIGN.md` — avoid hardcoded magic colors or spacing.

## 4. Centralized HTTP Client & Interceptors
- Route ALL API calls through a single shared HTTP client (`src/shared/http/client`) — never scatter raw `fetch`/`axios` calls in components.
- **Request Interceptor:** Auto-attach auth token (`Authorization`), locale, and correlation `X-Trace-Id` / `X-Request-Id` header.
- **Response / Error Interceptor:** Normalize API errors into a standard typed error, handle `401` token refresh or logout centrally, and surface global notifications for `5xx`/network failures (exposing `traceId` for debugging).

## 5. UI States, Data Caching & Accessibility
- Every data-driven screen MUST handle all 4 states: `Loading`, `Empty`, `Error` (with retry), `Success`.
- Keep API client types aligned with `docs/modules/<module>/MODULE.md`; prefer server-state caching over duplicating remote data in global stores.
- Ensure semantic HTML, keyboard navigation, and accessible labels on interactive controls.

## 6. Custom Frontend Rules
- (Add stack-specific rules below: framework, routing, state library, styling, component library, etc.)
