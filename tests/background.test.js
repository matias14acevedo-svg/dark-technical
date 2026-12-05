// Sheet backgrounds: solid, transparent, dots, grid and coordinates.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { backdrop, backgroundOf, backgroundPatternIds } from "../src/svg/components.js";
import { renderDiagram } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";
import { pageKeys, pageSpec } from "../src/generator/pages.js";

const schema = JSON.parse(fs.readFileSync("schema/diagram.schema.json", "utf8"));
const nodes = [{ id: "a", label: "A", x: 40, y: 40 }];
const sheet = (background) => ({ title: "Background", width: 400, height: 240, nodes, ...(background === undefined ? {} : { background }) });
const baseRect = (svg) => /<\/style><rect width="100%" height="100%" fill="([^"]*)"\/>/.exec(svg)[1];

test("a sheet is solid by default and the patterns have their spacing", () => {
  assert.deepEqual(backgroundPatternIds, ["solid", "none", "dots", "grid", "coordinates"]);
  assert.deepEqual(backgroundOf(undefined), { pattern: "solid", size: null });
  assert.deepEqual(backgroundOf("dots"), { pattern: "dots", size: 24 });
  assert.deepEqual(backgroundOf("grid"), { pattern: "grid", size: 16 });
  assert.deepEqual(backgroundOf({ pattern: "grid", size: 1000 }), { pattern: "grid", size: 200 });
  assert.deepEqual(backgroundOf("stripes"), { pattern: "solid", size: null });
  assert.equal(backdrop(0, 0, 100, 100, "solid"), "");
  assert.equal(backdrop(0, 0, 100, 100, "none"), "");
  // The default drawing has no pattern (the example SVGs stay as they were: npm run check).
  for (const value of [undefined, "solid"]) assert.doesNotMatch(renderDiagram(sheet(value)), /dt-backdrop|<pattern/);
  assert.equal(baseRect(renderDiagram(sheet())), "var(--dt-canvas)");
});

test("transparent sheets have no background", () => {
  const svg = renderDiagram(sheet("none"));
  assert.equal(baseRect(svg), "none");
  assert.doesNotMatch(svg, /dt-backdrop/);
});

test("dots, grid and coordinates draw a pattern scoped to the drawing", () => {
  for (const pattern of ["dots", "grid", "coordinates"]) {
    const svg = renderDiagram(sheet(pattern));
    assert.equal(baseRect(svg), "var(--dt-canvas)", pattern);
    const ref = /<rect x="0" y="0" width="400" height="240" fill="url\(#([^)]+)\)"\/>/.exec(svg);
    assert.ok(ref, `${pattern}: backdrop rect`);
    assert.match(svg, new RegExp(`<pattern id="${ref[1]}"`), `${pattern}: its pattern is defined`);
    assert.doesNotMatch(svg, /url\(#dt-bg-/, `${pattern}: no unscoped reference`);
    // The pattern sits behind everything else.
    assert.ok(svg.indexOf("dt-backdrop") < svg.indexOf('data-node') || !svg.includes("data-node"));
    assert.ok(svg.indexOf("dt-backdrop") < svg.indexOf(">A<"), `${pattern}: behind the nodes`);
  }
  assert.match(renderDiagram(sheet({ pattern: "dots", size: 40 })), /width="40" height="40" patternUnits="userSpaceOnUse"/);
  // Only palette colours.
  for (const pattern of ["dots", "grid", "coordinates"]) {
    const markup = backdrop(0, 0, 400, 240, pattern);
    for (const [, color] of markup.matchAll(/(?:fill|stroke)="(?!url|none)([^"]+)"/g)) assert.match(color, /^var\(--dt-(line|line-strong)\)$/, color);
  }
});

test("coordinates number every fifth line in sheet units, also inside a format", () => {
  const marks = backdrop(0, 0, 400, 240, "coordinates");
  const numbers = [...marks.matchAll(/>(\d+)<\/text>/g)].map((match) => Number(match[1]));
  assert.deepEqual(numbers, [80, 160, 240, 320, 80, 160, 0]);
  const framed = renderDiagram(sheet("coordinates"), { format: "1:1" });
  assert.match(framed, /<g transform="translate\([^)]*\) scale\([^)]*\)"><g class="dt-backdrop" data-background="coordinates"/);
});

test("each sheet of a document keeps its own background", () => {
  const doc = { title: "Sheets", pages: [{ width: 400, height: 240, background: "grid", nodes }, { width: 400, height: 240, background: "none", nodes }, { width: 400, height: 240, nodes }] };
  assert.equal(validateSpec(doc).ok, true, JSON.stringify(validateSpec(doc).errors));
  assert.equal(pageSpec(doc, 0).background, "grid");
  assert.ok(pageKeys.includes("background"));
  const svg = renderDiagram(doc);
  assert.equal((svg.match(/class="dt-backdrop"/g) || []).length, 1, "only the grid sheet has a pattern");
  assert.match(svg, /data-sheet="1"><rect [^>]*fill="none"[^>]*stroke-dasharray="4 4"/, "the transparent sheet is an outline");
  // Patterns start at each sheet's corner.
  assert.match(svg, /<pattern id="[^"]*-bg-grid-16-\d+-\d+" x="\d+" y="\d+"/);
});

test("the background validates and is in the schema", () => {
  for (const value of backgroundPatternIds) assert.equal(validateSpec(sheet(value)).ok, true, value);
  assert.equal(validateSpec(sheet({ pattern: "dots", size: 32 })).ok, true);
  assert.equal(validateSpec(sheet("stripes")).ok, false);
  assert.equal(validateSpec(sheet({ pattern: "grid", size: 2 })).ok, false);
  assert.equal(validateSpec(sheet({ pattern: "grid", colour: "red" })).ok, false);
  assert.equal(schema.properties.background.$ref, "#/$defs/background");
  assert.equal(schema.$defs.page.properties.background.$ref, "#/$defs/background");
  assert.deepEqual(schema.$defs.background.oneOf[0].enum, backgroundPatternIds);
});
