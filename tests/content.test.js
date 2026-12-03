// Content nodes (text, geometry, icons, charts, tables), export formats, the
// ZIP writer, the editor's text operations and its two interface languages.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { inflateRawSync } from "node:zlib";

import { svg, textMotionStyles } from "../src/svg/components.js";
import {
  richText, textWords, textSentences, resolveMarks, textMotionOptions, textMotionDuration, textColors,
} from "../src/svg/text.js";
import { geometry, geometryIds, geometryInsets } from "../src/svg/geometry.js";
import * as library from "../src/svg/index.js";
import { renderDiagram, renderHtml } from "../src/generator/render.js";
import { validateSpec, nodeTypes, chartKinds, formatIds } from "../src/generator/validate.js";
import { exportFormats, fitToFormat, formatSlug, getFormat } from "../src/generator/formats.js";
import { createZip, crc32 } from "../src/generator/zip.js";
import * as M from "../src/editor/model.js";
import { dictionaryKeys, languages, setLang, t, nameOf, labelOf } from "../editor/i18n.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const spec = (nodes, extra = {}) => ({ title: "Test", description: "Test", width: 800, height: 600, nodes, edges: [], ...extra });
const clean = (markup) => {
  assert.doesNotMatch(markup, /NaN|undefined|\[object Object\]/);
  return markup;
};

// ── Text ─────────────────────────────────────────────────────────────────
test("text splits into words, sentences and paragraphs", () => {
  const words = textWords("Ship it. Then measure!\nAgain");
  assert.deepEqual(words.map((word) => word.text), ["Ship", "it.", "Then", "measure!", "Again"]);
  assert.deepEqual(words.map((word) => word.sentence), [0, 0, 1, 1, 2]);
  assert.deepEqual(words.map((word) => word.paragraph), [0, 0, 0, 0, 1]);
  assert.deepEqual(textSentences("One two\nthree. Four"), ["One two", "three.", "Four"]);
  assert.deepEqual(textWords("   "), []);
});

test("marks colour words, sentences and phrases; later marks win", () => {
  const words = textWords("Zero downtime deploys. Every time, zero downtime.");
  const styles = resolveMarks(words, [
    { unit: "sentence", index: 1, color: "lineStrong" },
    { match: "zero downtime", color: "accent", weight: 700 },
    { unit: "word", index: 0, color: "text" },
    { unit: "word", index: 2, color: "danger" },
    { unit: "word", index: 2, weight: 450 },
  ]);
  assert.deepEqual(styles[0], { color: "text", weight: 700 });
  assert.deepEqual(styles[1], { color: "accent", weight: 700 });
  assert.deepEqual(styles[2], {}, "colours outside the palette and odd weights are ignored");
  assert.deepEqual(styles[3], { color: "lineStrong" });
  assert.deepEqual(styles[5], { color: "accent", weight: 700 }, "match ignores case and punctuation");
});

test("rich text draws marks only with palette colours", () => {
  const markup = clean(richText(0, 0, 400, 100, "Plain then bright", { marks: [{ unit: "word", index: 2, color: "accent", weight: 700 }] }));
  assert.match(markup, /<tspan fill="var\(--dt-accent\)" font-weight="700">bright<\/tspan>/);
  assert.doesNotMatch(markup, /dt-anim/);
  assert.equal(Object.keys(textColors).length, 8);
  for (const value of Object.values(textColors)) assert.match(value, /^var\(--dt-[a-z-]+\)$/);
  assert.equal(richText(0, 0, 100, 20, ""), "");
});

test("rich text wraps, aligns and escapes", () => {
  const markup = clean(richText(10, 0, 120, 200, "one two three four five six <b>", { size: 20, align: "middle" }));
  assert.ok(markup.split("<text ").length - 1 > 1, "long text wraps onto several lines");
  assert.match(markup, /text-anchor="middle"/);
  assert.match(markup, /x="70"/);
  assert.match(markup, /&lt;b&gt;/);
});

test("text appears by word, sentence, line or letter", () => {
  const byWord = richText(0, 0, 600, 60, "A B C", { motion: { by: "word", step: 0.5 } });
  assert.deepEqual([...byWord.matchAll(/animation-delay:([\d.]+)s/g)].map((match) => Number(match[1])), [0, 0.5, 1]);
  assert.match(byWord, /dt-anim-text dt-anim-text-fade/);

  const bySentence = richText(0, 0, 600, 60, "One two. Three", { motion: "sentence", baseDelay: 1 });
  assert.deepEqual([...bySentence.matchAll(/animation-delay:([\d.]+)s/g)].map((match) => Number(match[1])), [1, 1, 1.7]);

  const byLetter = richText(0, 0, 600, 60, "ab c", { motion: { by: "letter" } });
  assert.equal((byLetter.match(/dt-anim-text-type/g) || []).length, 3);

  const rise = richText(0, 0, 600, 60, "Lift me", { motion: { by: "word", effect: "rise" } });
  assert.match(rise, /class="dt-anim-text-rise"/);

  const ink = richText(0, 0, 600, 60, "Ink me", { motion: { by: "word", effect: "ink" } });
  assert.match(ink, /dt-anim-text-ink/);

  assert.equal(textMotionOptions("nope"), null);
  assert.equal(textMotionOptions({ by: "letter" }).effect, "type");
  assert.equal(textMotionDuration("A B C", { by: "word", step: 0.5 }), 1.5);
  assert.equal(textMotionDuration("A B C", null), 0);
});

test("text motion CSS is added only when used, and stops for reduced motion", () => {
  const still = svg(richText(0, 0, 200, 40, "Still"), { width: 200, height: 40, title: "t", description: "d" });
  assert.doesNotMatch(still, /dt-text-fade/);
  const moving = svg(richText(0, 0, 200, 40, "Moving", { motion: "word" }), { width: 200, height: 40, title: "t", description: "d" });
  assert.ok(moving.includes(textMotionStyles));
  assert.match(textMotionStyles, /prefers-reduced-motion/);
  for (const name of ["dt-text-fade", "dt-text-ink", "dt-text-type", "dt-text-rise"]) assert.match(textMotionStyles, new RegExp(`@keyframes ${name}`));
});

// ── Geometry and the library index ───────────────────────────────────────
test("every geometric shape renders and insets stay inside its box", () => {
  for (const id of geometryIds) {
    const markup = clean(geometry(id, 10, 20, 120, 80, "Label", { accent: true }));
    assert.match(markup, /<(path|rect|ellipse|circle|polygon|line|g)\b/, id);
    const inset = geometryInsets(id, 120, 80);
    if (inset) for (const value of Object.values(inset)) assert.ok(value >= 0 && value <= 120, `${id} inset ${value}`);
  }
  assert.equal(typeof library.richText, "function");
  assert.equal(typeof library.geometry, "function");
});

// ── Generator ────────────────────────────────────────────────────────────
const contentNodes = [
  { id: "t", type: "text", x: 20, y: 20, width: 400, height: 80, label: "Hello world. Again.", marks: [{ match: "world", color: "accent" }], textMotion: { by: "word", effect: "rise" } },
  ...geometryIds.map((type, index) => ({ id: `g${index}`, type, x: 20 + (index % 6) * 120, y: 120 + Math.floor(index / 6) * 100, width: 100, height: 80, label: type })),
  { id: "i1", type: "icon", icon: "cloud", x: 20, y: 340, width: 80, height: 96, label: "Cloud", caption: true },
  { id: "i2", type: "icon", icon: "database", variant: "badge", x: 120, y: 340, width: 80, height: 96, label: "DB" },
  { id: "i3", type: "icon", icon: "server", variant: "plain", x: 220, y: 340, width: 80, height: 96, label: "Server" },
  ...chartKinds.map((chart, index) => ({ id: `c${index}`, type: "chart", chart, x: 20 + index * 150, y: 450, width: 140, height: 140, label: chart, values: chart === "line" ? [[1, 3, 2], [2, 2, 4]] : [3, 5, 2], labels: ["A", "B", "C"] })),
  { id: "d", type: "data-table", x: 340, y: 20, width: 300, height: 100, label: "Data", columns: ["Name", "Value"], data: [["A", 1], ["B", true]], highlight: 0 },
  { id: "m", type: "matrix", x: 340, y: 20, width: 300, height: 100, label: "Matrix", columns: ["", "X", "Y"], data: [["Row", "yes", "partial"], ["Two", "no", "~"]] },
  { id: "r", type: "raci", x: 340, y: 20, width: 300, height: 120, label: "RACI", columns: ["Task", "Ana", "Leo"], data: [["Ship", "R", "A"]], legend: true },
  { id: "p", type: "roster", x: 340, y: 20, width: 300, height: 120, label: "Team", people: [{ name: "Ana", role: "Lead", status: "active", lead: true }, { name: "Leo", team: "Data", status: "away" }] },
];

test("content nodes validate and render without placeholders leaking", () => {
  for (const type of ["text", "icon", "chart", "data-table", "matrix", "raci", "roster", ...geometryIds]) assert.ok(nodeTypes.includes(type), type);
  const document = spec(contentNodes, { edges: [{ from: "g0", to: "g1" }, { from: "i1", to: "c0" }] });
  const result = validateSpec(document);
  assert.deepEqual(result.errors, []);
  const markup = clean(renderDiagram(document));
  assert.match(markup, /dt-anim-text/);
  assert.match(markup, /dt-rich-text/);
  for (const forbidden of ["--dt-info", "--dt-warning", "--dt-danger"]) {
    assert.ok(!markup.replace(/<style>[\s\S]*?<\/style>/g, "").includes(forbidden), `content nodes use only the main palette (${forbidden})`);
  }
});

test("the validator explains broken content nodes", () => {
  const errors = (node) => validateSpec(spec([{ id: "x", x: 0, y: 0, width: 100, height: 60, ...node }])).errors.join("\n");
  assert.match(errors({ type: "icon" }), /icon/);
  assert.match(errors({ type: "icon", icon: "no-such-icon" }), /icon/);
  assert.match(errors({ type: "chart", chart: "bar", values: [] }), /values/);
  assert.match(errors({ type: "chart", chart: "pie", values: [1] }), /chart/);
  assert.match(errors({ type: "data-table", columns: ["Only"] }), /columns/);
  assert.match(errors({ type: "data-table", columns: ["A", "B"], data: [[{}]] }), /data/);
  assert.match(errors({ type: "data-table", columns: ["A", "B"], highlight: -1 }), /highlight/);
  assert.match(errors({ type: "roster", people: [{ role: "No name" }] }), /name/);
  assert.match(errors({ type: "text", label: "x", color: "danger" }), /color/);
  assert.match(errors({ type: "text", label: "x", marks: [{ unit: "line", index: 0, color: "accent" }] }), /unit/);
  assert.match(errors({ type: "text", label: "x", textMotion: { by: "paragraph" } }), /textMotion|by/);
  assert.match(errors({ type: "text", label: "x", textMotion: { by: "word", effect: "spin" } }), /effect/);
});

test("the JSON schema lists the content node types and fields", () => {
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  const node = schema.$defs.node;
  assert.deepEqual([...node.properties.type.enum].sort(), [...nodeTypes].sort());
  for (const field of ["size", "weight", "font", "color", "align", "valign", "lineHeight", "tracking", "uppercase", "marks", "textMotion", "variant", "caption", "chart", "values", "labels", "max", "center", "columns", "data", "highlight", "legend", "people"]) {
    assert.ok(node.properties[field], `schema node field ${field}`);
  }
  for (const def of ["mark", "textMotion", "person"]) assert.ok(schema.$defs[def], `schema $defs.${def}`);
});

// ── Formats ──────────────────────────────────────────────────────────────
test("the five export formats have the expected sizes", () => {
  assert.deepEqual(exportFormats.map((format) => [format.id, format.width, format.height]), [
    ["1:1", 1080, 1080], ["16:9", 1920, 1080], ["9:16", 1080, 1920], ["3:4", 1080, 1440], ["4:5", 1080, 1350],
  ]);
  assert.deepEqual(formatIds, exportFormats.map((format) => format.id));
  assert.equal(formatSlug("9:16"), "9x16");
  assert.equal(getFormat("2:1"), null);
  assert.equal(fitToFormat(100, 100, "2:1"), null);
});

test("a diagram fits each format centred and unstretched", () => {
  for (const { id, width, height } of exportFormats) {
    const fit = fitToFormat(1280, 720, id);
    const pad = Math.round(Math.min(width, height) * 0.04);
    assert.equal(fit.width, width);
    assert.equal(fit.height, height);
    assert.ok(1280 * fit.scale <= width - pad * 2 + 0.01 && 720 * fit.scale <= height - pad * 2 + 0.01, id);
    assert.ok(Math.abs(fit.x * 2 + 1280 * fit.scale - width) < 0.01, `${id} centred horizontally`);
    assert.ok(Math.abs(fit.y * 2 + 720 * fit.scale - height) < 0.01, `${id} centred vertically`);
  }
  const markup = renderDiagram(spec(contentNodes.slice(0, 3)), { format: "9:16" });
  assert.match(markup, /^<svg[^>]*width="1080" height="1920" viewBox="0 0 1080 1920"/);
  assert.match(markup, /<g transform="translate\([\d. ]+\) scale\([\d.]+\)">/);
  assert.match(renderHtml(spec(contentNodes.slice(0, 1)), { format: "1:1" }), /viewBox="0 0 1080 1080"/);
  assert.doesNotMatch(renderDiagram(spec(contentNodes.slice(0, 1))), /<g transform="translate/, "no format, no wrapper");
});

// ── ZIP ──────────────────────────────────────────────────────────────────
function readZip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50, "end of central directory");
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files = [];
  for (let index = 0; index < count; index += 1) {
    assert.equal(view.getUint32(at, true), 0x02014b50);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extra = view.getUint16(at + 30, true);
    const comment = view.getUint16(at + 32, true);
    const offset = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    const local = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    files.push({ name, crc, data: bytes.subarray(local, local + size) });
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

test("the ZIP writer stores files that read back with matching CRCs", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const input = [
    { name: "a.svg", data: "<svg/>" },
    { name: "folder/ñandú.txt", data: "hola ñandú" },
    { name: "bytes.bin", data: new Uint8Array([0, 1, 2, 255]) },
  ];
  const zip = createZip(input);
  assert.deepEqual(createZip(input), zip, "same input, same bytes");
  const files = readZip(zip);
  assert.deepEqual(files.map((file) => file.name), input.map((file) => file.name));
  files.forEach((file, index) => {
    const expected = typeof input[index].data === "string" ? new TextEncoder().encode(input[index].data) : input[index].data;
    assert.deepEqual([...file.data], [...expected]);
    assert.equal(file.crc, crc32(expected));
  });
  assert.equal(typeof inflateRawSync, "function");
});

test("skill upload archives hold one folder per skill with a short description", async () => {
  const { packSkill, uploadDescriptions, uploadSkillText } = await import("../tools/pack-skills.js");
  for (const skill of ["dark-technical", "dark-technical-interactive", "dark-technical-editor"]) {
    assert.ok(uploadDescriptions[skill].length <= 200, skill);
    const files = readZip(packSkill(skill).zip);
    assert.ok(files.every((file) => file.name.startsWith(`${skill}/`)), skill);
    const skills = files.filter((file) => file.name.endsWith("SKILL.md"));
    assert.equal(skills.length, 1);
    const text = new TextDecoder().decode(skills[0].data);
    assert.match(text, new RegExp(`^---\\nname: ${skill}\\ndescription: `));
    assert.ok(text.includes(uploadDescriptions[skill]));
  }
  assert.throws(() => uploadSkillText("no front matter", "x"));
});

// ── Editor model ─────────────────────────────────────────────────────────
test("markText adds, merges and clears word and sentence marks", () => {
  const start = spec([{ id: "t", type: "text", x: 0, y: 0, width: 300, height: 60, label: "One two. Three four." }]);
  let next = M.markText(start, "t", { unit: "word", indexes: [1, 3], style: { color: "accent" } });
  assert.equal(start.nodes[0].marks, undefined, "input is not mutated");
  next = M.markText(next, "t", { unit: "sentence", indexes: [0], style: { weight: 700 } });
  next = M.markText(next, "t", { unit: "word", indexes: [1], style: { weight: 600 } });
  assert.deepEqual(next.nodes[0].marks, [
    { unit: "sentence", index: 0, weight: 700 },
    { unit: "word", index: 1, color: "accent", weight: 600 },
    { unit: "word", index: 3, color: "accent" },
  ]);
  next = M.markText(next, "t", { unit: "word", indexes: [1, 3], style: { color: null, weight: null } });
  next = M.markText(next, "t", { unit: "sentence", indexes: [0], style: { weight: null } });
  assert.equal(next.nodes[0].marks, undefined, "an empty list is removed");
  assert.deepEqual(validateSpec(M.markText(start, "t", { indexes: [0], style: { color: "accentSecondary" } })).errors, []);
});

test("grid, people and value forms round-trip", () => {
  const grid = M.parseGrid("Name | Value\nA | 1\nB\t2");
  assert.deepEqual(grid, { columns: ["Name", "Value"], data: [["A", "1"], ["B", "2"]] });
  assert.equal(M.formatGrid(["A", "B"], [[true, false]]), "A | B\nyes | no");

  const people = M.parsePeople("Ana | Lead | Platform | Santiago | activo | lead\nLeo | Analyst | away");
  assert.deepEqual(people, [
    { name: "Ana", role: "Lead", team: "Platform", location: "Santiago", status: "active", lead: true },
    { name: "Leo", role: "Analyst", status: "away" },
  ]);
  assert.deepEqual(M.parsePeople(M.formatPeople(people)), people);

  assert.deepEqual(M.parseValues("1, 2; 3 x"), [1, 2, 3]);
  assert.deepEqual(M.parseValues("1,2\n3,4"), [[1, 2], [3, 4]]);
  assert.equal(M.formatValues([[1, 2], [3, 4]]), "1, 2\n3, 4");
  assert.deepEqual(M.parseList("a, b\nc"), ["a", "b", "c"]);
});

test("every preset and content type adds a valid node, and retype keeps the text", () => {
  let document = M.emptySpec();
  for (const preset of Object.values(M.presets)) {
    document = M.addNode(document, preset.type, { x: 40, y: 40 }, { label: preset.label, patch: preset.patch }).spec;
  }
  for (const type of ["icon", "chart", "data-table", "matrix", "raci", "roster", ...geometryIds]) {
    document = M.addNode(document, type, { x: 80, y: 80 }).spec;
  }
  assert.deepEqual(validateSpec(document).errors, []);
  clean(renderDiagram(document));

  const one = M.addNode(M.emptySpec(), "rect", { x: 0, y: 0 }, { label: "Keep me" });
  const chart = M.retype(one.spec, one.id, "chart");
  const node = chart.nodes[0];
  assert.equal(node.type, "chart");
  assert.equal(node.label, "Keep me");
  assert.ok(node.values, "chart defaults fill what was missing");
  assert.deepEqual(validateSpec(chart).errors, []);
  assert.equal(M.staticSpec({ ...chart, nodes: [{ ...node, textMotion: "word", reveal: true }] }).nodes[0].textMotion, undefined);
});

// ── Editor languages ─────────────────────────────────────────────────────
test("English and Spanish interface dictionaries have the same keys", () => {
  assert.deepEqual(languages.map(([id]) => id), ["en", "es"]);
  assert.deepEqual([...dictionaryKeys.es].sort(), [...dictionaryKeys.en].sort());
  setLang("es");
  assert.equal(t("tab.icons"), "Iconos");
  assert.ok(nameOf("data-table"));
  assert.ok(labelOf("text"));
  setLang("en");
  assert.equal(t("tab.icons"), "Icons");
  assert.equal(t("no.such.key"), "no.such.key");
});

test("the content kit example is valid and uses every content node", () => {
  const kit = JSON.parse(read("examples/content-kit.json"));
  assert.deepEqual(validateSpec(kit).errors, []);
  const types = new Set(kit.nodes.map((node) => node.type));
  for (const type of ["text", "icon", "chart", "data-table", "matrix", "raci", "roster", "line-arrow"]) assert.ok(types.has(type), type);
  assert.ok(kit.annotations.some((note) => /illustrative/i.test(note.text || note.label || "")), "sample data is marked as illustrative");
  for (const format of formatIds) clean(renderDiagram(kit, { format }));
});
