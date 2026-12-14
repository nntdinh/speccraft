---
name: speccraft-component-ref
description: Create or refresh the app's HTML/CSS component reference and the used-component table in the design guideline. Look up one component by its tag without loading the full page.
---

# Component reference

## Look up one component

1. Read the project's design guideline (default `.speccraft/rules/design-guideline.md`). Find the exact tag in **Component đang dùng**. A missing row can mean a planned component. Use `speccraft component list` for the available tags if needed.
2. From the project root, run `node scripts/get-component.mjs button-primary` with the requested tag. Equivalent commands are `speccraft component get button-primary` and `speccraft component get button-primary --json`.
3. Use only the returned HTML and scoped CSS. Do not open, grep, paste or load the aggregate source or preview for lookup. If the index is stale or missing, use `speccraft component build` and retry the exact tag. For an unknown tag, report it. Never substitute a nearby match.

## Create or refresh the catalog

1. Read `docs/INDEX.md`, `docs/modules/README.md`, the affected module docs and the project's constitution, frontend rules and design guideline. Respect configured roots, the active change allowlist and ownership. Read `docs/design/DESIGN.md` and `docs/design/tokens.json`. Inspect public UI components and actual app screens within scope. Skip generated examples, archived changes, unrelated changes and dependencies.
2. Use the source and lookup script supplied by `speccraft init`. For an existing workspace missing these files, review initialization options first. Preserve existing files and avoid `--force`. Work in `.speccraft/component-ref/all-components.html`. Never edit generated `index.html` or `registry.json`.
3. Match the inventory by stable lowercase kebab-case tag. Mark a component `used` only with evidence from a real app path, such as a rendered import. Mark proposed items `planned` and omit their source. Keep custom tags and the 24 starter examples. If usage disappears, confirm the evidence before changing status. Retain the sample. Surface conflicts with local edits before overwriting them.
4. Reuse the app's layout, typography, components, breakpoints, icon set and locale. Adapt the header, sidebar, page header, filter and table to the app. Map styles to the project's tokens, including semantic states. Report missing values or conflicts instead of changing global tokens or shared components. Use synthetic data and static HTML/CSS. Avoid scripts, remote dependencies and real user content.
5. Update only affected blocks, their navigation links, captions and preview references. Keep one opening and matching closing marker per tag. The first comment inside is JSON. Include self-contained CSS scoped to the example. Keep page controls and generated placeholders outside the block.

```html
<!-- component:button-primary -->
<!-- {"name":"Nút chính","status":"used","source":"src/ui/ProjectForm.tsx"} -->
<style>.project-submit { background: var(--brand); color: var(--on-brand); }</style>
<button class="project-submit" type="submit">Lưu</button>
<!-- /component:button-primary -->
```

Use actual project token values or include required variable declarations scoped to the block. For planned entries use metadata like `{"name":"Nút chính","status":"planned"}`. Add a matching section ID and desktop and mobile anchor links. Outside the block, `{{STATUS:button-primary}}` and `{{SOURCE:button-primary}}` show provenance. Use `{{CODE:button-primary}}` for escaped code and `{{PREVIEW:button-primary}}` to reuse the rendered example. Avoid reusing blocks with fixed element IDs. Include the exact lookup command next to each example.

## Publish locally and verify

Run from the project root, stopping on any error.

```sh
speccraft component sync
speccraft component build
speccraft component check
speccraft component list
node scripts/get-component.mjs button-primary
```

- Sync maintains only the region between `<!-- component-ref:start -->` and `<!-- component-ref:end -->`. Verify the table has just **Tên component** and **Tag** and includes only `used` rows. Preserve every custom rule outside the markers. If no component is used, retain the table header.
- Compare the lookup with the corresponding example. Re-run sync/build and confirm there are no new changes. Report mismatches, duplicate tags or malformed markers before proceeding.
- Open `.speccraft/component-ref/index.html` offline. Check 360, 768 and 1440 px, keyboard navigation, focus, contrast, long text, filtering and loading, empty, error and success states. Label static behavior that requires app logic.
- Report the preview path, changed tags, usage evidence, tests and unresolved gaps. Keep the report concise and avoid including the entire template.
