# DESIGN GUIDELINE RULES (FOR AI AGENT)

## 1. Design Tokens (Foundations)
- **Color:** Use defined color tokens (`brand`, `surface`, `text`, `border`, `status`: `success`, `error`, `warning`, `info`). No arbitrary hardcoded hex values. Maintain readable contrast.
- **Typography:** Use defined font scales, weights, and line heights. No custom arbitrary font sizes.
- **Spacing & Grid:** Follow standard spacing multiples (`4px` or `8px`). Align layouts to predefined grids and breakpoints.
- **Radius, Shadow, Border:** Use existing tokens for border radius, elevation shadows, and border widths. No custom complex shadows.
- **Icons & Media:** Use the project icon set, consistent stroke weights, and defined media aspect ratios.

## 2. Components & States
- Reuse existing UI components before creating new ones.
- Every interactive component must handle all required states: `default`, `hover`, `active/focus`, `disabled`, `loading`, `error`, and `empty`.
- Handle text overflow, truncation, and wrapping to prevent layout breakage.

## 3. UX & Behavior
- Follow established system patterns for navigation, modals/drawers, toasts, and inline errors.
- Make form validation explicit and actionable (state how to fix the error).
- Ensure responsive behavior across target viewports (desktop and mobile).

## 4. Copy & Formatting
- Keep UI microcopy short, clear, and aligned with product tone. Use action-oriented verbs for buttons.
- Format dates, times, currencies, and numbers according to the configured locale.

## 5. Accessibility (a11y)
- Meet minimum contrast standards (WCAG AA).
- Provide visible focus indicators, keyboard navigation support, and proper labels (`aria-*`, `alt`) for interactive elements and media.

## 6. Execution & Guardrails
- Inspect existing design tokens and component libraries before writing or modifying UI code.
- Do not modify global design tokens or shared base components unless explicitly instructed.
- Prioritize simplicity and codebase consistency; avoid over-engineering small UI tasks.

## Reference
Use `.speccraft/design/tokens.json` and existing project components first.
Open `.speccraft/design/components.html` for examples. Read just the matching component between its HTML comment markers.
Check keyboard focus, contrast, loading, empty, error and success states across desktop and mobile.
