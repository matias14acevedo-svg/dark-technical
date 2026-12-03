# Advanced templates

JSON diagram specifications accepted by `tools/dt-generate.js`. Copy a template, replace labels and relationships with verified facts, then generate HTML or SVG.

```bash
npm run generate -- examples/flowchart-advanced.json
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
```

## Coordinates

The origin is the top-left corner. Each node has a unique `id`, a visible `label`, and optional `subtitle`, `type`, `x`, `y`, `width`, `height`, `accent`, `icon`, `tag`, `technology`, `kind`, `status`, and `fields`.

Supported types: `rect` (default), `decision`, `event`, `database`, `hexagon`, `service`, `person`, `metric`, `entity`, the twenty catalogue shapes (`document`, `manual-input`, `subprocess`, `queue`, `cloud`, `note`, …), `window`, `terminal` and `table`. Terminal nodes list `lines` and table nodes list `rows`; see `examples/terminal-windows.json` and `examples/flowchart-shapes.json`. Entity nodes list `fields` as names or `{ name, type, key }` objects; see `examples/er-diagram.json`.

Icons use names from `src/svg/icons.js`, for example `database`, `cloud`, `shield`, `server`, `chart-line`, or `sparkles`. The CLI validates every spec before rendering and rejects unknown icon names, duplicate IDs, and edges to unknown nodes.

## Edges

Edges reference node IDs with `from` and `to`. Optional fields:

- `label` — text on the longest segment.
- `dashed` — async or indirect route.
- `accent` — lime, 2 px.
- `arrow` — `false` for undirected, one of the eighteen shapes (`triangle`, `open`, `chevron`, `diamond`, `crowfoot`, `one-many`, …; see the generator documentation), `{ shape, at }`, or `{ start, end }`.
- `animate` — `flow`, `draw`, `dash`, `node`, `pulse`, or `travel`.
- `delay` / `duration` — seconds, for an animated edge.
- `fromPort` / `toPort` — `top`, `right`, `bottom`, `left`, or `auto`.
- `points` — explicit orthogonal point list.
- `color` — explicit token or colour.
- `labelPosition` — explicit `{ x, y, anchor }`.

## Motion

Add `"motion": "build"` at the top level to animate the whole diagram: nodes reveal level by level and each edge draws after its source. See `examples/org-chart-animated.json`. A terminal node with `"typing": true` types its commands once.

## Fonts

Add `"fonts": { "display": "lazenby-computer-smooth" }` to choose a face from the font catalogue for a role. Fonts without a redistribution licence are local-only; see `assets/fonts/local/README.md`.

## Example

```json
{
  "title": "Platform architecture",
  "description": "Clients, services and data.",
  "width": 1100,
  "height": 660,
  "nodes": [
    { "id": "web", "type": "service", "label": "Web client", "technology": "React", "icon": "globe", "x": 90, "y": 120 },
    { "id": "api", "type": "service", "label": "API", "technology": "Node.js", "icon": "network", "x": 440, "y": 300, "accent": true },
    { "id": "db", "type": "database", "label": "Primary DB", "x": 440, "y": 500, "width": 190, "height": 95 }
  ],
  "edges": [
    { "from": "web", "to": "api", "fromPort": "right", "toPort": "left", "label": "HTTPS", "accent": true },
    { "from": "api", "to": "db", "fromPort": "bottom", "toPort": "top", "label": "SQL" }
  ]
}
```

Add `"$schema": "../schema/diagram.schema.json"` as the first property for editor completion and inline errors.

See [generator documentation](../docs/generator.md) for the full schema and routing rules.
