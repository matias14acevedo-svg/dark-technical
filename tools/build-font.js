#!/usr/bin/env node
// Build the GreenSystems typeface from tools/font/glyphs.js:
//   assets/fonts/greensystems/greensystems-{solid,outline}.{otf,woff2}
// `--check` rebuilds in memory and fails when the committed files differ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { designGlyphs, styles, R } from "./font/glyphs.js";
import { contours } from "./font/outline.js";
import { buildTables, otf, readOtf, readWoff2, woff2 } from "./font/opentype.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets/fonts/greensystems");
const check = process.argv.includes("--check");

// Capitals are 90 high in the design grid and 700 units in the font.
const SCALE = 700 / 90;
const SIDE = 6;
const LICENSE_URL = "https://github.com/matias14acevedo-svg/greensystems/blob/main/LICENSE";

export const families = {
  solid: { family: "GreenSystems", postScript: "GreenSystems-Regular", file: "greensystems-solid" },
  outline: { family: "GreenSystems Outline", postScript: "GreenSystemsOutline-Regular", file: "greensystems-outline" },
};

const glyphName = (char) => (char === " " ? "space" : `uni${char.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);

export function buildFont(styleName) {
  const style = styles[styleName];
  const line = (style.line || 0) * SCALE;
  const scaled = (parts) => parts.map((part) => part.map(([x, y]) => [(x + SIDE) * SCALE, y * SCALE]));
  const glyphs = [{
    name: ".notdef",
    advance: Math.round((60 + 2 * SIDE) * SCALE),
    contours: contours(scaled([R(0, 0, 60, 90)]), 8 * SCALE),
  }];
  const cmap = new Map();
  for (const { char, W, parts } of designGlyphs(styleName)) {
    cmap.set(char.codePointAt(0), glyphs.length);
    glyphs.push({ name: glyphName(char), char, advance: Math.round((W + 2 * SIDE) * SCALE), contours: contours(scaled(parts), line) });
  }
  cmap.set(0xa0, cmap.get(0x20));
  const { family, postScript } = families[styleName];
  const names = {
    0: "Copyright (c) 2026 matias14acevedo-svg",
    1: family,
    2: "Regular",
    3: `2.000;NONE;${postScript}`,
    4: family,
    5: "Version 2.000",
    6: postScript,
    13: "PolyForm Noncommercial License 1.0.0, the licence of the GreenSystems repository. The GreenSystems name is not licensed.",
    14: LICENSE_URL,
  };
  const metrics = { ascender: 900, descender: -220, lineGap: 0, capHeight: 700, xHeight: Math.round(styles[styleName].small.H * SCALE), weight: 400 };
  const tables = buildTables({ glyphs, cmap, metrics, names });
  const font = otf(tables);
  return { glyphs, cmap, otf: font, woff2: woff2(font) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let stale = 0;
  fs.mkdirSync(outDir, { recursive: true });
  for (const styleName of Object.keys(families)) {
    const built = buildFont(styleName);
    for (const ext of ["otf", "woff2"]) {
      const file = path.join(outDir, `${families[styleName].file}.${ext}`);
      if (check) {
        // Brotli output differs between Node versions: compare what a WOFF2
        // decodes to, and the .otf byte for byte.
        const sameTables = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((tag) => b[tag] && a[tag].equals(b[tag]));
        const same = fs.existsSync(file) && (ext === "otf"
          ? fs.readFileSync(file).equals(built.otf)
          : sameTables(readWoff2(fs.readFileSync(file)), readOtf(built.otf)));
        if (!same) { stale += 1; console.error(`stale: ${path.relative(root, file)}`); }
      } else {
        fs.writeFileSync(file, built[ext]);
        console.log(`${path.relative(root, file)}  ${built.glyphs.length} glyphs  ${built[ext].length} bytes`);
      }
    }
  }
  if (stale) { console.error("Run `npm run build:font` to rebuild the typeface."); process.exit(1); }
  if (check) console.log("✓ GreenSystems typeface is up to date.");
}
