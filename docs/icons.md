# Icons

**163 outline icons** on a 24 × 24 grid. Each icon has a 1.6 px stroke, rounded caps and joins, and one restrained lime detail. Every icon also works in a single colour.

## Browse

- Interactive explorer: [`gallery/icons.html`](../gallery/icons.html)
- Visual sheet: [`examples/library-icons.svg`](../examples/library-icons.svg)
- Source registry: [`src/svg/icons.js`](../src/svg/icons.js)
- Manifest: [`assets/icons/index.json`](../assets/icons/index.json)

## API

```js
import {
  icon, iconInline, iconTile, iconBadge, iconSvg, iconSpriteSvg,
  iconNames, iconCount, iconCategories, iconRegistry, findIcons,
} from "./src/svg/icons.js";

icon("database", { x: 24, y: 24, size: 28 });
iconInline("database", { size: 28, title: "Database" });
iconTile(24, 24, { name: "database", size: 40, accent: true });
iconBadge(120, 80, 24, { name: "sparkles" });
iconSvg("database", { color: "#F3F5F5", accent: "#B9F21D" });
```

`icon()` returns a `<g>` fragment for composition inside an SVG document. Use `iconInline()` when injecting an icon into HTML: it returns a complete, HTML-safe `<svg>` element with the same visual options, minus `x` and `y`.

### `icon()` options

| Option | Default | Notes |
|---|---|---|
| `x` / `y` | 0 | top-left position |
| `size` | 24 | scales from the 24 px grid |
| `color` | `var(--dt-text)` | base stroke |
| `accent` | `var(--dt-accent)` | accent detail |
| `stroke` | 1.6 | stroke width before scaling |
| `tone` | `"accent"` | `"accent"` or `"mono"` |
| `title` | null | accessible label; otherwise `aria-hidden` |
| `className` | `""` | extra class |

### Tones

- **Accent** — one detail in lime; the rest uses the base colour.
- **Mono** — every stroke uses the base colour.

Use mono when the icon sits on a coloured surface, in dense tables, or beside a status that already carries colour.

## Categories

| Category | Count | Examples |
|---|---|---|
| Navigation | 13 | `arrow-right`, `arrow-left`, `chevrons-right`, `external-link`, `refresh` |
| Actions | 12 | `plus`, `search`, `settings`, `download` |
| Files | 11 | `file`, `folder`, `image`, `clipboard`, `archive` |
| Data | 22 | `database`, `bucket`, `cache`, `queue`, `table-rows`, `checklist` |
| Infrastructure | 11 | `server`, `server-rack`, `container`, `cluster`, `cloud` |
| Networking | 6 | `load-balancer`, `router`, `switch`, `api`, `gateway`, `cdn` |
| Security & connectivity | 11 | `shield`, `lock`, `firewall`, `logs`, `monitoring` |
| Development | 9 | `code`, `terminal`, `git-branch`, `rocket` |
| AI & models | 9 | `sparkles`, `brain`, `neural`, `prompt` |
| People & organization | 19 | `user`, `team`, `org-chart`, `crown`, `vacancy`, `headset` |
| Flow | 17 | `workflow`, `decision`, `split`, `subprocess`, `swimlanes`, `timer` |
| Status | 13 | `alert-triangle`, `clock`, `check-circle`, `x-circle`, `bell` |
| Devices | 10 | `monitor`, `laptop`, `smartphone`, `browser`, `window`, `keyboard`, `printer` |

The complete list and usage notes are in [iconography](../.agents/skills/greensystems/references/iconography.md).

## Generated assets

```bash
npm run build:icons
node tools/build-icons.js --check
```

Outputs:

- `assets/icons/<name>.svg` — standalone accessible SVG.
- `assets/icons/sprite.svg` — `<symbol>` sprite with IDs `dt-<name>`.
- `assets/icons/index.json` — name, label, category, keywords, file path.

The manifest is useful for galleries, search, and documentation generators.

## Design rules

- 24 × 24 grid, 20 × 20 live area.
- 1.6 px stroke, rounded caps and joins.
- One accent detail per icon.
- Render at 16, 20, 24, 28, 32, 40, or 56 px.
- Inside a tile, the icon occupies 55–60% of the tile.
- Pair icons with text for actions and destructive operations.
- Do not mix icon families or add emoji.
- Do not rotate icons arbitrarily.

## Adding an icon

1. Add an entry to `iconRegistry` in `src/svg/icons.js`:

```js
"my-icon": defineIcon(
  "data",
  "My icon",
  ["keyword", "alias"],
  `<path d="M4 12h16"/><path class="a" d="m14 6 6 6-6 6"/>`
),
```

Use `class="a"` for a stroked lime detail and `class="af"` for a filled lime detail. Keep the geometry inside the 20 × 20 live area.

2. Add tests if the icon introduces a new pattern.
3. Run `npm run build`.
4. Run `npm run check`.
5. Update the category counts in this document, `README.md`, and the gallery if the total changes.

## Licensing

The icon set is original geometry released under the project's licence (PolyForm Noncommercial 1.0.0). Do not import third-party icon sets into the registry without verifying and documenting their licenses.
