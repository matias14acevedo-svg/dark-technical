# Contributing

Thanks for improving GreenSystems. The project is deliberately dependency-free, deterministic, and visual-first.

## Before you start

- Read `.agents/skills/greensystems/SKILL.md`.
- Read `docs/svg-component-library.md` and `docs/quality-and-testing.md`.
- Open an issue for large changes or new component families.
- Do not add npm dependencies.

## Setup

```bash
git clone <your-repository-url> greensystems
cd greensystems
npm test
npm run check
npm run gallery
```

On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked.

## What to change

### Components

- Put shared primitives in `src/svg/components.js`.
- Put domain components in their module (`org-chart.js`, `flowchart.js`, `architecture.js`, `dashboard.js`).
- Put statistical charts in `src/svg/charts.js`.
- Export new public APIs from `src/svg/index.js`.
- Use tokens (`theme.accent`, `var(--dt-surface)`) rather than hex values.
- Keep functions pure: return a string, do not touch the DOM.
- Escape every label.

### Icons

1. Add an entry to `iconRegistry` in `src/svg/icons.js`.
2. Use `class="a"` for a stroked lime detail and `class="af"` for a filled detail.
3. Keep the geometry inside the 24 × 24 grid and a 20 × 20 live area.
4. Run `npm run build`.
5. Update the category counts in `README.md`, `docs/icons.md`, and the gallery if the total changes.

### Charts

- Follow the integrity rules in `references/charts.md`.
- Bar charts start at zero.
- Label axes, units, and time windows.
- Use the shared `chartFrame()` and `chartPalette`.
- Add a text summary or annotation for the key finding.

### Generator

- Add node types in `nodeMarkup` in `src/generator/render.js`.
- Route edges between node borders; never through centres.
- Add tests for routing, escaping, and accessibility.
- Document the new field in `docs/generator.md` and `references/generator.md`.

### Skill

The canonical skills live under `.agents/skills/`: `greensystems`, `greensystems-interactive` and `greensystems-editor`. Each folder with a `SKILL.md` is mirrored. Edit them there, then:

```bash
npm run sync:skills
node tools/sync-skills.js --check
```

Never edit `.claude` or `.opencode` directly.

### Generated assets

Do not hand-edit:

- `assets/icons/*`
- `examples/library-*.svg`
- `examples/process-flow.svg`
- `examples/organizational-chart.svg`
- `examples/system-architecture.svg`
- `examples/technical-dashboard.svg`
- `assets/brand/*`

Edit the source module or `tools/build-showcase.js`, run `npm run build`, and commit the output.

## Quality gate

```bash
npm run check
```

This runs:

- `npm test`;
- `npm run validate`;
- `node tools/build-icons.js --check`;
- `node tools/build-showcase.js --check`;
- `node tools/sync-skills.js --check`.

A pull request is not ready until this passes.

## Visual QA

- Check the gallery at 1440 px and 390 px.
- Open every changed SVG directly in a browser.
- Verify text fit, contrast, connector endpoints, and alignment.
- Confirm the diagram survives grayscale.
- Confirm sample data is labelled.

## Commit style

Use short, imperative messages:

```text
feat: add horizontal bar chart
fix: route connectors from node borders
docs: expand icon catalogue
build: regenerate icon assets
```

## Pull requests

Use the pull request template. Include:

- a summary and motivation;
- the type of change;
- screenshots or SVG links for visual changes;
- test and documentation notes;
- confirmation that no font file was added without a licence that allows redistribution, and that nothing from `assets/fonts/local/` is staged.

## Code of conduct

By participating, you agree to follow `CODE_OF_CONDUCT.md`.

## License

GreenSystems is licensed under the PolyForm Noncommercial 1.0.0 (see `LICENSE`), and its name and logo are covered by `TRADEMARKS.md`. By contributing, you agree that your contributions are licensed under the same terms, and that the author may also offer them under other terms (for example, a commercial licence).
