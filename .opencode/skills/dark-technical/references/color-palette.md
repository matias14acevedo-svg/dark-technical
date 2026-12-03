# Color palette

Dark Technical uses a near-black canvas, silver linework, and a single electric lime accent. The palette is deliberately small. Add a colour only when it carries meaning.

## Main palette

Eight colours. `palette` in `src/svg/components.js` exports them with their names, and `examples/library-palette.svg` shows them.

| Name | Token | Hex | Role | Typical use |
|---|---|---|---|---|
| Carbon Black | `canvas` | `#101214` | main background | every SVG background, terminal bodies |
| Graphite | `surface` | `#171A1C` | surfaces and panels | node fills, cards, window title bars |
| Dark Steel | `surfaceRaised` | `#252A2D` | grids and dividers | table rules, icon tiles, header bands |
| Technical Grey | `line` | `#62696D` | secondary lines | grouping borders, support connectors, comments |
| Silver | `lineStrong` | `#C7CCCE` | main outlines | primary structure, default arrows, secondary text |
| Technical White | `text` | `#F3F5F5` | main text | labels, values, titles |
| Electric Lime | `accent` | `#B9F21D` | main accent | active path, key value, selected state |
| Lime Dark | `accentSecondary` | `#8DBB18` | secondary accent | hover, secondary progress |

### Rules

- Lime must not dominate the composition.
- White is reserved for important information.
- Grey draws structure and secondary elements.
- Green marks actions, states, active connections and relevant data.
- No multicolour gradients.

New components — shapes, tables, windows and terminals — use these eight colours and nothing else. `tests/catalog.test.js` enforces it.

## Derived tints

Two tints sit between palette colours. They exist for small metadata in the original components and for HTML chrome. Do not reach for them in new work: use Silver for secondary text and Dark Steel for dividers.

| Token | Hex | Between | Use |
|---|---|---|---|
| `textMuted` | `#92999D` | Technical Grey and Silver | subtitles, units and legends in existing components |
| `lineSubtle` | `#303639` | Dark Steel and Technical Grey | panel borders in HTML pages |

## Status tokens

Status colours are an extension outside the main palette. They are semantic, not decorative: use them only for a real error, warning or informational state, and never in a diagram that has no such state.

| Token | Hex | Meaning |
|---|---|---|
| `danger` | `#FF6B6B` | error, incident, destructive action |
| `warning` | `#F4C95D` | degraded, waiting, attention |
| `info` | `#75B9E7` | neutral information, secondary series |

A status must also have a label or shape. A red dot alone is not an error message.

## Distribution

Aim for roughly:

- 65% background: Carbon Black and Graphite.
- 20% white and grey: Technical White, Silver and Technical Grey linework and text.
- 8% dark grey: Dark Steel grids, dividers and raised fills.
- 7% lime emphasis.

`paletteDistribution` exports these shares.

This is a guardrail, not a formula. A sparse architecture diagram may use less lime; a dashboard may need a little more. Never let lime exceed roughly one tenth of the visible area.

## Contrast rules

- Primary text on `surface`: `#F3F5F5` — safe.
- Secondary text on `surface`: `#92999D` — safe at 11 px and above.
- Avoid `#92999D` on `#252A2D` for long text; raise it to `#C7CCCE`.
- Never put lime text on white. Lime is for dark backgrounds.
- Do not use `line` (`#62696D`) for body text; it is a line token.
- Test at 100% zoom. Thin fonts and low-contrast metadata fail first.

## Usage patterns

### Active path

Use `accent` for the one path the reader should follow. Supporting paths use `lineStrong`; async or indirect paths use `line` with a dash.

### Selected node

Use an accent border plus a 4 px accent inset bar. Do not fill the entire node lime; it overwhelms the labels.

### Data series

Series order: `accent`, `lineStrong`, `info`, `warning`, `danger`, `accentSecondary`. Use lime for the series that carries the argument, not automatically for the first series.

### Status

Pair the colour with a word: `Healthy`, `Degraded`, `Offline`. In compact badges, pair it with an icon. Never rely on hue alone.

## Anti-patterns

- Gradients or glows behind nodes.
- Lime for every icon or connector.
- Purple/blue “tech” gradients.
- Pure black `#000000` and pure white `#FFFFFF`; they break the material feel.
- More than three colours in one chart.
- Red for emphasis when the meaning is not an error.

## CSS

```css
:root {
  --dt-canvas: #101214;
  --dt-surface: #171A1C;
  --dt-surface-raised: #252A2D;
  --dt-line-subtle: #303639;
  --dt-line: #62696D;
  --dt-line-strong: #C7CCCE;
  --dt-text: #F3F5F5;
  --dt-text-muted: #92999D;
  --dt-accent: #B9F21D;
  --dt-accent-secondary: #8DBB18;
  --dt-danger: #FF6B6B;
  --dt-warning: #F4C95D;
  --dt-info: #75B9E7;
}
```
