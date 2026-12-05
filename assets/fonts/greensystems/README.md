# GreenSystems typeface

The letters of the GreenSystems logo, redrawn as a complete typeface in two cuts:

| File | Family | Looks like |
| --- | --- | --- |
| `greensystems-solid.otf` / `.woff2` | GreenSystems | SYSTEMS: solid letters |
| `greensystems-outline.otf` / `.woff2` | GreenSystems Outline | GREEN: hollow letters drawn with a line |

Install the `.otf` files on a computer (double-click → Install on Windows, Font Book on macOS). Web pages use the `.woff2` files; `assets/css/tokens.css` already loads them as `--dt-font-brand` and `--dt-font-brand-outline`.

## What it covers

- Capitals A–Z. Lowercase a–z are small capitals: the same letters, 80 % high.
- Digits 0–9 (the zero has a slash).
- Spanish: Á É Í Ó Ú Ü Ñ and á é í ó ú ü ñ, ¿ ¡, « ».
- Every ASCII sign, and – — ‘ ’ “ ” · ° €.

No kerning and no other languages' accents yet.

## How it was drawn

The logo holds only eight different letters: G R E N in outline and S Y T M solid. They were measured on the traced logo (`src/svg/logo.js`): capitals 89 high, horizontal bars 20–21, stems 22, outer corner chamfers 16–18, the free ends of bars cut on a `/` slant (T, the middle arm of E, the bar of G), wide letters. Every other letter follows the same rules: corners where two strokes meet are chamfered, stroke ends are square or slanted, and letters built on a bowl (B, D, P, R) keep the square left corners of the logo's R. The outline cut is heavier, like GREEN, and keeps a line of 5.5 inside the solid shape.

The design lives in `tools/font/glyphs.js` as convex pieces on a grid where capitals are 90 high. `npm run build:font` turns them into contours (`tools/font/outline.js`) and writes the CFF OpenType and WOFF2 files (`tools/font/opentype.js`) without any dependency. `npm run check` fails when the committed files no longer match the design.

## Licence

PolyForm Noncommercial 1.0.0, like the rest of the repository: see [`LICENSE`](../../../LICENSE). Copyright (c) 2026 matias14acevedo-svg. The font files say so in their name table. Versions up to 2.0.0 were released under the MIT License. The GreenSystems name is not licensed with the font: see [`TRADEMARKS.md`](../../../TRADEMARKS.md).
