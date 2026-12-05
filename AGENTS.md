# Repository instructions

When generating or editing diagrams with this repository:

1. Read the canonical skill at `.agents/skills/greensystems/SKILL.md`. For an interactive page read `.agents/skills/greensystems-interactive/SKILL.md` as well; for an editor-style interface, `.agents/skills/greensystems-editor/SKILL.md`.
2. Use the design tokens in `assets/tokens/tokens.json` and `assets/css/tokens.css`.
3. Prefer reusable components from `src/svg/index.js`; use `icons.js` for the 163-icon set, `shapes.js` for flowchart shapes, `tables.js` for matrices and rosters, `windows.js` for windows and terminals, `charts.js` for statistical charts, `text.js` for text with coloured words and appear animations, and `geometry.js` for plain geometric shapes.
4. Use the skill templates in `.agents/skills/greensystems/templates/` and the JSON templates in `templates/` as structural starting points, not rigid layouts.
5. Keep connectors orthogonal and attach them to node borders.
6. Keep labels editable, escaped, and readable; never invent facts, metrics, or reporting lines.
7. Run `npm run check` after changing generators, components, templates, examples, or the skill.
8. Edit skills only under `.agents/skills/`, then run `npm run sync:skills`. The `.claude`, `.opencode` and `.github/skills` copies are mirrors. `npm run pack:skills` builds the upload ZIPs for chat apps.
9. Do not add npm dependencies.
10. Chakra Petch is the display face and is bundled under the SIL Open Font License 1.1. Keep `assets/fonts/chakra-petch/OFL.txt` with the font files; do not add commercial fonts such as Neurona.
11. Lazenby Computer is the tech face and is bundled under CC BY-SA 4.0. Keep `assets/fonts/lazenby-computer/LICENSE.txt` with the font files and credit the author where the font is embedded.
12. GreenSystems is the brand face, drawn in this repository (PolyForm Noncommercial 1.0.0, like the repository). Change its letters in `tools/font/glyphs.js` and run `npm run build:font`; never edit the files in `assets/fonts/greensystems/` by hand.
13. A font without a clear redistribution licence is local-only: it lives in `assets/fonts/local/` (ignored by git), is registered in `src/svg/fonts.js` with `bundled: false`, and is never committed or embedded in a file under `examples/`, `assets/` or `gallery/`.
14. Use only the eight colours of the main palette in new components: `canvas`, `surface`, `surfaceRaised`, `line`, `lineStrong`, `text`, `accent`, `accentSecondary`. Status colours are for real states only.
15. Terminal text is evidence. Show only commands and output that are real, or mark the diagram as illustrative.
16. Hover text, facts, links and slide notes are content: write only what the user or the sources provide. Never hand-edit a generated interactive page; change the specification and run `npm run generate -- <spec>.json --interactive`.
17. The interactive runtime in `src/interactive/runtime.js` is one self-contained function that is inlined into the page: no imports, no network calls, no markup built from data. The sound engine in `src/interactive/sound.js` follows the same rule. Motion sounds are synthesized with Web Audio, never audio files, off unless the document sets `sound`, and their timing comes from `soundTimeline()` so every output plays the same sounds at the same moments. The background music in `src/interactive/music.js` follows the same rules: composed in code (no audio files, no recordings, no melodies taken from existing songs), off unless the document sets `music`, and deterministic (a fixed seed, never `Math.random`). The one exception is the user's own audio file (`"music": "file:Name"`): the editor keeps it in the user's browser, and only the editor's exports embed it as a data URI that the runtime plays with `Audio`; the repository never ships or fetches audio files.
18. In the editor, every change to a document is a pure function in `src/editor/model.js` with a test. The interface never draws nodes itself and never stores view state in the specification.
19. Do not restyle or restructure the existing gallery pages when adding a tool. A new tool is a new folder that reuses the tokens and the registry icons.
20. Every editor interface string lives in `editor/i18n.js`, in English and Spanish under the same key.
21. Text colours and marks use palette ids only; text motion ends on the complete text and stops under `prefers-reduced-motion`.
22. A document with several sheets keeps shared fields (`title`, `description`, `lang`, `fonts`, `theme`, `presentation`) at the top level and the rest in `pages`; work on one sheet with `pageSpec` from `src/generator/pages.js`.
23. Other colours for one diagram go in `theme` (`src/svg/theme.js`); components keep painting with palette tokens, never with a theme hex value, so a theme recolours everything. Take brand colours from the user or their image, never invent them, and leave examples and the gallery on the main palette.
