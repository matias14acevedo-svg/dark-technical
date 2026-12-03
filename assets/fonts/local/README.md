# Local fonts

Fonts in this directory are **not part of the repository**. Everything here except this file is ignored by git.

Use it for typefaces you are allowed to use on your own machine but not to redistribute: freeware without a redistribution grant, personal-use fonts, and commercial fonts you have licensed.

## Registered local faces

`src/svg/fonts.js` already knows these ids. Drop the file here with the exact name and the generator will embed it.

| Id | File | Licence in the font file | Accents (ñ á é) |
|---|---|---|---|
| `terminator-real-nfi` | `terminator-real-nfi.ttf` | "FREEWARE", © 2002 Thomas W. Otto / Norfok — no redistribution grant | no |
| `tourner` | `tourner.ttf` | © 2020 Vladimir Nikolic, all rights reserved; embedding limited to preview and print | no |
| `futuristic-armour` | `futuristic-armour.otf` | © 2018 Chequered Ink, all rights reserved; the file states no licence | no |

## Using a local face

```json
{ "title": "PLATFORM OVERVIEW", "fonts": { "display": "terminator-real-nfi" }, "nodes": [] }
```

```bash
npm run generate -- my-diagram.json --svg
npm run fonts:preview        # dist/typography-local.html with every face found on disk
```

- The CLI embeds the font in the output, so the file renders anywhere. **That output now contains the font.** Check the font's licence before you publish or send it.
- These three faces have no accented characters. Accented letters fall back to Chakra Petch, which looks inconsistent: keep titles unaccented or use a bundled face.
- If the file is missing, the output falls back to the bundled display face. Nothing breaks.

## Adding another face

1. Copy the file here.
2. Add an entry to `fontCatalog` in `src/svg/fonts.js` with `bundled: false`.
3. Run `npm run check`.

Never move a font out of this directory into `assets/fonts/` unless its licence allows redistribution, and keep the licence file next to it.
