# Examples

The `.svg` files are generated showcases from the component library. The `.json` files are editable generator specifications.

Do not hand-edit generated SVGs. Edit the source module or `tools/build-showcase.js`, then run:

```bash
npm run build
```

## Generator specifications

- `flowchart-advanced.json` — incident response with a decision and escalation branch.
- `architecture-advanced.json` — client, service, data, and observability layers.
- `org-chart-advanced.json` — multi-level technology organization.
- `org-chart-animated.json` — the same organization with `"motion": "build"`: levels reveal in order and reporting lines draw.
- `org-chart-interactive.json` — a ten-unit organization with hover text and facts on every card and a six-slide walkthrough. Render it with `--interactive`.
- `ai-platform.json` — service, database, and person nodes with icons and explicit ports.
- `er-diagram.json` — entity nodes with typed fields, key badges, and cardinality arrowheads.
- `flowchart-shapes.json` — an access request flow drawn with catalogue shapes: manual input, subprocess, document, queue, delay, a hard gate, an off-page link and a note.
- `terminal-windows.json` — a macOS terminal and a Windows terminal that type their commands, a window that holds the output, and a key-value table.

Every spec references `../schema/diagram.schema.json` for editor completion, and the CLI validates it before rendering.

```bash
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
npm run generate -- examples/org-chart-interactive.json --interactive
```

The editor at `http://localhost:4173/editor/` opens any of these from its Open menu.

## Component showcases

- `library-icons.svg` — 163 icons on a 24 × 24 grid.
- `library-arrowheads.svg` — eighteen arrowhead shapes, three placements and six motion variants.
- `library-er.svg` — entity cards, key badges, and one/many/optional cardinality.
- `library-shapes.svg` — the twenty catalogue shapes by family, block arrows and a chevron step chain.
- `library-tables.svg` — comparison matrix, RACI matrix, key-value sheet and roster.
- `library-windows.svg` — macOS and Windows frames, two terminals that type in turn, and windows with application content.
- `library-typography.svg` — Chakra Petch and Lazenby Computer specimens with Spanish characters, and the font catalogue with licences.
- `library-palette.svg` — the eight named colours, the 65/20/8/7 distribution and the palette rules.
- `library-organigram.svg` — person cards, team cards, hierarchy connectors.
- `library-organigram-motion.svg` — an animated three-level organization: `reveal()` on cards and `"draw"` on hierarchy connectors.
- `library-flowchart.svg` — swimlanes, process steps, decisions, terminators.
- `library-architecture.svg` — boundaries, services, data stores, labelled links.
- `library-dashboard.svg` — KPI cards, status badges, progress bars, line chart.
- `library-charts.svg` — histogram, normal distribution, bar chart, donut.
- `library-brand.svg` — mark, wordmark, palette, typography, icons.

## Cinematic examples

- `process-flow.svg` — request validation flow.
- `organizational-chart.svg` — three-department hierarchy.
- `system-architecture.svg` — three-layer platform.
- `technical-dashboard.svg` — operational dashboard with illustrative values.

All names, metrics, and relationships in the examples are placeholders. Replace them with verified facts before use.
