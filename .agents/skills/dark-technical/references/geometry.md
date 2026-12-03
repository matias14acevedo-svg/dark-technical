# Geometry and layout

Dark Technical diagrams are built on a 4 px base unit and a small set of repeatable dimensions. Consistency comes from using the same measurements everywhere, not from visual improvisation.

## Base grid

- Base unit: **4 px**.
- Layout increments: **8, 12, 16, 24, 32, 48, 64, 96**.
- Canvas margins: **40–72 px**. Use 48 px for compact diagrams, 64–72 px for posters.
- Header band: 120–190 px including eyebrow, title, and description.
- Footer band: 40–64 px for legends, notes, and version marks.
- Content gap: 16–24 px between cards; 32–48 px between groups.

## Canvas sizes

| Use | Size | Notes |
|---|---|---|
| Documentation figure | 960 × 540 | 16:9, safe for README and docs |
| Standard diagram | 1100 × 680 | default generator size |
| Poster / showcase | 1600 × 900 | 16:9, presentation ready |
| Social preview | 1280 × 640 | 2:1, GitHub/Open Graph |
| Icon sheet | 1600 × 1260 | 10-column grid |
| Square mark | 128 × 128 | favicon and app icon source |

Always set `width`, `height`, and `viewBox`. Use the same aspect ratio in all three.

## Nodes

| Node | Width | Height | Radius | Stroke |
|---|---|---|---|---|
| Process step | 180–230 | 64–120 | 8 | 1.5 |
| Service card | 190–260 | 76–90 | 9 | 1.5 |
| Person card | 210–320 | 84–100 | 10 | 1.5 |
| Team card | 220–340 | 100–140 | 9 | 1.5 |
| Decision | 150–190 | 90–120 | — | 1.5 |
| Event / terminator | 60–80 diameter | — | circle | 1.5 |
| Database | 190–280 | 84–100 | — | 1.5 |
| Hexagon | 180–220 | 72–84 | 18 px cut | 1.5 |

Keep node heights consistent within a row. Let a node grow vertically for two lines of text; avoid growing it horizontally beyond the column.

### Text insets

- Horizontal padding: 14–18 px.
- Vertical padding: 12–16 px.
- Icon tile: 30–38 px, inset 14–16 px.
- Gap between icon tile and text: 10–12 px.
- Subtitle baseline: 18–20 px below the title baseline.

## Icon grid

- ViewBox: `0 0 24 24`.
- Stroke: 1.6 px, rounded caps and joins.
- Live area: 20 × 20 px; keep 2 px clear on each side.
- One accent detail per icon: a stroke or a filled dot.
- Render at 16, 20, 24, 28, 32, 40, or 56 px. Avoid arbitrary sizes below 16 px.
- Inside a tile, the icon occupies 55–60% of the tile.

## Connectors

- Stroke: 1.5 px default, 2 px for active paths, 1 px for grid.
- Corner radius: use `stroke-linejoin="round"`; keep bends at 90°.
- Arrowhead: 8–9 px long, 7–8 px wide, filled.
- Label gap: 6–8 px above the line, with a 4 px canvas halo.
- Minimum segment length: 16 px. Avoid tiny jogs.
- Ports: centre of a node edge. Never attach to a corner.

## Spacing rhythm

Use one of three gap sizes consistently:

- **Tight:** 8–12 px inside a card.
- **Standard:** 16–24 px between sibling nodes.
- **Section:** 32–48 px between groups or layers.

If two gaps look similar but mean different things, the layout is ambiguous. Make the semantic gap larger.

## Radii

| Token | Value | Use |
|---|---|---|
| `sm` | 6 px | tags, small controls |
| `md` | 10 px | cards, nodes |
| `lg` | 16 px | panels, outer frames |
| `xl` | 20 px | hero cards, large containers |

Circles and pills use half their height as radius. Do not mix 8 px and 9 px radii in the same row unless there is a reason.

## Alignment

- Align node centres, not just edges.
- Share baselines across a row.
- Keep equal gaps between siblings.
- Align group labels to the top-left, not centred.
- Place legends and footnotes on the same 40–72 px margin as the content.
- Snap coordinates to even numbers. Fractional coordinates produce fuzzy strokes.

## Density

A 1600 × 900 poster should hold roughly 6–12 nodes, 2–4 groups, and one supporting panel. If it needs 20 nodes, split it into two diagrams or move detail into a table. A diagram is not a database dump.

## SVG hygiene

- One `<defs>` per document; scope marker IDs with the document prefix.
- No duplicate IDs when inlining multiple SVGs.
- Put edges before nodes in document order.
- Use `<g>` wrappers for logical groups.
- Round path coordinates to one decimal at most.
- Avoid `transform` on text when a coordinate will do.
