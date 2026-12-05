# Installation

## Requirements

- Node.js **18 or newer** (Node 20+ recommended).
- No npm packages are required at runtime or for development.
- Any static file server can host the gallery and generated assets.

Check the version:

```bash
node --version
npm --version
```

## Get the project

Download or clone the repository, then enter the project root:

```bash
git clone <your-repository-url> greensystems
cd greensystems
```

There is no `npm install` step. The project intentionally uses Node built-ins only.

## First run

```bash
npm test
npm run validate
npm run build
npm run gallery
```

Open <http://localhost:4173/gallery/>.

> **Windows PowerShell:** if executing `npm` fails because `npm.ps1` is blocked, use `npm.cmd` for every command (for example `npm.cmd test`). This is an execution-policy restriction, not a project issue.

## Commands

| Command | What it does |
|---|---|
| `npm test` | runs the Node built-in test suite |
| `npm run validate` | validates JSON specs and SVG showcases |
| `npm run build` | rebuilds icons, showcases, and brand assets |
| `npm run build:icons` | rebuilds `assets/icons/` |
| `npm run build:showcase` | rebuilds `examples/*.svg` and `assets/brand/` |
| `npm run check` | tests, validation, deterministic build checks, skill mirror check |
| `npm run generate -- <file.json>` | renders a JSON spec to HTML |
| `npm run generate -- <file.json> --svg --out <path>` | renders a JSON spec to SVG |
| `npm run generate -- <file.json> --interactive` | renders a JSON spec to one interactive HTML page |
| `npm run gallery` | serves the gallery (`/gallery/`) and the editor (`/editor/`) on port 4173 |
| `npm run editor` | alias of `npm run gallery` |
| `npm run sync:skills` | mirrors the canonical skills into `.claude` and `.opencode` |

## Fonts

The system self-hosts its display face and uses local fonts with system fallbacks for the rest:

- **GreenSystems** — the system's own face, drawn from the logo's letters: solid (`--dt-font-brand`) and outline (`--dt-font-brand-outline`), PolyForm Noncommercial 1.0.0, bundled in `assets/fonts/greensystems/` as `.otf` to install and `.woff2` for pages. See [its README](../assets/fonts/greensystems/README.md).
- **Chakra Petch** — display face, SIL Open Font License 1.1, bundled in `assets/fonts/chakra-petch/` at weights 500, 600 and 700. `assets/css/tokens.css` loads it with `@font-face`. See [typography](../.agents/skills/greensystems/references/typography.md).
- **Lazenby Computer** — tech face for window titles, terminal banners and HUD labels, CC BY-SA 4.0, bundled in `assets/fonts/lazenby-computer/` in two cuts, Smooth and Liquid.
- **Local-only faces** — fonts you own but may not redistribute go in `assets/fonts/local/`, which git ignores. See [its README](../assets/fonts/local/README.md) and run `npm run fonts:preview`.
- **Space Grotesk** — secondary display and interface face, first fallback.
- **Inter** — body text.
- **IBM Plex Mono** — metadata.

The gallery loads Space Grotesk, Inter, and IBM Plex Mono from Google Fonts and Chakra Petch from the repository; everything remains usable offline through system fallbacks.

## First diagram

```js
import { rect, connector, svg, theme } from "./src/svg/index.js";

const content = `
  ${rect(80, 180, 220, 80, "API gateway", { icon: "network", accent: true })}
  ${rect(440, 180, 220, 80, "Core service", { icon: "box" })}
  ${connector([[300, 220], [440, 220]], { color: theme.accent, width: 2, label: "ROUTE" })}
`;

const output = svg(content, {
  width: 960,
  height: 540,
  title: "Request path",
  description: "A gateway routing to a core service.",
});
```

Write it to a file with `node --input-type=module` or add it to a build script.

## Static hosting

The repository root is a static site:

- `gallery/` — overview and icon explorer.
- `examples/` — standalone SVG showcases.
- `assets/brand/` — brand assets.
- `assets/icons/` — individual icons.

Use GitHub Pages, Netlify, Vercel, or any static server. The included Pages workflow publishes the root.
