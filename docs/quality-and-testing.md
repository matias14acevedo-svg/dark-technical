# Quality and testing

Dark Technical uses Node's built-in test runner and deterministic asset checks. There are no third-party test dependencies.

## Commands

```bash
npm test        # unit tests
npm run validate # JSON specs + SVG showcases
npm run build    # regenerate icons, showcases, brand
npm run check    # tests + validation + deterministic build + skill mirror
```

`npm run check` is the gate for every change.

## Test coverage

`tests/components.test.js` covers:

- SVG document structure, unique IDs, titles, descriptions.
- Marker scoping across multiple documents.
- Core primitives (rect, decision, event, database, hexagon, entity, group, panel, text).
- Icon registry integrity, categories, rendering, tones, standalone assets, sprite.
- Charts: line, area, bar, histogram, distribution, donut, progress, legend, table, frame.
- Domain modules: org charts, flowcharts, architecture, dashboard.
- Generator routing between node borders and away from centres.
- Generator icons, service/person nodes, escaping, language.
- HTML output and title escaping.
- Entity nodes: fields, key badges, overflow, escaping, cardinality arrowheads.
- Spec validation: accepted specs, every error path, and schema/validator parity.
- Bundled examples and templates validate and render.
- Motion: `reveal()`, connector timing, animated hierarchy connectors, the `build` sequence and its validation.

`tests/interactive.test.js` covers the interactive export and the editor:

- The `interactive` option only adds wrappers; default output is unchanged.
- Interactive data: hover text, facts, links, connections, group members, declared and automatic slides.
- Unsafe links and edges to unknown nodes never reach the page; text cannot close the script element or become markup.
- Validator and schema parity for `info`, `details`, `href`, `slides` and `presentation`.
- The page is one document with no external resources, in English and Spanish.
- The runtime is self-contained: no imports, no network calls, no markup built from data. Page and editor styles use design-token colours only.
- `layoutTree`: centred parents, level spacing, untouched unlinked nodes, cycles, a valid result.
- Editor model: every operation, immutability of the input, id renames, history limits.
- The editor page imports only the library, and its toolbar icons exist in the registry.

`tests/catalog.test.js` covers the extended catalogue:

- The main palette against the tokens, and palette-only colour in shapes, tables, windows and terminals.
- The eighteen arrowheads: families, hollow and compound heads, markers.
- Shapes: every id renders, block-arrow directions, chevron steps.
- Tables: matrix cells, RACI chips and legend, key-value sheets, rosters.
- Windows: macOS and Windows chrome, static terminals without motion classes, typing timings, overflow and truncation.
- Fonts: catalogue and licences, the git-ignored local folder, embedding, and that no showcase embeds a local-only face.
- Generator: shape, window, terminal and table nodes, edges that end on shape outlines, typing in the build sequence, and schema parity for the new fields.

Add a test whenever you:

- add or rename a public function;
- change a shape, route, or label;
- add an icon category or icon;
- change the JSON schema or `validate.js` (keep both in step);
- fix an accessibility or escaping bug.

## Deterministic builds

`tools/build-icons.js` and `tools/build-showcase.js` support `--check`:

```bash
node tools/build-icons.js --check
node tools/build-showcase.js --check
```

They compare generated content byte-for-byte (normalizing CRLF). If an asset is stale, run `npm run build`.

Generated outputs:

- `assets/icons/*.svg`, `sprite.svg`, `index.json`.
- `examples/library-*.svg`.
- `examples/process-flow.svg`, `organizational-chart.svg`, `system-architecture.svg`, `technical-dashboard.svg`.
- `assets/brand/logo-mark.svg`, `logo-mark-mono.svg`, `lockup.svg`, `favicon.svg`, `social-preview.svg`.

Do not hand-edit generated assets. Edit the source module or `tools/build-showcase.js`, then rebuild.

## Skill mirror check

The canonical skills are the folders under `.agents/skills/`. Mirrors:

- `.claude/skills/<skill>/`
- `.opencode/skills/<skill>/`

```bash
npm run sync:skills
node tools/sync-skills.js --check
```

The check fails on missing, stale, or unexpected files in the mirrors, on a mirrored skill without a canonical folder, and on a `SKILL.md` whose front matter does not name its folder.

## Example validation

`tools/validate-examples.js` walks `examples/*.json`, parses each spec, and:

- runs `validateSpec()` from `src/generator/validate.js` (title, nodes, unique IDs, labels, known types and icons, edge references, arrow and motion values);
- renders the spec and requires `<svg>` and `role="img"`;
- rejects output containing `NaN` or `undefined`;
- verifies every showcase SVG exists and contains `<svg>`.

## Visual QA

Run the gallery:

```bash
npm run gallery
```

Check:

- Desktop 1440 px and mobile 390 px.
- Hero visual does not overflow.
- Showcase images are not cropped.
- Icon explorer: search, category filter, size slider, copy, download.
- Keyboard focus is visible.
- No horizontal scroll.
- SVG text renders with Chakra Petch when installed and falls back to Space Grotesk, Inter or Arial when it is unavailable.
- Every generated SVG opens directly in a browser.
- `examples/library-windows.svg` types both terminals once and ends on the complete screens.
- `npm run fonts:preview` and `dist/typography-local.html` show every local font you installed.

## Accessibility QA

- [ ] `role="img"` and `aria-labelledby` on documents.
- [ ] Title and description describe the content, not the file.
- [ ] Decorative icons are `aria-hidden`.
- [ ] Contrast passes for text and metadata.
- [ ] Status is not colour-only.
- [ ] Charts have units, labels, and a text summary.
- [ ] Interactive controls have visible focus and accessible names.
- [ ] Reduced-motion preference disables transitions.

## Release checklist

- [ ] Version bumped in `package.json`, `assets/tokens/tokens.json`, and `CHANGELOG.md`.
- [ ] `npm run check` passes.
- [ ] Gallery reviewed at desktop and mobile widths.
- [ ] README links resolve.
- [ ] Generated assets are committed.
- [ ] `git status` shows nothing from `assets/fonts/local/` except its `README.md`.
- [ ] Skill mirrors are synced.
- [ ] GitHub Actions workflows pass.
- [ ] Social preview uploaded to the repository settings.
- [ ] Release notes match `CHANGELOG.md`.
