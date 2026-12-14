# Frontend Architecture (Angular)

Feature-first + Vertical Slice + one-way data flow.
One application by default. Follow installed Angular version. No framework upgrades or new libraries without approval.

## Structure
```text
frontend/
├── src/
│   ├── app/
│   │   ├── app.ts
│   │   ├── app.config.ts           # Global providers
│   │   ├── app.routes.ts           # Root routes
│   │   ├── layouts/                # Shell, navigation
│   │   ├── core/                   # App-wide technical services
│   │   │   ├── auth/
│   │   │   ├── http/
│   │   │   ├── config/
│   │   │   ├── errors/
│   │   │   ├── telemetry/
│   │   │   ├── preferences/       # Single reactive preference store
│   │   │   ├── theme/
│   │   │   ├── i18n/
│   │   │   └── localization/      # Locale, timezone formatting
│   │   ├── features/{feature}/     # e.g. orders
│   │   │   ├── {feature}.routes.ts
│   │   │   ├── {use-case}/         # e.g. order-list
│   │   │   │   ├── {use-case}.ts
│   │   │   │   ├── {use-case}.html
│   │   │   │   ├── {use-case}.scss
│   │   │   │   ├── {use-case}.spec.ts
│   │   │   │   └── {use-case}.store.ts # Optional local state
│   │   │   ├── ui/                 # Feature-shared UI
│   │   │   ├── data-access/        # API, DTOs, mappers
│   │   │   ├── state/              # Feature-shared state
│   │   │   ├── models/
│   │   │   ├── utils/
│   │   │   ├── i18n/               # Scoped translation catalogs
│   │   │   └── public-api.ts       # Cross-feature exports if needed
│   │   └── shared/                # Business-free reusable code
│   │       ├── ui/
│   │       ├── directives/
│   │       ├── pipes/
│   │       ├── utils/
│   │       └── types/
│   ├── styles/
│   │   ├── tokens/                # Primitive and semantic tokens
│   │   ├── themes/                # Light, dark, custom
│   │   ├── base/
│   │   └── styles.scss
│   └── main.ts
├── public/i18n/common/             # Shared translations
└── e2e/
```
Create only needed folders. Keep slice-specific code in the slice; promote only real reuse.

## Boundaries (MUST)
- App/layouts -> Features, Core, Shared.
- Features -> Core, Shared; other features via explicit public API only.
- Core -> Shared. Never import Features.
- Shared -> no Core, Features, or App imports.
- Page -> State/Data-access -> API. State never imports UI.
- Reusable UI receives inputs, emits intent. No direct API calls or hidden store coupling.
- No cycles, global event bus, or deep barrel chains. Enforce imports with lint/workspace rules.

## Components & Routing
- Prefer standalone, functional APIs, OnPush, modern control flow where supported. Match existing naming.
- Pages coordinate UI and actions. Extract cohesive components, not arbitrary fragments.
- Typed inputs/outputs, immutable updates, stable list keys, simple templates.
- Lazy-load secondary routes. Avoid nested loading waterfalls.
- Resource IDs in route params; shareable filters/sort/page in query params.
- Guards are UX, not security. Backend authorizes.

## State & API
- Flow: user action -> page/store -> API -> state -> UI.
- Local state: signals. Derived: computed. No effects for derived state.
- Shared feature state: scoped service/store. Global only for app-wide needs.
- RxJS for async streams and cancellation. Use supported signal interop.
- No NgRx, Nx, facade, or global store by default.
- Typed HttpClient. Interceptors handle transport/auth/correlation. Feature handles business errors.
- Keep server data authoritative. Avoid duplicate stores. Define cache refresh/invalidation.
- Handle loading, empty, success, error. Cancel stale reads; prevent duplicate submits.
- Separate API/UI models only when needed. Respect generated API types.
- Never blindly retry non-idempotent writes.

## Forms, UI & Security
- Typed reactive forms or supported stable API. Keep validation/submit near slice.
- Reuse design system. Scoped styles. Accessible labels, focus, keyboard, responsive UI.
- Client validation is UX; backend is authoritative.
- No frontend secrets, sensitive logs, unsafe HTML, or sanitization bypass.
- Follow backend auth/storage/refresh contract. Coordinate CSRF for cookies.
- SSR: guard browser APIs; no cross-request user state or hydration mismatch.

## Preferences, Theme, i18n, Timezone
- One reactive preference store: theme, language, locale, IANA timezone. Independent values.
- Defaults: account -> local persistence -> browser/OS -> app default, where applicable. Sync profile. No duplicate service state.
- Theme: light/dark/system. Semantic CSS variables, not hardcoded theme colors. Apply at root and overlays; honor system changes. Avoid initial flash. Use supported UI-library theme APIs.
- i18n: keep existing library. Prefer Transloco for new runtime-switching apps with approval.
- Lazy-load namespaced feature catalogs; common strings once. Publish HTTP catalogs as build assets.
- Translate all visible text, labels, validation, errors. Use parameters/plurals, not concatenation. Map backend error codes to keys.
- Fallback language, missing-key checks, document lang/dir. Logical CSS for RTL when supported.
- Format dates/numbers/currencies with Intl and selected locale. Pass IANA timezone explicitly. No fixed offsets for DST zones. Currency formatting is not conversion.
- Instants: ISO 8601 UTC or explicit offset. Date-only: YYYY-MM-DD, never timezone-convert.
- Local appointments: local date/time + intended IANA zone, or resolved instant per API contract. Handle DST gaps/overlaps. No implicit browser-local parsing.
- Business-day filters use designated business timezone, not implicit UTC.
- Preference changes update UI reactively. Shared UI uses CSS tokens, explicit locale inputs, or generic formatting helpers; no Core imports.

## Quality
- Co-locate tests. Cover UI behavior, state, forms, API contracts, failures, critical E2E flows.
- Test theme switching, translation fallback/coverage, locale changes, midnight, DST, date-only round trips.
- Strict TypeScript. No unjustified any/casts. Run relevant lint, types, tests, build.
- Measure before optimizing. Watch bundles and lazy-route boundaries.
- Start with target route/slice, state, data-access, tests. Follow engineering-principles.md.
