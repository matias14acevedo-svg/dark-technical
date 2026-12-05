# SVG component library

Import from `src/svg/index.js` for the public API, or from a domain module for a smaller surface. Every function returns SVG markup; compose fragments and wrap them with a document helper.

```js
import { svg, rect, connector, icon, theme } from "./src/svg/index.js";

const content = `
  ${rect(80, 180, 220, 80, "API gateway", { icon: "network", accent: true })}
  ${rect(440, 180, 220, 80, "Core service", { icon: "box" })}
  ${connector([[300, 220], [440, 220]], { color: theme.accent, width: 2, label: "ROUTE" })}
`;

const output = svg(content, { width: 960, height: 540, title: "Request path" });
```

## Core primitives — `components.js`

| Function | Returns | Notes |
|---|---|---|
| `svg(content, options)` | document | accessible wrapper, tokens, markers, unique IDs |
| `rect(x, y, w, h, label, options)` | fragment | card/node; supports icon, subtitle, accent, tag, dash |
| `decision(cx, cy, w, h, label, options)` | fragment | diamond |
| `event(cx, cy, r, label, options)` | fragment | circle/terminator |
| `database(x, y, w, h, label, options)` | fragment | cylinder |
| `hexagon(cx, cy, w, h, label, options)` | fragment | external/specialized node |
| `entity(x, y, w, h, label, options)` | fragment | table card with field rows for ER diagrams |
| `connector(points, options)` | fragment | orthogonal polyline, label, dash, arrow |
| `group(x, y, w, h, label, options)` | fragment | dashed boundary with label tab |
| `panel(x, y, w, h, title, options)` | fragment | panel with icon/subtitle and rule |
| `text(x, y, label, options)` | fragment | escaped text, optional halo |
| `textBlock(x, y, lines, options)` | fragment | multi-line text |
| `eyebrow(x, y, label, options)` | fragment | 10 px mono uppercase |
| `heading(x, y, label, options)` | fragment | display heading; `face: "display"` for Chakra Petch, `face: "tech"` for Lazenby Computer |
| `tag(x, y, label, options)` | fragment | pill with status dot |
| `legendItem(x, y, options)` | fragment | line/arrow legend sample |
| `reveal(content, options)` | fragment | one-shot entrance for a node, card or group |
| `motionTiming(options)` | string | inline `animation-duration` / `animation-delay` value |
| `connectorMotions` / `nodeMotions` | arrays | motion catalogues |
| `arrowheadShapes` / `arrowheadCatalog` | arrays | eighteen heads; the catalogue adds `label`, `meaning` and `family` |
| `palette` / `paletteDistribution` | array / object | the eight named colours of the main palette and their shares |
| `theme` | object | token name map |

### `svg()` options

| Option | Default | Notes |
|---|---|---|
| `width` / `height` | 960 / 540 | document size |
| `title` | "GreenSystems diagram" | accessible title |
| `description` | system description | accessible description |
| `background` | canvas token | fill; use `"transparent"` for overlays |
| `idPrefix` | `"dt"` | unique ID seed |
| `className` | null | CSS class on `<svg>` |
| `fontFace` | `""` | extra CSS appended to the document style; pass a data-URI `@font-face` for self-contained display type |
| `fonts` | null | `{ display, tech, sans, body, mono }` with ids from the font catalogue; overrides the role's CSS variable for this document |

`svg()` scopes marker IDs per document, so multiple inline SVGs do not collide. The showcase and brand builders embed Chakra Petch 600 this way, so SVGs consumed as `<img>` keep their display typography.

### `rect()` options

`radius`, `fill`, `stroke`, `accent`, `subtitle`, `icon`, `iconSize`, `labelSize`, `subtitleSize`, `dash`, `tag`.

### `entity()` options

`fields`, `accent`, `fill`, `stroke`, `headerHeight`. Each field is a name string or `{ name, type, key }`; `key` renders as a small badge (`PK`, `FK`) and `type` is right-aligned. Rows are 18 px tall, and rows that do not fit collapse into a `+N more` line.

```js
entity(620, 240, 340, 190, "ORDER", {
  accent: true,
  fields: [
    { name: "id", type: "uuid", key: "PK" },
    { name: "customer_id", type: "uuid", key: "FK" },
    { name: "total", type: "decimal" },
  ],
});

connector([[440, 335], [620, 335]], { label: "places", arrow: { start: "bar", end: "crowfoot" } });
```

### `connector()` options

`label`, `color`, `dash`, `arrow`, `width`, `labelPosition`, `animate`, `nodes`, `nodeRadius`, `duration`, `delay`. `labelPosition` accepts `{ x, y, dx, dy, anchor }`.

`arrow` accepts:

- `true` or `false` for the default triangle at the end, or no arrowhead.
- A shape string from the catalogue below.
- `{ shape, at }` where `at` is `"start"`, `"end"`, `"both"` or `"none"`.
- `{ start, end }` for different heads at each end. Each value can be a shape, `true`, `false` or `null`.

| Family | Shapes | Use |
|---|---|---|
| Direction | `triangle`, `open`, `chevron`, `double`, `harpoon`, `cross` | how something moves; `cross` is a blocked path |
| Structure | `diamond`, `diamond-open`, `triangle-open`, `circle-open`, `square` | composition, aggregation, inheritance, interface, fixed endpoint |
| Cardinality | `bar`, `circle`, `crowfoot`, `one-only`, `zero-one`, `one-many`, `zero-many` | entity relationships; the compound heads state both limits |

Hollow heads are filled with the canvas colour. Compound heads are wider than the others and need about 20 px of free connector before the node.

For backward compatibility, `arrow` also accepts a tone string (`"accent"`, `"muted"`, `"danger"`, `"warning"`, `"info"`) to draw a triangle in that colour.

```js
connector([[120, 180], [320, 180]], {
  color: theme.accent,
  width: 2,
  arrow: { start: "circle", end: "crowfoot" },
  animate: "travel",
});
```

`animate` accepts `"flow"` (directional pulse), `"draw"` (line draws in and holds), `"dash"` (marching dashes), `"node"` (sequential node pulses), `"pulse"` (active-path breathing) or `"travel"` (a packet moving along the route). Set `nodes: true` to mark every point with a dot; `"node"` enables dots automatically. Motion CSS is included in `svg()` documents and stops under `prefers-reduced-motion`. `svg()` emits only the markers the document references, including start markers and the `warning` and `info` tones. See the [connector board](../gallery/index.html#connectors) and [arrowhead catalog](../gallery/index.html#arrows).

`duration` and `delay` are in seconds and apply to any animated connector. With `"draw"`, the arrowheads and the label appear when the stroke arrives.

### `reveal()` options

`delay`, `order`, `step`, `duration`. `reveal()` wraps a fragment in a 0.6 s fade with an 8 px rise that plays once and holds. The start time is `delay + order × step` (step defaults to 0.12 s), so siblings can enter in sequence:

```js
reveal(personCard(430, 65, { name: "Chief Technology Officer" }), { delay: 0.2 });
teams.map((team, index) => reveal(teamCard(team.x, 255, team), { delay: 1.5, order: index }));
```

## Shapes — `shapes.js`

`shape(id, x, y, w, h, label, options)` draws any catalogue shape in its bounding box. Each id also has a named function with the same arguments.

| Family | Ids |
|---|---|
| Flow | `parallelogram`, `trapezoid`, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium`, `delay`, `off-page`, `merge`, `octagon`, `step`, `block-arrow` |
| System | `cloud`, `queue`, `card` |
| Annotation | `note`, `callout`, `bracket` |
| People | `actor` |

Options: `accent`, `subtitle`, `fill`, `stroke`, `dash`, `size`. `step` takes `first`, `block-arrow` takes `direction` (`right`, `left`, `up`, `down`, `both`) and `bracket` takes `side`. `shapeCatalog` lists each shape with its label, meaning and family; `shapeIds` and `shapeDirections` are the plain lists. Meanings and rules are in the skill's [shapes and tables reference](../.agents/skills/greensystems/references/shapes-and-tables.md).

```js
shape("document", 120, 80, 180, 72, "Approval record");
shape("block-arrow", 120, 200, 160, 60, "Migrate", { direction: "left" });
```

## Tables — `tables.js`

| Function | Notes |
|---|---|
| `matrixTable(x, y, options)` | comparison matrix; `columns`, `rows: [{ label, cells }]`, `highlight`, `corner`. A cell is `true`, `false`, `"partial"` or a short string |
| `raciMatrix(x, y, options)` | `roles`, `tasks: [{ label, assign }]`, `legend`. The accountable role is the lime chip |
| `keyValueTable(x, y, rows, options)` | `[key, value]` pairs or `{ key, value, accent }`; optional `title` |
| `rosterTable(x, y, people, options)` | avatar, name and the chosen `columns`; `lead` and `status` per person |
| `tableHeight(rows, options)` | height in px before rendering, for layout |
| `raciRoles` | `R`, `A`, `C`, `I` with their labels |

All tables share `width`, `rowHeight`, `headerHeight` and `accent`. `dataTable()` in `charts.js` remains for compact numeric tables beside a chart.

## Windows and terminals — `windows.js`

| Function | Notes |
|---|---|
| `windowFrame(x, y, w, h, options)` | macOS or Windows chrome; `os`, `title`, `icon`, `content`, `active`, `accent`, `titleFace` |
| `windowContentBox(x, y, w, h, options)` | the area below the title bar, for laying out content |
| `terminal(x, y, w, h, options)` | a window with prompt lines; `lines`, `prompt`, `fontSize`, `cursor`, `typing`, `speed`, `delay`, `pause` |
| `terminalDuration(w, h, options)` | seconds a typing terminal needs; use it as the `delay` of the next one |
| `windowSystems` / `terminalTones` | `macos`, `windows` / `output`, `strong`, `muted`, `accent` |

A line is a string, `{ text, tone }`, `{ command, prompt }` or `{ banner }`. With `typing: true` every command types at `speed` characters per second and its output appears when the command is complete. The animation is CSS inside the SVG, plays once and stops under `prefers-reduced-motion`; without it the terminal is static.

```js
terminal(60, 120, 520, 230, {
  os: "windows",
  title: "Windows PowerShell",
  typing: true,
  lines: [{ command: "npm run check" }, { text: "✓ all checks passed", tone: "accent" }],
});
```

## Fonts — `fonts.js`

| Export | Notes |
|---|---|
| `fontCatalog` / `fontIds` | every known face with `role`, `license`, `bundled`, `accents` and its file |
| `getFont(id)` | one catalogue entry |
| `fontStack(id, role)` | a CSS `font-family` value: the face followed by the role's fallbacks |
| `fontFaceRule(id, source)` | an `@font-face` rule for a URL or data URI |
| `fontVariables(fonts)` | CSS variable overrides for a `{ role: id }` map; used by `svg({ fonts })` |
| `fontCovers(id, text)` | false when the face lacks accented characters the text needs |

`src/generator/fonts.js` adds the Node side: `embedFonts(ids)` returns `{ css, embedded, missing }` with base64 `@font-face` rules, and `availableFonts()` lists the faces whose files are on disk. Faces marked `bundled: false` live in `assets/fonts/local/` and are never embedded in committed files.

## Icons — `icons.js`

| Function | Returns | Notes |
|---|---|---|
| `icon(name, options)` | fragment | positioned, scaled, accessible |
| `iconInline(name, options)` | `<svg>` element | HTML-safe inline icon |
| `iconTile(x, y, options)` | fragment | rounded tile + icon |
| `iconBadge(cx, cy, r, options)` | fragment | circular badge + icon |
| `iconSvg(name, options)` | document | standalone icon file |
| `iconSpriteSvg(options)` | document | `<symbol>` sprite |
| `findIcons(query, category)` | string[] | search names, labels, keywords |
| `iconNames` / `iconCount` | array / number | registry |
| `iconCategories` | array | id, label, description |
| `iconRegistry` | object | metadata and body |

163 icons in 13 categories. See [icons](icons.md).

## Illustrations — `illustrations.js`

| Function | Returns | Notes |
|---|---|---|
| `illustration(name, x, y, w, h, options)` | fragment | scaled into the box with its proportions; `accent`, `title`, `text` (written on the drawing's slot), `draw`, `live`, `delay`, `duration`, `ports` (port numbers to light in lime on a switch, router, PoE injector or wall jack; they blink with `live`) |
| `findIllustrations(query)` | string[] | search names, labels, keywords |
| `illustrationNames` / `illustrationsIn(category)` | string[] | registry order |
| `illustrationCategories` | array | computers, components, network, data, energy, security, people, media, tools, apps, tiles |
| `illustrationsWithText` / `illustrationsWithMotion` | string[] | drawings that take text / have moving parts |
| `illustrationsWithPorts` / `illustrationPorts(name)` | string[] / object | drawings with numbered RJ45 ports / `{ count, rows, columns }` (two-row switches put odd ports on top) |
| `artMotions` / `artMotionStyles` | string[] / CSS | spin, slow, turn, blink, pulse, float, sweep, charge, wink (eyes), wiggle, scan |
| `illustrationRegistry` | object | label, keywords, grid size, body, text slot |

150 line illustrations of hardware, networks, servers, data and code, buildings and energy, security and errors, people, photos, video and music, tools and vehicles, office apps and app icons. Strokes keep the same width at any size. Inside an art, no class is the main white line, `s` silver, `g` fine grey detail, `a` a lime line, `f` a lime fill and `n` an invisible pivot; `<g class="m-…">` marks a moving part and `<!--d-->…<!--/d-->` decoration that gives way to text. No brand or product logos: the make, model or app name goes in the text (office apps take it in their title bar, the code file takes the language).

Browse them moving in the [illustration explorer](../gallery/illustrations.html): search, groups, text on the drawing, line tracing, and copy of the SVG or the diagram node.

## Charts — `charts.js`

| Function | Notes |
|---|---|
| `lineChart(x, y, w, h, series, options)` | one or more series, optional area/points |
| `areaChart(...)` | line chart with area fill |
| `barChart(x, y, values, options)` | zero-baseline bars; labels and values |
| `histogram(x, y, values, options)` | bins + optional normal overlay |
| `distributionChart(x, y, options)` | standard normal curve, sigma bands |
| `donutChart(cx, cy, r, segments, options)` | track, segments, centre label |
| `progressBar(x, y, width, value, options)` | capacity/completion |
| `legend(x, y, items, options)` | horizontal/vertical legend |
| `dataTable(x, y, headers, rows, options)` | compact table |
| `chartFrame(x, y, w, h, options)` | plot rectangle + grid |
| `chartTitle(x, y, title, options)` | title + rule |
| `chartPalette` | default series colours |

## Org chart — `org-chart.js`

- `personCard(x, y, options)` — name, role, initials/icon, status.
- `teamCard(x, y, options)` — team, owner, member summary, caption.
- `hierarchyConnector(parentX, parentY, childCenters, childY, options)` — trunk and branches. Options: `color`, `trunkY`, `arrow`, `animate`, `duration`, `delay`. `animate` accepts every connector motion (`true` means `"draw"`), always running from the parent towards the children: `"draw"` grows the tree once, and `"flow"` or `"travel"` send one signal that splits at the bus.
- `avatarDots(cx, cy, radius, options)` — dotted avatar.
- `orgChart(content, options)` — document wrapper.

## Flowchart — `flowchart.js`

- `processStep(x, y, label, options)` — process node with number, icon, subtitle, tag.
- `decisionNode(cx, cy, label, options)` — diamond with optional subtitle.
- `terminator(cx, cy, label, options)` — start/end event, optional icon.
- `swimlane(x, y, width, height, label, options)` — lane with tab and icon.
- `flowConnector(points, options)` — connector alias.
- `branchLabel(x, y, label, options)` — uppercase branch label with halo.
- `flowchart(content, options)` — document wrapper.

## Architecture — `architecture.js`

- `serviceNode(x, y, options)` — name, technology, kind, icon, status.
- `dataStore(x, y, options)` — database + technology.
- `externalSystem(cx, cy, options)` — hexagon + external tag.
- `architectureBoundary(x, y, width, height, label, options)` — dashed boundary.
- `architectureLink(points, options)` — connector alias.
- `architecture(content, options)` — document wrapper.

## Dashboard — `dashboard.js`

- `metricCard(x, y, options)` — label, value, unit, delta, trend, icon.
- `statusBadge(x, y, label, options)` — healthy/warning/critical/neutral.
- `sparkline(x, y, values, options)` — compact trend.
- `dashboardPanel(x, y, width, height, title, options)` — panel.
- `rankedList(x, y, items, options)` — compact comparison list.
- `dashboard(content, options)` — document wrapper.
- `barChart` is re-exported from `charts.js` for v1.1 compatibility.

## Brand — `brand.js`

- `brandLogo(x, y, width, options)` — the GreenSystems logo as paths: outlined GREEN and its frame in the accent, SYSTEMS in the text colour; `brandLogoHeight(width)` gives its height.
- `brandMark(x, y, size, options)` — the logo’s G inside corner brackets, for favicons and narrow places.
- `wordmark(x, y, options)` — the logo sized like a line of `size` px text, `y` on its baseline.
- `brandLockup(x, y, options)` — logo + tagline.
- `cornerBrackets(x, y, width, height, options)` — poster corners.
- `brandBoard(options)` — the eight palette swatches, icons, type specimen.

## Utilities — `utils.js`

`escapeXml`, `esc`, `attrs`, `clamp`, `toNumber`, `compact`, `wrapText`, `estimateTextWidth`, `uniquePrefix`.

## Escaping and safety

`text()`, `rect()`, and all domain labels escape XML. When composing raw markup, pass user content through `escapeXml()` before interpolation. Never inject unescaped HTML into `<title>`/`<desc>`.

## Composition rules

- Draw connectors before nodes.
- Keep one `<defs>` block per document (handled by `svg()`).
- Use unique IDs per inline SVG (`svg()` handles this).
- Align to the grid; avoid fractional coordinates.
- Use tokens, not hex values, inside composed SVG.
- Add a test for every new component and every new option that changes structure.
