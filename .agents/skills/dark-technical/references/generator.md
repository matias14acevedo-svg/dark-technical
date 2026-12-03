# Generator and JSON specification

The generator turns a small JSON document into a standalone SVG or HTML page. It is intentionally not a graph-layout engine: you specify coordinates, and it handles rendering, orthogonal routing, icons, and accessibility.

## CLI

```bash
npm run generate -- examples/flowchart-advanced.json
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
```

- Default output: `dist/<name>.html`.
- `--svg`: render a standalone SVG document.
- `--interactive`: render one interactive HTML page, `dist/<name>.interactive.html`.
- `--out <path>`: explicit destination.
- The CLI validates the spec first. An invalid spec prints one line per problem with its path and exits with status 1.

## Top-level specification

```json
{
  "title": "Incident response",
  "description": "Alert to resolution with escalation.",
  "lang": "en",
  "width": 1100,
  "height": 620,
  "motion": "build",
  "fonts": { "display": "lazenby-computer-smooth" },
  "groups": [],
  "nodes": [],
  "edges": [],
  "annotations": [],
  "legend": {}
}
```

| Field | Type | Notes |
|---|---|---|
| `title` | string | required for a meaningful document |
| `description` | string | required for accessibility |
| `lang` | string | HTML language, default `en` |
| `width` / `height` | number | canvas and viewBox |
| `motion` | string or object | optional; `"build"` animates the whole diagram |
| `nodes` | array | required |
| `edges` | array | references node IDs |
| `groups` | array | dashed boundaries behind nodes |
| `annotations` | array | free text |
| `legend` | object | connector legend |

## Nodes

```json
{
  "id": "core",
  "label": "Core API",
  "subtitle": "Node.js",
  "type": "service",
  "x": 440,
  "y": 305,
  "width": 220,
  "height": 80,
  "accent": true,
  "icon": "box",
  "kind": "service",
  "technology": "Node.js",
  "status": "active",
  "tag": "v2"
}
```

- `id` must be unique and stable.
- `label` is visible text; it is escaped.
- `type`: `rect` (default), `decision`, `event`, `database`, `hexagon`, `service`, `person`, `metric`, `entity`, any shape id from the catalogue, `window`, `terminal`, `table`.
- `x` / `y` are the top-left corner.
- `width` / `height` default to 180 × 64.
- `accent` adds a lime border and inset bar.
- `icon` must be a name from `src/svg/icons.js`; the validator rejects unknown names.
- `fields` (entity nodes): each row is a name string or `{ name, type, key }`.
- `rows` (table nodes): `[key, value]` pairs or `{ key, value, accent }`.
- `os` (window and terminal nodes): `macos` or `windows`.
- `lines`, `typing`, `speed`, `prompt` (terminal nodes): see `references/windows.md`.
- `direction` (block-arrow nodes): `right`, `left`, `up`, `down`, `both`. `side` (bracket nodes): `left`, `right`.
- `animate`: `"reveal"` for a one-shot entrance; `delay` in seconds.
- `status`: `active`, `warning`, `error` (service nodes).
- `kind`: `api`, `worker`, `gateway`, `queue`, `auth`, `cache`, `database`, `monitoring`, `service` (service icon defaults).

### Node types

| Type | Shape | Use |
|---|---|---|
| `rect` | rounded rectangle | processes, modules, generic nodes |
| `decision` | diamond | conditions and branches |
| `event` | circle | start/end/milestone |
| `database` | cylinder | data stores |
| `hexagon` | hexagon | external or specialized systems |
| `service` | card + icon + technology | architecture services |
| `person` | avatar/icon + name + role | people |
| `metric` | KPI card | dashboards |
| `entity` | table card with field rows | entity relationship diagrams |
| `parallelogram`, `trapezoid`, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium`, `delay`, `off-page`, `merge`, `octagon`, `step`, `block-arrow` | flow shapes | flowcharts; meanings in `references/shapes-and-tables.md` |
| `cloud`, `queue`, `card` | system shapes | external networks, streams, records |
| `note`, `callout`, `bracket` | annotation shapes | caveats and spans; do not connect them |
| `actor` | stick figure | people outside the hierarchy |
| `window` | macOS or Windows frame | a screen; list it before the nodes inside it |
| `terminal` | window with prompt lines | commands and output, optionally typed |
| `table` | key-value sheet | properties of one node or service |

Connectors end on the outline of slanted and curved shapes (`parallelogram`, `trapezoid`, `manual-input`, `document`, `step`, `merge`, `callout`), not on the bounding box.

### Entity nodes

```json
{
  "id": "order", "type": "entity", "label": "ORDER",
  "x": 480, "y": 170, "width": 300, "height": 250, "accent": true,
  "fields": [
    { "name": "id", "type": "uuid", "key": "PK" },
    { "name": "customer_id", "type": "uuid", "key": "FK" },
    "status"
  ]
}
```

- Rows are 18 px under a 34 px header; size the node as `height ≈ 46 + 18 × fields`. Rows that do not fit collapse into `+N more`.
- `key` is a short badge (`PK`, `FK`, `UK`); `type` is right-aligned metadata.
- Express cardinality on the edge: `"arrow": { "start": "bar", "end": "crowfoot" }` reads one-to-many. `circle` is zero or optional, `diamond` is composition.
- Never invent fields, keys or relationships; mark sample schemas as illustrative.

## Edges

```json
{
  "from": "core",
  "to": "db",
  "label": "SQL",
  "fromPort": "bottom",
  "toPort": "top",
  "accent": false,
  "dashed": false,
  "arrow": true,
  "animate": "flow",
  "points": [[485, 516], [485, 560], [225, 560], [225, 642]]
}
```

- `from` / `to` must reference known node IDs.
- `label` is placed on the longest segment with a canvas halo.
- `fromPort` / `toPort`: `auto` (default), `top`, `right`, `bottom`, `left`.
- `accent`: lime, 2 px.
- `dashed`: `5 5` dash.
- `arrow`: `true` (default triangle), `false` for undirected links, a shape string, `{ shape, at }`, or `{ start, end }` for different heads at each end.
- `animate`: `flow`, `draw`, `dash`, `node`, `pulse` or `travel`. Optional; see `connectors.md` for when motion is justified.
- `delay` / `duration`: seconds, for an animated edge.
- `points`: explicit orthogonal polyline; bypasses routing.
- `color`: explicit CSS colour or token.

### Routing algorithm

1. Compare node-centre deltas.
2. Choose the dominant axis.
3. Select the matching port on each node.
4. Build a Z-route through the midpoint.
5. Draw the edge before nodes.

The route never enters a node interior. Use explicit ports when the automatic choice conflicts with reading order.

## Motion

```json
{ "motion": "build" }
{ "motion": { "preset": "build", "step": 0.5, "start": 0.2 } }
```

`build` reveals nodes level by level, starting from nodes with no incoming edges, and draws each edge after its source appears. `step` is the time between levels and `start` the initial delay, both in seconds.

- An edge with its own `animate` keeps that motion; `"animate": false` keeps it static.
- A node `delay` overrides its computed time.
- Without `motion`, the diagram is static unless a node or edge sets `animate`.
- The output is complete and correct with motion disabled; all motion stops under `prefers-reduced-motion`.

Use it for org charts, flows and architecture maps shown in a browser. Do not use it for entity relationship diagrams.

## Groups

```json
{ "x": 60, "y": 190, "width": 1160, "height": 150,
  "label": "APPLICATION SERVICES", "accent": true }
```

Groups render as dashed boundaries with a label tab. They sit behind edges and nodes. Do not nest groups more than one level.

## Annotations and legends

```json
"annotations": [
  { "x": 72, "y": 760, "text": "Values are illustrative.",
    "size": 10, "mono": true, "accent": false }
],
"legend": {
  "x": 72,
  "y": 760,
  "direction": "horizontal",
  "items": [
    { "label": "PRIMARY PATH", "color": "var(--dt-accent)" },
    { "label": "ASYNC", "color": "var(--dt-line)", "dash": "5 5" }
  ]
}
```

## Interactive fields

Optional, read by `--interactive` and ignored by the static outputs. The `dark-technical-interactive` skill has the writing and presentation rules.

| Field | On | Meaning |
|---|---|---|
| `info` | node, edge, group | text shown on hover and in the details panel |
| `details` | node | facts as `[key, value]` pairs or `{ key, value }` objects |
| `href` | node | link in the panel; must start with `http:`, `https:`, `mailto:` or `#` |
| `slides` | diagram | `{ title, notes, focus }`; `title` is required, `focus` lists existing node ids |
| `presentation` | diagram | `{ progressive, loop, autoplay }`; `autoplay` is seconds per slide, 2 or more |

`layoutTree(spec)` in `src/generator/layout.js` is the one layout helper: it reads the edges as parent-to-child links and returns the specification with a centred top-down tree. Call it on purpose, for hierarchies; the generator never moves nodes on its own.

## Validation

`validateSpec(spec)` in `src/generator/validate.js` returns `{ ok, errors }`; each error names the path of the problem. It checks:

- a non-empty title and a non-empty `nodes[]`;
- unique node IDs and required labels;
- known values for `type`, `kind`, `status`, ports, anchors and `animate`;
- icon names that exist in the registry;
- every edge references known nodes;
- valid `arrow` forms, `points`, `fields`, groups, annotations and legend;
- interactive fields: `info`, `details`, `href`, `slides` (title and known focus ids) and `presentation`.

The CLI runs it before rendering. `npm run validate` runs it on every example, renders each spec, and confirms all showcases exist and are valid SVG.

Add `"$schema": "../schema/diagram.schema.json"` to a spec for editor completion. The schema mirrors the runtime rules but cannot check cross-references such as duplicate IDs or unknown edge targets; always run the validator.

## Programmatic API

```js
import { renderDiagram, renderHtml, routeEdge } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";

const { ok, errors } = validateSpec(spec);
const svg = renderDiagram(spec);
const html = renderHtml(spec);
const points = routeEdge(fromNode, toNode, { fromPort: "right", toPort: "left" });
```

## Fonts

`fonts` chooses a catalogue face per role: `display`, `tech`, `sans`, `body`, `mono`. Ids come from `src/svg/fonts.js`: `chakra-petch`, `lazenby-computer-smooth`, `lazenby-computer-liquid`, and the local-only `terminator-real-nfi`, `tourner`, `futuristic-armour`.

- The CLI embeds Chakra Petch, every face the spec asks for, and the tech face when the diagram uses it.
- A local-only face is embedded only if its file is in `assets/fonts/local/`. The CLI then warns that the output contains a font that must not be redistributed. If the file is missing it warns and falls back.
- The three local faces have no ñ or accented vowels. The CLI warns when the title needs them.
- `renderDiagram(spec)` alone embeds nothing; pass `{ fontFace: embedFonts(ids).css }` from `src/generator/fonts.js`.

## Limits

- No automatic layout, collision detection, or text measurement.
- Icons must be in the registry.
- The renderer is lenient (it skips edges to unknown nodes); validate specs before rendering.
- Text wrapping uses an approximate character budget; verify long labels.
- The generator does not fetch fonts or external assets.
- HTML output embeds all CSS and SVG; it does not autoload images.

## Extending

To add a node type:

1. Add a renderer in `src/generator/render.js` (`nodeMarkup`).
2. Reuse a primitive from `src/svg/`.
3. Add the type to `nodeTypes` in `src/generator/validate.js` and to `schema/diagram.schema.json`.
4. Add a test to `tests/components.test.js` or `tests/catalog.test.js`.
5. Document it here and in `docs/generator.md`.
6. Run `npm run check`.
