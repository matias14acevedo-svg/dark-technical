// The GreenSystems typeface: committed files, coverage and how the system uses it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { designGlyphs, styles } from "../tools/font/glyphs.js";
import { inset } from "../tools/font/outline.js";
import { readOtf, readWoff2 } from "../tools/font/opentype.js";
import { fontsFor, getFont } from "../src/svg/fonts.js";
import { renderDiagram } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";

const files = {
  solid: "assets/fonts/greensystems/greensystems-solid",
  outline: "assets/fonts/greensystems/greensystems-outline",
};
const spanish = "ÁÉÍÓÚÜÑáéíóúüñ¿¡«»";
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const required = ascii + spanish + "–—‘’“”·°€";

function cmapOf(tables) {
  const cmap = tables.cmap;
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i += 1) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const encoding = cmap.readUInt16BE(6 + i * 8);
    if (platform !== 3 || encoding !== 1) continue;
    const at = cmap.readUInt32BE(8 + i * 8);
    assert.equal(cmap.readUInt16BE(at), 4, "format 4 subtable");
    const segments = cmap.readUInt16BE(at + 6) / 2;
    const ends = at + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const map = new Map();
    for (let s = 0; s < segments; s += 1) {
      const end = cmap.readUInt16BE(ends + s * 2);
      const start = cmap.readUInt16BE(starts + s * 2);
      const delta = cmap.readUInt16BE(deltas + s * 2);
      for (let code = start; code <= end && code !== 0xffff; code += 1) map.set(code, (code + delta) & 0xffff);
    }
    return map;
  }
  throw new Error("no Windows Unicode cmap");
}

function namesOf(tables) {
  const name = tables.name;
  const count = name.readUInt16BE(2);
  const base = name.readUInt16BE(4);
  const out = {};
  for (let i = 0; i < count; i += 1) {
    const at = 6 + i * 12;
    const id = name.readUInt16BE(at + 6);
    const length = name.readUInt16BE(at + 8);
    const offset = name.readUInt16BE(at + 10);
    out[id] = Buffer.from(name.subarray(base + offset, base + offset + length)).swap16().toString("utf16le");
  }
  return out;
}

test("both cuts ship as OpenType CFF and WOFF2 with the same tables", () => {
  for (const [style, base] of Object.entries(files)) {
    const otf = fs.readFileSync(`${base}.otf`);
    assert.equal(otf.toString("latin1", 0, 4), "OTTO", `${style}: CFF OpenType`);
    const tables = readOtf(otf);
    for (const tag of ["CFF ", "OS/2", "cmap", "head", "hhea", "hmtx", "maxp", "name", "post"]) assert.ok(tables[tag], `${style}: ${tag}`);
    assert.equal(tables.head.readUInt16BE(18), 1000, "units per em");
    const woff = readWoff2(fs.readFileSync(`${base}.woff2`));
    assert.deepEqual(Object.keys(woff).sort(), Object.keys(tables).sort());
    for (const tag of Object.keys(tables)) assert.ok(woff[tag].equals(tables[tag]), `${style}: WOFF2 ${tag}`);
  }
});

test("the typeface covers ASCII, Spanish and the common signs", () => {
  for (const [style, base] of Object.entries(files)) {
    const tables = readOtf(fs.readFileSync(`${base}.otf`));
    const cmap = cmapOf(tables);
    const glyphs = tables.maxp.readUInt16BE(4);
    for (const char of required) {
      const glyph = cmap.get(char.codePointAt(0));
      assert.ok(glyph > 0 && glyph < glyphs, `${style} draws ${JSON.stringify(char)}`);
    }
    assert.equal(cmap.get(0xa0), cmap.get(0x20), "no-break space is a space");
    // Lowercase are small capitals: their own glyphs, not the capitals.
    assert.notEqual(cmap.get("a".codePointAt(0)), cmap.get("A".codePointAt(0)));
  }
});

test("the font files carry their family names and licence", () => {
  const solid = namesOf(readOtf(fs.readFileSync(`${files.solid}.otf`)));
  const outline = namesOf(readOtf(fs.readFileSync(`${files.outline}.otf`)));
  assert.equal(solid[1], "GreenSystems");
  assert.equal(outline[1], "GreenSystems Outline");
  for (const names of [solid, outline]) {
    assert.match(names[0], /matias14acevedo-svg/);
    assert.match(names[13], /PolyForm Noncommercial License 1\.0\.0/);
    assert.equal(names[2], "Regular");
  }
  assert.ok(fs.existsSync("assets/fonts/greensystems/README.md"));
});

test("every glyph is drawn from convex pieces at capital or small-capital height", () => {
  for (const style of Object.keys(styles)) {
    const glyphs = designGlyphs(style);
    assert.deepEqual(new Set(glyphs.map((g) => g.char)), new Set(required.replace(/[ ]/g, "")), style);
    for (const { char, parts, W } of glyphs) {
      assert.ok(W > 0, `${style} ${char}: width`);
      for (const part of parts) {
        let sign = 0;
        part.forEach(([x, y], index) => {
          const [bx, by] = part[(index + 1) % part.length];
          const [cx, cy] = part[(index + 2) % part.length];
          const cross = (bx - x) * (cy - by) - (by - y) * (cx - bx);
          if (Math.abs(cross) < 1e-9) return;
          if (!sign) sign = Math.sign(cross);
          assert.equal(Math.sign(cross), sign, `${style} ${JSON.stringify(char)}: a piece is not convex`);
        });
      }
    }
    const top = (char) => Math.max(...glyphs.find((g) => g.char === char).parts.flat().map((p) => p[1]));
    assert.equal(top("E"), styles[style].caps.H);
    assert.equal(top("e"), styles[style].small.H);
  }
});

test("the outline cut keeps a hollow only where a piece is thick enough", () => {
  const square = [[0, 0], [400, 0], [400, 400], [0, 400]];
  const hollow = inset(square, 40);
  assert.deepEqual(hollow.map(([x, y]) => [Math.round(x), Math.round(y)]), [[40, 40], [360, 40], [360, 360], [40, 360]]);
  // A chamfer wider than the stroke loses its short edge instead of folding.
  const chamfered = [[0, 0], [190, 0], [190, 10], [10, 190], [0, 190]];
  assert.ok(inset(chamfered, 40));
  assert.equal(inset([[0, 0], [60, 0], [60, 400], [0, 400]], 40), null);
});

test("text nodes use the brand faces and exports embed them", () => {
  const spec = {
    title: "Brand", width: 600, height: 300,
    nodes: [
      { id: "a", type: "text", label: "GreenSystems", font: "brand", x: 40, y: 40, width: 500, height: 80 },
      { id: "b", type: "text", label: "GREEN", font: "brandOutline", x: 40, y: 160, width: 500, height: 100 },
    ],
  };
  assert.equal(validateSpec(spec).ok, true, JSON.stringify(validateSpec(spec).errors));
  const svg = renderDiagram(spec);
  assert.match(svg, /--dt-font-brand:"GreenSystems"/);
  assert.match(svg, /font-family="var\(--dt-font-brand\)"/);
  assert.match(svg, /font-family="var\(--dt-font-brand-outline\)"/);
  assert.deepEqual(fontsFor(svg), ["chakra-petch", "greensystems", "greensystems-outline"]);
  // A document that picks the face for a role brings that file instead.
  assert.deepEqual(fontsFor(svg, { brand: "chakra-petch" }), ["chakra-petch", "greensystems-outline"]);
  assert.equal(validateSpec({ ...spec, fonts: { display: "greensystems" } }).ok, true);
  assert.equal(getFont("greensystems").license, "PolyForm-Noncommercial-1.0.0");
});

test("brand text wraps for its wide letters", () => {
  const line = (font) => ({
    title: "Wrap", width: 700, height: 300,
    nodes: [{ id: "a", type: "text", label: "GreenSystems Señal Qué tal Año 2026", font, size: 32, x: 20, y: 20, width: 660, height: 260 }],
  });
  const lines = (svg) => (svg.match(/<text [^>]*font-family="var\(--dt-font-(brand|body)\)"/g) || []).length;
  assert.ok(lines(renderDiagram(line("brand"))) > lines(renderDiagram(line("body"))), "brand text takes more lines than body text");
});
