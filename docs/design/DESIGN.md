# Design System — test-spec-gemini

> Compatible with Design-as-Code workflows and StitchMCP (`upload_design_md`) / Figma.

## Visual Direction
- **Tone:** High-contrast project dashboard with Vietnamese labels and a compact component catalog.
- **Layout Grid:** Desktop sidebar, narrower tablet navigation and a collapsible mobile catalog with stacked project rows.
- **Tokens Source:** See [`tokens.json`](./tokens.json)

## Core Component Rules
- **Buttons:** Primary (solid accent), Secondary (subtle surface + border), Ghost (text only).
- **Forms:** Inline validation, clear focus rings, never hide labels.
- **States:** Every data-driven screen must explicitly define `Loading`, `Empty`, `Error`, and `Success` states.

## Component reference

Use the [default guideline](../../templates/rules/design-guideline.md) and the app's local rule in `.speccraft/rules/design-guideline.md`. The [maintenance skill](../modules/plugin/MODULE.md) checks existing components first. Preserve project token definitions and flag missing values for review.

| Screen | Expected behavior |
| --- | --- |
| Overview | Header, sidebar, page heading, project filter, progress table and sample create dialog. The demo does not persist data |
| Catalog | 24 starter tags plus app-specific entries. Each anchor shows the usage state, rendered example, lookup command and expandable source |
| Guideline | The managed table contains only the name and tag of each verified `used` component. An app with only `planned` examples keeps the header and no data rows |
| Responsive review | Check 360, 768 and 1440 px, keyboard focus, long names, localized numbers and dates, data states and contrast. Static samples identify behavior to implement in the app |

See [the reference flow](flows/CORE_FLOWS.md) and [the reusable screen template](../../templates/screen/SCREEN_TEMPLATE.md).

### Preview

Open `.speccraft/component-ref/index.html` after building the catalog. To preview the packaged starter in this repository, run the following commands from its root.

```sh
npm run build
node tests/delivery-ui/prepare.mjs
docker compose up -d --build
```

Open [the primary button](http://localhost:3000/#button-primary). Stop with `docker compose down`.
