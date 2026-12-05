---
name: greensystems
description: Create consistent dark, high-contrast technical diagrams, organizational charts, workflows, architecture maps, entity relationship diagrams, tables and RACI matrices, macOS and Windows window mockups with typing terminals, statistical charts, infographics, dashboards and text-led slides or posts with coloured words and appearing text, static or animated, in any size or in 1:1, 16:9, 9:16, 3:4 and 4:5, with the GreenSystems design system.
---

# GreenSystems

Use this skill for technical diagrams, workflows, organizational charts, system architecture, entity relationship diagrams, process maps, comparison and RACI tables, window and terminal mockups, statistical charts, technical infographics, and dashboards. The output should feel engineered: dark canvas, thin silver linework, one electric lime accent, precise spacing, and labels that survive scrutiny.

## Design intent

Make the structure obvious before making it beautiful. Every line must mean a relationship; every accent must mean emphasis. Use lime for the active path, a critical value, a selected state, or a single semantic signal — never as general decoration.

The system is deliberately restrained:

- Near-black canvas, graphite cards, silver linework, white text.
- Eight colours in the main palette, with one accent family: electric lime. Status colours are an extension, allowed only for real status.
- Outline icons with a single lime detail.
- Orthogonal connectors, explicit labels, readable type.
- No gradients, glows, drop shadows, 3D bevels, stock photos, or emoji.
- Never invent facts, reporting lines, metrics, or process steps.

## Source of truth

| Asset | Path |
|---|---|
| Tokens (JSON) | `assets/tokens/tokens.json` |
| Tokens (CSS) | `assets/css/tokens.css` |
| Core primitives | `src/svg/components.js` |
| Icon system | `src/svg/icons.js` |
| Shape catalogue | `src/svg/shapes.js` |
| Tables | `src/svg/tables.js` |
| Windows and terminals | `src/svg/windows.js` |
| Font catalogue | `src/svg/fonts.js`, `src/generator/fonts.js`, `assets/fonts/` |
| Statistical charts | `src/svg/charts.js` |
| Domain modules | `src/svg/org-chart.js`, `flowchart.js`, `architecture.js`, `dashboard.js` |
| Brand assets | `src/svg/brand.js` (`brandLogo`, `brandMark`), `src/svg/logo.js` (the logo paths), `assets/brand/` (`logo.svg`, `logo-mark.svg`, favicon, lockup, social preview) |
| Generator | `src/generator/render.js`, `tools/dt-generate.js` |
| Spec validation | `src/generator/validate.js`, `schema/diagram.schema.json` |
| Interactive export | `src/generator/interactive.js`, `src/interactive/` (see the `greensystems-interactive` skill) |
| Tree layout | `src/generator/layout.js` |
| Reference editor | `editor/`, `src/editor/model.js` (see the `greensystems-editor` skill) |
| Showcases | `examples/*.svg`, `examples/*.json` |
| Gallery | `gallery/index.html`, `gallery/icons.html`, `gallery/illustrations.html` |
| Tests | `tests/components.test.js`, `tests/catalog.test.js`, `tests/interactive.test.js` |
| Detailed guidance | `references/` |
| Structural templates | `templates/` (this skill) |

## Visual system

### Colour

The main palette has eight colours. Build with these first; `palette` in `src/svg/components.js` exports them.

| Name | Token | Hex | Role |
|---|---|---|---|
| Carbon Black | `canvas` | `#101214` | main background |
| Graphite | `surface` | `#171A1C` | surfaces, cards, panels |
| Dark Steel | `surfaceRaised` | `#252A2D` | grids, dividers, icon tiles |
| Technical Grey | `line` | `#62696D` | secondary lines, grouping |
| Silver | `lineStrong` | `#C7CCCE` | main outlines, secondary text |
| Technical White | `text` | `#F3F5F5` | main text |
| Electric Lime | `accent` | `#B9F21D` | actions, states, active connections, relevant data |
| Lime Dark | `accentSecondary` | `#8DBB18` | secondary accent |

Outside the main palette, and never a first choice:

| Token | Hex | Use |
|---|---|---|
| `textMuted` | `#92999D` | derived tint for small metadata in existing components |
| `lineSubtle` | `#303639` | derived tint for HTML panel borders |
| `danger` / `warning` / `info` | `#FF6B6B` / `#F4C95D` / `#75B9E7` | real error, warning and informational states only |

Palette rules: lime must not dominate; white is reserved for important information; grey draws structure and secondary elements; green marks actions, states, active connections and relevant data; no multicolour gradients. Shapes, tables, windows and terminals use the eight main colours only.

Target roughly 65% dark background, 20% white and silver, 8% dark grey, 7% lime. Contrast is mandatory: body text on canvas is `#F3F5F5` or `#92999D`, never mid-grey on mid-grey. Never encode status with colour alone; pair it with a label, icon, or shape.

### Typography

- Brand: **GreenSystems** (the logo's letters as a typeface, self-hosted, PolyForm Noncommercial 1.0.0), solid like SYSTEMS (`font: "brand"`) and outlined like GREEN (`font: "brandOutline"`). Lowercase are small capitals. For the product name, covers and short titles; the outline cut for one large word. See `references/typography.md`.
- Display: **Chakra Petch** (self-hosted, OFL 1.1), fallback **Space Grotesk**. Use for large titles, section numbers and KPI values, never body copy.
- Tech: **Lazenby Computer** Smooth and Liquid (self-hosted, CC BY-SA 4.0). A caps-only computer face for window titles, terminal banners, HUD labels and numerals. Use it at 13 px or larger, for a few words, never for sentences. `heading(x, y, label, { face: "tech" })`.
- Interface: **Space Grotesk** for section headings, card titles and controls.
- Body: **Inter** (fallback `Segoe UI`, Arial).
- Metadata: **IBM Plex Mono** (fallback Consolas) for eyebrows, legends, units, IDs, and footnotes.
- Eyebrows: 10 px mono, uppercase, `letter-spacing: 0.16em`.
- Body: 11–15 px; titles 20–44 px; display 44–108 px.
- Keep labels editable text. Never convert text to paths.
- Use sentence case for labels and uppercase only for short metadata.

**Fonts and licences:** only faces whose licence allows redistribution live in `assets/fonts/`, each next to its licence file. Lazenby Computer is CC BY-SA 4.0: an SVG that embeds it carries the font, so credit “Lazenby Computer by Andrew Young” when you publish one. Faces the user is allowed to use but not to redistribute go in `assets/fonts/local/`, which git ignores; they are registered in `src/svg/fonts.js` with `bundled: false` and are never embedded in committed files. Three local faces are registered: `terminator-real-nfi`, `tourner` and `futuristic-armour`. None has ñ or accented vowels, so use them for unaccented uppercase titles only. Select a face per document with `svg(content, { fonts: { display: "tourner" } })` or `"fonts": { "display": "tourner" }` in a JSON spec; a missing file falls back to the bundled face. Details are in `references/typography.md`.

**Chakra Petch licensing:** Chakra Petch is an angular technical sans by Cadson Demak, licensed under the SIL Open Font License 1.1. Files live in `assets/fonts/chakra-petch/` with `OFL.txt`; keep that notice when redistributing. Neurona, the commercial face that inspired the original direction, is not bundled or required; do not add its files without a license.

### Geometry

- Base spacing unit: 4 px. Use 8/12/16/24/32/48 for real layout.
- Cards: 8–10 px radius. Panels: 12–16 px. Icon tiles: 8 px. Pills: fully rounded.
- Outline: 1.5 px default, 2 px for active paths, 1 px for grid and separators.
- Icons: 24 × 24 grid, 1.6 px stroke, rounded caps and joins.
- Connectors: orthogonal, 90° bends, rounded joins. Leave and enter node boundaries; never route through a node centre.
- Arrowheads: small filled triangles by default. The catalogue has eighteen heads in three families — direction (`open`, `chevron`, `double`, `harpoon`, `cross`), structure (`diamond`, `diamond-open`, `triangle-open`, `circle-open`, `square`) and cardinality (`bar`, `circle`, `crowfoot`, `one-only`, `zero-one`, `one-many`, `zero-many`). Use one only when the relationship calls for it, and match the connector colour.
- Reading direction: left-to-right for flows, top-to-bottom for hierarchy. State direction in the caption when it is not obvious.

### Iconography

Use icons from `src/svg/icons.js` only. They come in 13 categories and two tones: `accent` (default, one lime detail) and `mono` (all white). Use icons at 16–32 px, inside a tile when part of a card header. Do not mix icon families, add emoji, or use an icon as the only label for an action.

```js
import { icon, iconInline, iconTile, iconSvg } from "./src/svg/icons.js";
icon("database", { x: 24, y: 24, size: 24 }); // fragment inside an SVG
iconInline("database", { size: 24 }); // complete <svg> for HTML
iconTile(24, 24, { name: "database", size: 40 });
iconSvg("database"); // standalone accessible SVG
```

### Shapes

Twenty shapes extend the rectangle, diamond, circle, cylinder and hexagon. Each has one meaning; do not reuse a shape for something else. Render any of them with `shape(id, x, y, width, height, label, options)`, or use the id as a node `type` in a JSON spec.

| Family | Shapes |
|---|---|
| Flow | `parallelogram` data in/out, `trapezoid` manual operation, `manual-input`, `document`, `multi-document`, `subprocess`, `stadium` start/end, `delay`, `off-page`, `merge`, `octagon` stop, `step` phase, `block-arrow` |
| System | `cloud` external network, `queue` queue or stream, `card` record |
| Annotation | `note`, `callout`, `bracket` |
| People | `actor` a person or role outside the hierarchy |

### Tables

Use a table when the reader needs facts a diagram cannot carry. All four are in `src/svg/tables.js`.

| Table | Use | Lime marks |
|---|---|---|
| `matrixTable` | compare options across capabilities | the recommended column and each check |
| `raciMatrix` | who is Responsible, Accountable, Consulted, Informed | the single Accountable role in each row |
| `keyValueTable` | properties of one node, service or role | one highlighted value |
| `rosterTable` | the people behind an org chart | team leads and active status |

A RACI row has exactly one A. Never guess an assignment: an empty cell is better than an invented one.

### Windows and terminals

`windowFrame()` draws a macOS or Windows window around any content; `terminal()` fills one with prompt lines. Chrome uses the main palette: window buttons are grey, lime marks the active window, and there are no operating-system logos or red, yellow and green buttons.

```js
import { terminal, windowFrame, windowContentBox } from "./src/svg/index.js";

terminal(60, 120, 520, 230, {
  os: "macos",                       // or "windows"
  title: "zsh — project",
  typing: true,                      // opt-in: types each command once
  lines: [
    { banner: "DEPLOY" },            // two-row title in the tech face
    { command: "npm run check" },    // prompt + command
    "plain output",
    { text: "✓ all checks passed", tone: "accent" },
  ],
});

const area = windowContentBox(60, 400, 520, 240, { os: "windows" });
windowFrame(60, 400, 520, 240, { os: "windows", title: "Org chart", icon: "org-chart", content: /* markup inside area */ "" });
```

Only show commands and output the user gave you or that you actually ran. Terminal text is evidence: never invent results. Layout, tones, typing and timing are in `references/windows.md`.

### Motion

Motion is opt-in and only for browser-rendered SVG or HTML. A static diagram is the default; animate only when the order of appearance or the direction of a flow helps the reader. Every motion stops under `prefers-reduced-motion`, and the final frame must be the complete, correct diagram.

| Need | Use | Behaviour |
|---|---|---|
| Build a structure in reading order | `reveal()` on nodes, `animate: "draw"` on connectors | plays once, then holds |
| Animate a whole JSON diagram | `"motion": "build"` in the spec | reveals by level, draws each edge after its source |
| Org chart reporting lines | `hierarchyConnector(…, { animate: "draw" })` | the tree grows from the parent |
| Commands being run | `terminal(…, { typing: true })` | types each command once, then holds |
| Direction of an active path | `animate: "flow"` or `"travel"` | loops; one per diagram |
| Live or critical path | `animate: "pulse"` | loops slowly |
| Optional or async link | `animate: "dash"` | never on the critical path |

```js
import { reveal, personCard, teamCard, hierarchyConnector } from "./src/svg/index.js";

reveal(personCard(430, 65, { name: "Chief Technology Officer", role: "Technology" }), { delay: 0.2 });
hierarchyConnector(550, 149, [225, 590], 255, { animate: "draw", delay: 0.7, duration: 0.9 });
reveal(teamCard(95, 255, { name: "Engineering" }), { delay: 1.5, order: 0 });
reveal(teamCard(460, 255, { name: "Data & AI" }), { delay: 1.5, order: 1 });
```

Parents appear before children, and a line draws after its source is visible. Keep a full build under 5 seconds, use at most two motion types in one diagram, and never animate error or rollback paths. Timing, hierarchy motion and choreography rules are in `references/connectors.md`.

### Text, geometry, charts, tables and formats

Specs can carry content blocks as nodes, so a slide, a social post or a poster is the same JSON as a diagram.

| Node type | Use | Key fields |
|---|---|---|
| `text` | headlines, paragraphs, eyebrows, quotes | `size`, `weight`, `font` (display, sans, body, mono, tech, brand, brandOutline), `color` (palette id), `align`, `valign`, `lineHeight`, `tracking`, `uppercase`, `marks`, `textMotion` |
| `ellipse`, `circle`, `square`, `triangle`, `right-triangle`, `diamond`, `pentagon`, `star`, `cross`, `ring`, `semicircle`, `line-arrow` | plain geometry | `accent`, `direction` for `line-arrow` |
| `icon` | one registry icon as a tile, badge or plain glyph | `icon`, `variant`, `caption` (show the label) |
| `illustration` | line art of hardware, networks, servers, data and code, energy, security, people, media, tools and vehicles and office apps (monitor, graphics card, switch, RJ45, database, code file, camera, headphones, safety helmet, electric car, virus, team, spreadsheet window…) | `art` (see `src/svg/illustrations.js`), `subtitle` (text on the drawing, e.g. a model name), `caption`, `accent`, `draw` (trace the lines once), `live` (moving parts loop: fans, lights, signals) |
| `image` | a logo, photo or screenshot the user supplied | `src` (base64 `data:image` URI or `https`), `label` (alternative text), `fit` (`contain`, `cover`), `border` |
| `chart` | bar, line, area, donut, progress | `chart`, `values`, `labels`, `max`, `center` |
| `data-table`, `matrix`, `raci` | grid tables | `columns`, `data`, `highlight`, `legend` (raci) |
| `roster` | a list of people | `people` (`name`, `role`, `team`, `location`, `status`, `lead`) |

**Colour and weight per word or sentence.** `marks` is a list; later marks win. A mark addresses `{ "unit": "word", "index": 3 }`, `{ "unit": "sentence", "index": 0 }` or `{ "match": "zero downtime" }`, and sets `color` (a palette id: `text`, `accent`, `accentSecondary`, `lineStrong`, `line`, `surfaceRaised`, `surface`, `canvas`) and/or `weight` (400–700). A sentence ends at `.`, `!`, `?`, `…` and at each line break.

**Text that appears.** `textMotion` is `{ "by": "word" | "sentence" | "line" | "letter", "effect": "fade" | "rise" | "ink" | "type" | "scramble" | "mask" | "marquee" | "weight" | "split", "step": 0.12, "delay": 0, "duration": 0.5 }`. Use `rise` by word for headlines, `ink` by sentence to stress a key phrase while it is read, `type` by letter for commands and quotes, `scramble` or `split` by letter for short titles, `weight` for a headline, `mask` for one big word, and `marquee` for one line of news or tags that keeps running. One text effect per slide; the final frame is the complete text, and everything stops under `prefers-reduced-motion`.

```json
{ "id": "head", "type": "text", "x": 80, "y": 120, "width": 760, "height": 140,
  "label": "Ship with zero downtime.", "size": 56, "weight": 700, "font": "display",
  "marks": [{ "match": "zero downtime", "color": "accent" }],
  "textMotion": { "by": "word", "effect": "rise" } }
```

**Formats.** `renderDiagram(spec, { format })` and `npm run generate -- spec.json --svg --format all` fit the whole spec, centred and unstretched, into 1:1 (1080×1080), 16:9 (1920×1080), 9:16 (1080×1920), 3:4 (1080×1440) or 4:5 (1080×1350). Compose for the narrowest target you need instead of relying on the fit to rescue a crowded layout.

**Custom palette.** When the user asks for other colours (a brand, a client, a light version), set `theme` on the specification instead of changing components: every colour of the drawing follows it, and nothing else on the page changes. `harmonize()` in `src/svg/theme.js` builds a legible palette from one or two colours, and `extractPalette()` reads them from an image. Never pick brand colours yourself; take them from the user or their image. See “Custom palette” in `references/generator.md`.

**Sheets.** A document can hold several independent sheets in `pages`, each with its own size, content and slides, sharing `title`, `lang`, `fonts`, `theme` and `presentation`. Use it for a deck or a multi-page report; `--svg` writes one file per sheet and `--interactive` presents them in order. See “Documents with sheets” in `references/generator.md`.

The full field list is in `references/generator.md`; `examples/content-kit.json` uses every one of these nodes.

## Workflow

1. **Extract the facts.** List entities, groups, relationships, direction, states, units, and the single most important takeaway. Ask for missing facts instead of inventing them.
2. **Choose the diagram type.** Use `references/diagram-types.md`. Prefer the simplest structure that preserves the relationships.
3. **Choose the output.** Use a standalone SVG for documents, HTML for pages, JSON + generator when the diagram will be regenerated, and `--interactive` when readers should explore or present it (hover details, slides, exports). Validate JSON specs with `validateSpec()`; the CLI does it automatically.
4. **Lay out on a grid.** Define margins (40–72 px), a header band, a content band, and a footer. Reserve space for labels before placing nodes.
5. **Compose with components.** Import from `src/svg/index.js`. Do not restyle primitives inside examples; extend the library instead.
6. **Route connectors.** Draw edges before nodes so lines sit behind cards. Use `connector()` with explicit orthogonal points or let the generator route between node borders.
7. **Label meaning.** Label every non-obvious edge, decision branch, unit, and time range. Put units in metadata, not in the headline.
8. **Add motion only if asked or clearly useful.** Build in reading order and confirm the final frame is the complete diagram.
9. **Validate.** Check text fit, overlaps, connector endpoints, contrast, unique IDs, `viewBox`, `<title>`/`<desc>`, and factual accuracy. Run `npm run check` in this repository.

## Composition rules

- One primary idea per diagram; secondary detail goes in a supporting panel.
- Group with dashed boundaries only when the group has a name and a real semantic boundary.
- Keep a consistent node size within a row; let height grow with content, not width alone.
- Align edges to a shared grid. Avoid “almost aligned” positions.
- Use whitespace as structure. Do not fill empty space with decoration.
- Place legends at the bottom-left or bottom-right, never floating in the middle.
- Use a maximum of two connector weights and three connector colours.
- Number sequential steps only when order matters.
- Sample data must be labelled “illustrative” or replaced with real values.

## Output requirements

- SVG: `xmlns`, `width`, `height`, `viewBox`, `role="img"`, `aria-labelledby`, unique `<title>`/`<desc>` IDs.
- HTML: semantic landmarks, embedded CSS, no external runtime, responsive SVG container.
- Icons: `<title>` and `<desc>` in standalone files; decorative inline icons use `aria-hidden="true"`.
- Charts: label axes, include units, start bar charts at zero, do not truncate axes to exaggerate change, and state the sample size when relevant.
- File names: lowercase, hyphenated, descriptive (`incident-response-flow.svg`).
- Colour values: use design tokens in composed SVGs; hard-code only in standalone exports where CSS variables are unavailable.

## Quality gate

Before delivering:

- [ ] Facts and labels are verified; no invented relationships or metrics.
- [ ] Reading direction and hierarchy are obvious within three seconds.
- [ ] No text overflow, collision, or ambiguous connector.
- [ ] Lime is used for emphasis, not decoration, and new work uses the eight main colours only.
- [ ] Each shape and arrowhead is used for its catalogue meaning.
- [ ] Terminal text, table cells and RACI assignments are real or marked illustrative.
- [ ] Every embedded font is redistributable, or the file stays local.
- [ ] Icons are from the library and consistent in weight.
- [ ] Chart scales, units, and baselines are honest.
- [ ] SVG IDs are unique when multiple diagrams share a page.
- [ ] Accessible title and description exist.
- [ ] Motion, if any, is opt-in, follows reading order, and ends on the complete diagram.
- [ ] Coloured words and appearing text stress the takeaway, not decoration; at most one text effect per slide.
- [ ] Each export format was checked at its size: nothing important is too small after the fit.
- [ ] `npm run check` passes when working in the repository.

## References

- `references/color-palette.md` — main palette, distribution, contrast, status usage.
- `references/typography.md` — type scale, display and tech faces, licences, local fonts.
- `references/shapes-and-tables.md` — shape catalogue, tables and RACI rules.
- `references/windows.md` — window frames, terminals and typing.
- `references/geometry.md` — grid, spacing, node sizing, radii.
- `references/composition.md` — layout patterns and visual hierarchy.
- `references/connectors.md` — orthogonal routing, ports, labels, arrowheads, motion and timing.
- `references/diagram-types.md` — choosing and structuring each diagram.
- `references/iconography.md` — 163-icon catalogue and usage rules.
- `references/charts.md` — statistical chart selection and integrity.
- `references/generator.md` — JSON schema, text, geometry, chart and table nodes, formats, validation, routing and CLI.
- `references/quality-checklist.md` — pre-delivery audit.

## Templates

- `templates/architecture.md`
- `templates/flowchart.md`
- `templates/org-chart.md`
- `templates/infographic.md`
- `templates/dashboard.md`
- `templates/charts.md`
- `templates/data-story.md`
- `templates/timeline.md`
- `templates/network.md`
- `templates/er-diagram.md`
- `templates/terminal-window.md`

## Related skills

- `greensystems-interactive` — turn a specification into an interactive page: details on hover, a pinned panel, search, slide presentation and exports.
- `greensystems-editor` — build or extend editor-style interfaces for diagrams and org charts on top of this library.

Both reuse this visual system unchanged.

## Agent compatibility

| Agent | Reads this skill from |
|---|---|
| Codex, Gemini CLI, Cursor, GitHub Copilot, Amp, goose, Windsurf, Kiro, Factory, Roo | `.agents/skills/greensystems/SKILL.md` (canonical) |
| Claude Code, Cline | `.claude/skills/greensystems/SKILL.md` |
| OpenCode | `.opencode/skills/greensystems/SKILL.md` |
| GitHub Copilot in VS Code | `.github/skills/greensystems/SKILL.md` |
| Claude.ai and the Claude apps, ChatGPT, the OpenAI API | upload `dist/skills/greensystems.zip`, built by `npm run pack:skills` |

Project-wide guidance for every agent is in `AGENTS.md`.

The copies are mirrors. Edit the canonical `.agents` copy and run `npm run sync:skills`; never edit the mirrors by hand. Outside the repository, an uploaded skill still teaches the rules; the components and the generator need the repository.
