// Documents with several sheets: format, validation, rendering, the
// interactive presentation and the editor's sheet operations.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import {
  documentKeys, flattenSingle, isPaged, mergePages, pageCount, pageName, pageSpec, pageSpecs, setPageSpec, toPaged,
} from "../src/generator/pages.js";
import { validateSpec } from "../src/generator/validate.js";
import { buildSequence, renderDiagram } from "../src/generator/render.js";
import { interactiveData, renderInteractive } from "../src/generator/interactive.js";
import * as M from "../src/editor/model.js";
import { dictionaryKeys } from "../editor/i18n.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const node = (id, x = 40, y = 40) => ({ id, label: id.toUpperCase(), x, y, width: 160, height: 64 });
const doc = () => ({
  title: "Deck",
  description: "Three sheets",
  lang: "es",
  pages: [
    { name: "Cover", width: 800, height: 450, nodes: [node("a"), node("b", 300)], edges: [{ from: "a", to: "b" }] },
    { name: "Flow", width: 1200, height: 600, motion: "build", nodes: [node("a"), node("c", 400)], edges: [{ from: "a", to: "c", points: [[200, 72], [400, 72]] }], slides: [{ title: "Start", focus: ["a"] }, { title: "All" }] },
    { width: 800, height: 450, nodes: [node("z")], annotations: [{ text: "ILLUSTRATIVE", x: 10, y: 20 }], legend: { items: [{ label: "Flow" }] } },
  ],
});
const clean = (markup) => assert.doesNotMatch(markup, /NaN|undefined|\[object Object\]/);

test("a document with pages gives each sheet as a full specification", () => {
  const d = doc();
  assert.ok(isPaged(d));
  assert.equal(pageCount(d), 3);
  assert.equal(pageCount({ title: "x", nodes: [] }), 1);
  const second = pageSpec(d, 1);
  assert.equal(second.title, "Deck", "shared fields come from the document");
  assert.equal(second.lang, "es");
  assert.equal(second.name, "Flow");
  assert.equal(second.width, 1200);
  assert.deepEqual(second.nodes.map((item) => item.id), ["a", "c"]);
  assert.equal(pageSpec(d, 99).name, undefined, "an index past the end gives the last sheet");
  assert.equal(pageSpecs(d).length, 3);
  assert.equal(pageName(d, 0), "Cover");
  assert.equal(pageName(d, 2), null);
  const single = { title: "One", nodes: [node("a")] };
  assert.equal(pageSpec(single, 0), single, "a plain specification is its own only sheet");
});

test("writing a sheet back keeps shared fields on the document", () => {
  const d = doc();
  const next = setPageSpec(d, 1, { ...pageSpec(d, 1), title: "Renamed deck", nodes: [node("q")], lang: undefined });
  assert.equal(next.title, "Renamed deck");
  assert.equal(next.lang, undefined, "a shared field removed on a sheet is removed from the document");
  assert.equal(next.pages[1].title, undefined);
  assert.deepEqual(next.pages[1].nodes.map((item) => item.id), ["q"]);
  assert.equal(d.pages[1].nodes.length, 2, "input is not mutated");
  for (const key of documentKeys) assert.equal(next.pages[1][key], undefined, key);

  const paged = toPaged({ title: "One", lang: "es", width: 900, nodes: [node("a")] }, "First");
  assert.deepEqual(paged, { title: "One", lang: "es", pages: [{ width: 900, nodes: [node("a")], name: "First" }] });
  assert.deepEqual(flattenSingle(paged), { title: "One", lang: "es", width: 900, nodes: [node("a")] });
});

test("the validator checks every sheet and reports paths per sheet", () => {
  assert.deepEqual(validateSpec(doc()).errors, []);
  const broken = doc();
  broken.nodes = [node("x")];
  broken.pages[0].title = "Not here";
  broken.pages[1].nodes[1].label = "";
  broken.pages[2].name = "";
  broken.pages.push(7);
  const errors = validateSpec(broken).errors;
  assert.ok(errors.includes("nodes: belongs inside a page when the document has pages"), errors.join("\n"));
  assert.ok(errors.includes("pages[0].title: is shared by every page; set it on the document"));
  assert.ok(errors.includes("pages[1].nodes[1].label: is required"));
  assert.ok(errors.includes("pages[2].name: must be a non-empty string"));
  assert.ok(errors.includes("pages[3]: must be an object"));
  assert.deepEqual(validateSpec({ title: "x", pages: [] }).errors, ["pages: must be a non-empty array"]);
  const sharedOnce = validateSpec({ ...doc(), title: "" }).errors;
  assert.deepEqual(sharedOnce.filter((error) => error.startsWith("title")), ["title: is required"], "shared errors are reported once");
});

test("merging lays the sheets out one under another with prefixed ids", () => {
  const { spec, sheets } = mergePages(doc(), { buildSequence });
  assert.equal(sheets.length, 3);
  assert.ok(sheets[1].y > sheets[0].y + sheets[0].height, "sheets do not overlap");
  assert.equal(spec.width, 1200 + 128);
  for (const sheet of sheets) assert.equal(sheet.x, Math.round((spec.width - sheet.width) / 2), "sheets are centred");
  assert.deepEqual(spec.nodes.map((item) => item.id), ["p1-a", "p1-b", "p2-a", "p2-c", "p3-z"]);
  const moved = spec.nodes.find((item) => item.id === "p2-c");
  assert.equal(moved.x, 400 + sheets[1].x);
  assert.equal(moved.y, 40 + sheets[1].y);
  const edge = spec.edges[1];
  assert.deepEqual([edge.from, edge.to], ["p2-a", "p2-c"]);
  assert.deepEqual(edge.points[0], [200 + sheets[1].x, 72 + sheets[1].y]);
  assert.equal(edge.animate, "draw", "a sheet's build becomes explicit motion");
  assert.equal(spec.nodes.find((item) => item.id === "p2-a").animate, "reveal");
  assert.equal(spec.nodes.find((item) => item.id === "p1-a").animate, undefined, "sheets without motion stay still");
  assert.equal(spec.motion, undefined);
  assert.equal(spec.legend.length, 1);
  assert.equal(spec.annotations[0].y, 20 + sheets[2].y);

  assert.deepEqual(spec.slides.map((slide) => slide.title), ["Cover", "Start", "All", "3"]);
  assert.deepEqual(spec.slides[0].box, { x: sheets[0].x, y: sheets[0].y, w: 800, h: 450 }, "a sheet without slides gets one that frames it");
  assert.deepEqual(spec.slides[1].focus, ["p2-a"]);
  assert.deepEqual(spec.slides[1].within, { x: sheets[1].x, y: sheets[1].y, w: 1200, h: 600 });
  assert.deepEqual(spec.slides[2].focus, ["p2-a", "p2-c"], "a slide without focus shows its whole sheet");
  assert.ok(spec.slides[2].box);
});

test("a document with pages renders every sheet, and each sheet alone", () => {
  const d = doc();
  const all = renderDiagram(d);
  clean(all);
  assert.equal((all.match(/class="dt-sheet"/g) || []).length, 3);
  assert.match(all, /01 · COVER/);
  assert.match(all, /<rect width="100%" height="100%" fill="var\(--dt-surface\)"\/>/);
  const one = renderDiagram(pageSpec(d, 1), { format: "9:16" });
  clean(one);
  assert.doesNotMatch(one, /dt-sheet/);
  assert.match(one, /width="1080" height="1920"/);
});

test("the interactive page presents sheet by sheet and exports the document", () => {
  const d = doc();
  const data = interactiveData(mergePages(d, { buildSequence }).spec);
  assert.equal(data.slides.length, 4);
  assert.ok(data.slides[0].box && data.slides[1].within);
  const page = renderInteractive(d);
  clean(page.replace(/<script>[\s\S]*<\/script>/, ""));
  assert.equal((page.match(/data-slide-dot=/g) || []).length, 4);
  assert.equal((page.match(/data-sheet=/g) || []).length, 3);
  const json = JSON.parse(page.match(/<script type="application\/json" id="dti-data">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(json.spec, d, "the JSON export is the document as written");
});

test("sheet operations add, copy, move, rename and remove without mutating", () => {
  const start = { title: "Doc", width: 640, height: 360, nodes: [node("a")] };
  const added = M.addPage(start, { name: "Two", firstName: "One" });
  assert.equal(start.pages, undefined, "input is not mutated");
  assert.equal(added.index, 1);
  assert.deepEqual(added.spec.pages.map((page) => page.name), ["One", "Two"]);
  assert.deepEqual([added.spec.pages[1].width, added.spec.pages[1].height], [640, 360], "a new sheet takes the size of the one before");

  const copied = M.duplicatePage(added.spec, 0, { name: "One copy" });
  assert.deepEqual(copied.spec.pages.map((page) => page.name), ["One", "One copy", "Two"]);
  assert.notEqual(copied.spec.pages[1].nodes, copied.spec.pages[0].nodes);

  const moved = M.movePage(copied.spec, 2, -2);
  assert.deepEqual(moved.pages.map((page) => page.name), ["Two", "One", "One copy"]);
  assert.deepEqual(M.movePage(moved, 0, -1).pages.map((page) => page.name), ["Two", "One", "One copy"], "moving past the edge changes nothing");

  const renamed = M.renamePage(moved, 1, "  Intro ");
  assert.equal(renamed.pages[1].name, "Intro");
  assert.equal(M.renamePage(renamed, 1, "").pages[1].name, undefined);
  assert.deepEqual(M.renamePage(start, 0, "Solo").pages.map((page) => page.name), ["Solo"], "naming a plain specification gives it one sheet");

  const fewer = M.removePage(M.removePage(renamed, 0), 0);
  assert.equal(fewer.pages, undefined, "one sheet left becomes a plain specification");
  assert.deepEqual(fewer.nodes.map((item) => item.id), ["a"]);
  assert.deepEqual(M.removePage(start, 0), start, "the last sheet stays");

  const edited = M.setPage(added.spec, 1, { ...M.pageAt(added.spec, 1), nodes: [node("n")] });
  assert.deepEqual(edited.pages[1].nodes.map((item) => item.id), ["n"]);
  assert.deepEqual(validateSpec(edited).errors, []);
});

test("the sheets example validates and the editor strings exist in both languages", () => {
  const example = JSON.parse(read("examples/sheets-deck.json"));
  assert.deepEqual(validateSpec(example).errors, []);
  assert.equal(pageCount(example), 3);
  clean(renderDiagram(example));
  for (const key of ["sheets.add", "sheets.default", "sheets.copy", "sheets.duplicate", "sheets.left", "sheets.right", "sheets.delete", "f.sheetName", "menu.sheetNote"]) {
    assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
  }
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  assert.equal(schema.properties.pages.items.$ref, "#/$defs/page");
  assert.deepEqual(schema.anyOf, [{ required: ["nodes"] }, { required: ["pages"] }]);
  for (const key of ["name", "width", "height", "motion", "nodes", "edges", "slides"]) assert.ok(schema.$defs.page.properties[key], key);
  for (const key of documentKeys) assert.equal(schema.$defs.page.properties[key], undefined, key);
});
