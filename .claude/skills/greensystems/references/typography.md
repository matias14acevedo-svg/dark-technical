# Typography

Type carries the technical tone. Use a geometric display face for scale, a neutral sans for reading, and a monospace for metadata. The contrast between these three voices is the system.

## Families

| Role | First choice | Fallback | Use |
|---|---|---|---|
| Brand | GreenSystems | Chakra Petch, Space Grotesk | the product name, covers, short titles in the logo's own letters |
| Brand outline | GreenSystems Outline | GreenSystems, Chakra Petch | one large word or title, like GREEN in the logo |
| Display | Chakra Petch | Space Grotesk, Arial | poster titles, section numbers, large statements |
| Tech | Lazenby Computer Smooth | Chakra Petch, Space Grotesk | window titles, terminal banners, HUD labels, numerals |
| Body | Inter | Space Grotesk, Arial | labels, descriptions, table cells |
| Mono | IBM Plex Mono | Consolas | eyebrows, units, legends, IDs, chart ticks |

### GreenSystems

GreenSystems is the system's own face: the letters of the logo, redrawn as a complete typeface. The logo holds eight letters (G R E N outlined, S Y T M solid); their measured geometry — capitals 89 high, bars 20–21, stems 22, corner chamfers 16–18, free bar ends cut on a `/` slant — draws the rest. Two cuts are self-hosted in `assets/fonts/greensystems/` as `.otf` (to install) and `.woff2` (for pages), **PolyForm Noncommercial 1.0.0** like the repository:

- **GreenSystems** (`--dt-font-brand`, text `font: "brand"`): solid, like SYSTEMS.
- **GreenSystems Outline** (`--dt-font-brand-outline`, text `font: "brandOutline"`): hollow, like GREEN.

```json
{ "type": "text", "label": "GreenSystems", "font": "brand", "size": 48 }
{ "type": "text", "label": "GREEN", "font": "brandOutline", "size": 72, "color": "accent" }
```

- Capitals A–Z; lowercase a–z are **small capitals** (the same letters, 80 % high), so write names in normal case: "GreenSystems" reads as the logo.
- Digits, Spanish (Á É Í Ó Ú Ü Ñ, ¿ ¡, « ») and the ASCII signs are covered. There is no kerning.
- The letters are wide: give a title about 1 em per letter. Use the solid cut from 16 px up; the outline cut from 40 px up, for one word or a short title, never for sentences.
- Pick it for a whole role with `"fonts": { "display": "greensystems" }`.
- The design is `tools/font/glyphs.js`; `npm run build:font` rebuilds the files and `npm run check` fails when they no longer match it.

### Chakra Petch

Chakra Petch is an angular technical sans by Cadson Demak, licensed under the **SIL Open Font License 1.1**. It is self-hosted in `assets/fonts/chakra-petch/` at weights 500, 600 and 700 (Latin and Latin Extended) and loaded by `assets/css/tokens.css`.

Use `var(--dt-font-display)` for hero statements, poster titles, section numbers and large KPI values. Use `var(--dt-font-sans)` (Space Grotesk) for interface headings, card titles and secondary display text. Space Grotesk is the first fallback; Arial is the system fallback.

```css
@font-face {
  font-family: "Chakra Petch";
  font-weight: 600;
  font-display: swap;
  src: url("../fonts/chakra-petch/chakra-petch-600-latin.woff2") format("woff2");
}
```

Neurona, the commercial face that inspired the original direction, is **not bundled** and is not required. Do not add its files without a license. The open display face keeps the system redistributable.

### Lazenby Computer

Lazenby Computer is a caps-only computer face by Andrew Young (disasterfonts.co.uk), licensed under **Creative Commons Attribution-ShareAlike 4.0**. Two cuts are self-hosted in `assets/fonts/lazenby-computer/` with `LICENSE.txt`: **Smooth**, the default tech face, and **Liquid**, a softer alternate. Both cover Spanish (ñ, accented vowels, ¿ ¡).

```js
heading(72, 112, "PLATFORM STATUS", { size: 32, face: "tech" });               // Smooth
heading(72, 160, "SEÑAL 0123", { size: 32, family: fontStack("lazenby-computer-liquid") });
windowFrame(60, 80, 520, 240, { title: "SERVICE SHEET", titleFace: "tech" });
```

- It has no lowercase: lowercase letters render as capitals. Write the text in capitals so the source matches what the reader sees.
- Use it at 13 px or larger, for one to four words. Its narrow letters blur below that.
- Use it for one voice per diagram — window titles, or a banner, or HUD numerals — not for all three.
- Never use it for node labels, descriptions or table cells.
- **Share-alike:** a file that embeds the font carries the font. When you publish such an SVG or HTML file, credit “Lazenby Computer by Andrew Young (disasterfonts.co.uk), CC BY-SA 4.0”. If you modify the font itself, share it under the same licence. The licence covers the font, not your diagram.

## Font catalogue

`src/svg/fonts.js` lists every face the system knows, with its role, licence and coverage.

| Id | Role | Licence | Bundled | ñ á é |
|---|---|---|---|---|
| `greensystems` | brand | PolyForm-Noncommercial-1.0.0 | yes | yes |
| `greensystems-outline` | brandOutline | PolyForm-Noncommercial-1.0.0 | yes | yes |
| `chakra-petch` | display | OFL 1.1 | yes | yes |
| `lazenby-computer-smooth` | tech | CC BY-SA 4.0 | yes | yes |
| `lazenby-computer-liquid` | tech | CC BY-SA 4.0 | yes | yes |
| `terminator-real-nfi` | display | freeware, no redistribution grant | no | no |
| `tourner` | display | all rights reserved; preview and print embedding only | no | no |
| `futuristic-armour` | display | all rights reserved; no licence in the file | no | no |

Choose a face per document:

```js
svg(content, { fonts: { display: "lazenby-computer-smooth" } });   // library
```

```json
{ "title": "PLATFORM OVERVIEW", "fonts": { "display": "terminator-real-nfi" }, "nodes": [] }
```

`fonts` sets the role's CSS variable to the face followed by the normal stack, so a missing font falls back cleanly. `fontStack(id)` returns the same stack for a single `heading`.

### Local-only faces

A face that is not redistributable lives in `assets/fonts/local/`, which git ignores. The catalogue marks it `bundled: false`.

- Never copy a local face into `assets/fonts/`, never commit it, and never embed it in a file under `examples/`, `assets/` or `gallery/`. A test checks the showcases.
- The CLI embeds a local face in its output when the file is present, and prints a warning. That output contains the font: tell the user to check the licence before publishing or sending it.
- The three registered local faces have no ñ or accented vowels. Those characters fall back to Chakra Petch and look inconsistent. Use these faces for unaccented uppercase titles, or pick a bundled face.
- `npm run fonts:preview` writes `dist/typography-local.html`, a specimen of every face found on the machine.
- Before adding a new font, read its licence. If it does not clearly allow redistribution, it is a local face.

## Scale

| Token | Size | Line height | Use |
|---|---|---|---|
| `eyebrow` | 10 px | 1.2 | mono, uppercase, tracking 0.16em |
| `caption` | 11 px | 1.4 | units, subtitles, metadata |
| `body` | 14 px | 1.6 | standard labels and prose |
| `title` | 20 px | 1.2 | card and panel titles |
| `display` | 36 px | 1.02 | poster headings |
| `poster` | 56–108 px | 0.95 | hero statements only |

In dense diagrams, labels may drop to 11–12 px, but never below 9 px for printed output. Chart ticks should be 8–10 px mono.

## Hierarchy

1. **Eyebrow** — context, e.g. `GREENSYSTEMS / ARCHITECTURE`.
2. **Display title** — what the diagram is, not a slogan.
3. **Description** — one sentence of scope or reading direction.
4. **Section labels** — mono, uppercase, small.
5. **Node labels** — body sans, 600 weight.
6. **Metadata** — mono, muted, 9–11 px.

Do not use more than three levels of emphasis on one diagram. If everything is bold, nothing is.

## Rules

- Sentence case for labels and descriptions.
- Uppercase only for short metadata, never paragraphs.
- No letter-spacing on body text. Track only uppercase mono labels (0.08–0.18em).
- Keep line length to 45–75 characters in prose.
- Use tabular numbers for metrics when available (`font-variant-numeric: tabular-nums`).
- Put units in a smaller, muted span: `142 ms`, not `142 MILLISECONDS`.
- Do not hyphenate labels manually. Wrap on word boundaries.
- Do not centre long paragraphs. Centre only short node labels and titles.
- Keep labels editable. Do not convert text to paths.

## SVG text

```js
import { text, textBlock, eyebrow, heading } from "../src/svg/components.js";

eyebrow(72, 62, "System architecture");
heading(72, 112, "Platform overview", { size: 40, face: "display" });
text(72, 144, "Three layers, explicit interfaces.", {
  size: 14,
  fill: "var(--dt-text-muted)",
});
```

`text()` escapes content, so pass raw strings. `heading(..., { face: "display" })` uses Chakra Petch; omit it for Space Grotesk. Pass a data-URI `@font-face` through `svg(..., { fontFace })` for self-contained display type; the showcase and brand builders do this. Otherwise standalone SVG uses the local font when installed and falls back to Space Grotesk or Arial. Link `assets/css/tokens.css` in HTML output for the self-hosted files.

## Chart numerals

- Y-axis labels: mono, 9 px, muted, right-aligned.
- X-axis labels: mono, 9 px, muted, centred.
- Values on bars: 8–9 px, above the bar, never inside a short bar.
- Large KPI values: display face, 28–40 px, one decimal at most.
- Use `K`, `M`, `B` only when the unit is obvious; otherwise show the full number.
- Align decimal points within a column.

## Anti-patterns

- All-caps body copy.
- Decorative script or handwriting fonts.
- Mixing more than three families. Display, body and mono are the three; the tech face replaces display in a diagram, it does not join it.
- The tech face below 13 px, in sentences, or with lowercase source text.
- A local-only face in a committed or published file.
- Faux bold or faux italic.
- Text baked into an image.
- Labels smaller than 8 px in a 1600 px-wide SVG.
