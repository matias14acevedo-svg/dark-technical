# Usage

There are three ways to use Dark Technical:

1. **Compose SVG fragments** with the component library.
2. **Generate** SVG or HTML from a JSON specification.
3. **Use the assets** — icons, brand files, tokens, and showcases.

## 1. Compose SVG fragments

Every component returns a string of SVG markup. Compose with template literals and wrap the result in a document helper.

```js
import {
  svg, rect, connector, theme,
  personCard, teamCard, hierarchyConnector, orgChart,
} from "./src/svg/index.js";

const content = `
  ${personCard(430, 60, {
    name: "Alex Morgan", role: "Chief Technology Officer",
    width: 240, height: 84, accent: true, icon: "user",
  })}
  ${teamCard(100, 250, {
    name: "Platform", owner: "Director · Infrastructure",
    members: "12 MEMBERS", icon: "server", width: 260, height: 132,
  })}
  ${teamCard(440, 250, {
    name: "Data & AI", owner: "Director · Analytics",
    members: "8 MEMBERS", icon: "database", width: 260, height: 132,
  })}
  ${hierarchyConnector(550, 144, [230, 570], 250, { color: theme.lineStrong })}
`;

const output = orgChart(content, {
  width: 1100,
  height: 620,
  title: "Technology organization",
  description: "Reporting structure for the technology organization.",
});
```

### Document vs fragment

- `svg(content, options)` — accessible SVG document.
- `architecture(content, options)`, `flowchart(...)`, `orgChart(...)`, `dashboard(...)` — domain wrappers around `svg`.
- All other components return fragments.

### Connectors and motion

```js
import { connector, svg, theme } from "./src/svg/index.js";

const flow = connector([[40, 80], [240, 80]], {
  color: theme.accent,
  arrow: { shape: "triangle", at: "both" },
  animate: "flow",
});
svg(flow, { title: "Request route" });
```

`arrow` accepts any of the eighteen shapes in the [arrowhead catalogue](svg-component-library.md#connector-options) (`triangle`, `open`, `chevron`, `diamond`, `crowfoot`, `one-many`, …), `{ shape, at }` with `start`/`end`/`both`, or `{ start, end }` for mixed heads. `animate` accepts `"flow"`, `"draw"`, `"dash"`, `"node"`, `"pulse"` or `"travel"`, and `nodes: true` adds dots at each point. Motion is opt-in and `svg()` includes the CSS only when needed. All animations stop under `prefers-reduced-motion`. Static diagrams are unchanged.

To build a structure in reading order, wrap nodes in `reveal()` and time the connectors with `delay` and `duration` (seconds):

```js
import { reveal, personCard, teamCard, hierarchyConnector, svg } from "./src/svg/index.js";

const content = `
  ${hierarchyConnector(550, 149, [225, 590], 255, { animate: "draw", delay: 0.7, duration: 0.9 })}
  ${reveal(personCard(430, 65, { name: "Chief Technology Officer", role: "Technology", width: 240 }), { delay: 0.2 })}
  ${reveal(teamCard(95, 255, { name: "Engineering", width: 260 }), { delay: 1.5, order: 0 })}
  ${reveal(teamCard(460, 255, { name: "Data & AI", width: 260 }), { delay: 1.5, order: 1 })}
`;
svg(content, { width: 1100, height: 480, title: "Technology organization" });
```

`reveal` and `"draw"` play once and hold; `flow`, `pulse`, `travel`, `dash` and `node` loop. In a JSON spec, `"motion": "build"` computes the same sequence for every node and edge.

### Themes and tokens

Components use CSS custom properties (`var(--dt-accent)`, `var(--dt-surface)`, etc.). `svg()` embeds a full token definitions block, so standalone files render correctly. If you inline a fragment into a page, the page must define the same variables (import `assets/css/tokens.css`).

`theme` exposes the token names:

```js
import { theme } from "./src/svg/index.js";
theme.accent;        // "var(--dt-accent)"
theme.lineStrong;    // "var(--dt-line-strong)"
theme.textMuted;     // "var(--dt-text-muted)"
```

Use token names rather than hex values in composed SVG. Hard-code hex only in exports where CSS variables are unavailable.

## 2. Generate from JSON

```bash
npm run generate -- examples/flowchart-advanced.json
npm run generate -- examples/architecture-advanced.json --svg --out dist/architecture.svg
```

The generator:

- validates the spec and reports every problem with its path;
- reads node positions from the spec;
- routes edges orthogonally between node borders;
- renders icons, services, people, decisions, events, databases, metrics, entities, the twenty catalogue shapes, windows, terminals and key-value tables;
- wraps long labels;
- produces unique SVG IDs and accessible metadata;
- embeds CSS and tokens.

It does **not** perform automatic layout, collision detection, or text measurement. Supply coordinates and verify the result. See [generator](generator.md). For hierarchies, `layoutTree(spec)` is an opt-in helper that returns the specification with a centred tree.

### Explore and present

```bash
npm run generate -- examples/org-chart-interactive.json --interactive
```

Add `info` and `details` to nodes and `slides` to the diagram, and the same specification becomes a page readers can explore and present. See [interactive export](interactive.md).

### Editor

`npm run gallery` also serves `http://localhost:4173/editor/`, where a diagram is drawn by hand and exported as JSON, SVG, PNG or the interactive page. See [editor](editor.md).

## 3. Use assets

### Icons

```js
import { icon, iconInline, iconTile, iconSvg } from "./src/svg/icons.js";

icon("database", { size: 24 }); // fragment for an SVG document
iconInline("database", { size: 24 }); // complete <svg> for HTML
iconTile(0, 0, { name: "database", size: 40 });
iconSvg("database"); // standalone file
```

Generated files:

- `assets/icons/<name>.svg`
- `assets/icons/sprite.svg`
- `assets/icons/index.json`

See [icons](icons.md) and the [icon explorer](../gallery/icons.html). The line illustrations have their own [explorer](../gallery/illustrations.html), where they move.

### Brand

- `assets/brand/logo-mark.svg`
- `assets/brand/logo-mark-mono.svg`
- `assets/brand/lockup.svg`
- `assets/brand/favicon.svg`
- `assets/brand/social-preview.svg`

### Tokens

- `assets/tokens/tokens.json` — source of truth.
- `assets/css/tokens.css` — CSS custom properties and the self-hosted Chakra Petch `@font-face`.
- `assets/fonts/chakra-petch/` — display font files and the SIL Open Font License.
- `assets/fonts/lazenby-computer/` — tech font files and the CC BY-SA 4.0 note.
- `assets/fonts/local/` — your own local-only fonts; ignored by git. Run `npm run fonts:preview` to see them.

## Brand usage

Use the mark at 24 px or larger. Keep clear space equal to the height of the N's vertical stroke. Do not rotate, outline, gradient-fill, or place the lime accent on a lime background. The monochrome mark is for one-colour contexts.

## Output patterns

### Documentation figure

Use a 960 × 540 or 1100 × 680 SVG with a transparent or canvas background. Keep labels at 11 px minimum when scaled to 720 px wide.

### Presentation slide

Use a 1600 × 900 SVG. Add the eyebrow, title, description, and footer. Keep the content within 64 px margins.

### Interactive page

Use `renderInteractive(spec)` for hover details, search, zoom, slides and exports in one file. Use `renderHtml(spec)` or your own HTML shell for a plain page: embed the SVG, set `max-width: 100%`, and preserve the `viewBox`. Do not set a fixed height that crops the diagram.

### Print

Prefer SVG over raster. Check that 9 px metadata remains legible at the final print size. Use a white background variant only if the print process cannot reproduce the dark canvas.

## Accessibility

- Every document helper adds `role="img"`, `aria-labelledby`, `<title>`, and `<desc>` with unique IDs.
- Decorative inline icons use `aria-hidden="true"`.
- Standalone icon files include their own `<title>` and `<desc>`.
- Charts should be accompanied by a text summary of the key finding.
- Do not encode meaning through colour alone.

## Quality gate

Run:

```bash
npm run check
```

This runs tests, validates examples, verifies generated assets are current, and checks that the skill mirrors match the canonical copy. See [quality and testing](quality-and-testing.md).
