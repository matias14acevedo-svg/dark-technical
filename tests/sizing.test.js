// Text size of charts, tables, windows, terminals and connector labels;
// animation and video lengths; the traced line that ends complete.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { scaleText } from "../src/svg/utils.js";
import { connector, headScale, motionStyles, svg as svgDocument } from "../src/svg/components.js";
import { renderDiagram } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";
import { pageKeys } from "../src/generator/pages.js";
import { getLang, languages, setLang, t } from "../editor/i18n.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const sizes = (svg) => [...svg.matchAll(/font-size="([\d.]+)"/g)].map((match) => Number(match[1]));
const sheet = (node, edge = null) => ({
  title: "Sizes",
  width: 900,
  height: 500,
  nodes: [node, { id: "a", label: "A", x: 20, y: 420, width: 100, height: 50 }, { id: "b", label: "B", x: 400, y: 420, width: 100, height: 50 }],
  edges: edge ? [{ from: "a", to: "b", label: "flow", ...edge }] : [],
});

test("scaleText grows the letters and keeps the middle of each line", () => {
  const out = scaleText('<text x="5" y="20" font-size="10">a</text><tspan dy="12">b</tspan>', 1.5);
  assert.match(out, /font-size="15"/);
  assert.match(out, /y="21\.75"/, "the baseline moves down by a third of the growth");
  assert.match(out, /dy="18"/);
  assert.equal(scaleText("<text y=\"1\" font-size=\"9\">x</text>", 1), "<text y=\"1\" font-size=\"9\">x</text>");
});

test("charts, tables, windows, terminals and connector labels take textScale", () => {
  const nodes = [
    { id: "n", type: "chart", chart: "bar", label: "Requests", values: [1, 2, 3], labels: ["a", "b", "c"], x: 20, y: 20, width: 400, height: 260 },
    { id: "n", type: "data-table", label: "T", columns: ["A", "B"], data: [["1", "2"]], x: 20, y: 20, width: 400, height: 120 },
    { id: "n", type: "matrix", label: "M", columns: ["", "X"], data: [["Row", "yes"]], x: 20, y: 20, width: 400, height: 120 },
    { id: "n", type: "raci", label: "R", columns: ["Task", "Lead"], data: [["Plan", "A"]], x: 20, y: 20, width: 400, height: 120 },
    { id: "n", type: "roster", label: "P", people: [{ name: "First Last", role: "Lead" }], x: 20, y: 20, width: 400, height: 120 },
    { id: "n", type: "table", label: "K", rows: [{ key: "Owner", value: "Team" }], x: 20, y: 20, width: 400, height: 120 },
    { id: "n", type: "window", label: "W", subtitle: "Output", x: 20, y: 20, width: 400, height: 200 },
    { id: "n", type: "terminal", label: "bash", lines: [{ prompt: "$", text: "npm test" }], x: 20, y: 20, width: 400, height: 200 },
  ];
  const alone = (node) => ({ title: "Sizes", width: 900, height: 500, nodes: [node] });
  for (const node of nodes) {
    const plain = Math.max(...sizes(renderDiagram(alone(node))));
    const big = Math.max(...sizes(renderDiagram(alone({ ...node, textScale: 2 }))));
    assert.ok(big >= plain * 1.9, `${node.type}: ${plain} → ${big}`);
    assert.ok(validateSpec(alone({ ...node, textScale: 2 })).ok, `${node.type} validates`);
  }
  const label = (scale) => renderDiagram(sheet({ id: "x", label: "X", x: 600, y: 20, width: 100, height: 50 }, { textScale: scale })).match(/<text[^>]*font-size="([\d.]+)"[^>]*>flow</)[1];
  assert.equal(Number(label(undefined)), 10);
  assert.equal(Number(label(1.8)), 18);
  assert.ok(!validateSpec(sheet({ id: "x", type: "chart", values: [1], x: 0, y: 0, width: 100, height: 100, textScale: 9 })).ok, "textScale has a ceiling");
});

test("a node's duration sets its entrance and its tracing", () => {
  const svg = renderDiagram(sheet({ id: "r", type: "illustration", art: "server-rack", label: "Rack", x: 20, y: 20, width: 200, height: 240, draw: true, animate: "reveal", duration: 3 }));
  assert.match(svg, /class="dt-anim-reveal" style="[^"]*animation-duration:3s/);
  const tracing = [...svg.matchAll(/class="dt-anim-draw" style="animation-duration:([\d.]+)s/g)].map((match) => Number(match[1]));
  assert.ok(tracing.length && tracing.every((value) => value === 1.35), "lines trace in 45% of the duration");
  assert.ok(!validateSpec(sheet({ id: "n", label: "N", x: 0, y: 0, width: 10, height: 10, duration: 0 })).ok);
});

test("a sheet can fix the length of its video and GIF", () => {
  assert.ok(pageKeys.includes("videoDuration"));
  assert.ok(validateSpec({ title: "Doc", pages: [{ width: 100, height: 100, videoDuration: 12, nodes: [{ id: "n", label: "N" }] }] }).ok);
  assert.ok(!validateSpec({ ...sheet({ id: "n", label: "N" }), videoDuration: 500 }).ok, "at most 120 s");
  const editor = read("editor/editor.js");
  for (const piece of ["number(spec.videoDuration, 0) >= 1", '"videoDuration", spec.videoDuration ?? ""', "const TEXT_SCALED", 'key === "textScale"', "FRESH_STORE", 'addEventListener("pagehide"', "data-fresh-start", "!load() && !freshStart"]) assert.ok(editor.includes(piece), piece);
  const before = getLang();
  for (const lang of languages) {
    setLang(lang);
    for (const key of ["f.duration", "f.textScale", "f.videoDuration", "f.videoAuto", "menu.fresh", "menu.freshHint", "toast.freshOn", "toast.freshOff", "toast.freshBlocked"]) assert.notEqual(t(key, { s: 3 }), key, `${lang} ${key}`);
  }
  setLang(before);
});

test("a traced line ends with no dash, so an image of its last frame is complete", () => {
  const keyframes = motionStyles.slice(motionStyles.indexOf("@keyframes dt-draw {"), motionStyles.indexOf("@keyframes dt-dash"));
  assert.match(keyframes, /100% \{ stroke-dasharray: none; stroke-dashoffset: 0; opacity: 1; \}/);
  assert.match(keyframes, /99\.9% \{ stroke-dasharray: 100;/);
});

test("a connector's thickness widens the line and grows its heads", () => {
  assert.equal(headScale(1.6), 1);
  assert.equal(headScale(2), 1);
  assert.equal(headScale(6), 3);
  assert.equal(headScale(100), 6);
  const width = (edge) => Number(renderDiagram(sheet({ id: "x", label: "X", x: 600, y: 20, width: 100, height: 50 }, edge)).match(/<polyline points="1[23]\d,445[^>]*stroke-width="([\d.]+)"/)[1]);
  assert.equal(width({}), 1.6);
  assert.equal(width({ accent: true }), 2);
  assert.equal(width({ thickness: 6 }), 6);
  assert.ok(validateSpec(sheet({ id: "x", label: "X" }, { thickness: 6 })).ok);
  assert.ok(!validateSpec(sheet({ id: "x", label: "X" }, { thickness: 20 })).ok, "at most 12 px");
  // Thin lines keep the usual markers; a thick one gets its own, sized through the viewBox.
  assert.match(connector([[0, 0], [100, 0]]), /marker-end="url\(#dt-arrow\)"/);
  const thick = connector([[0, 0], [100, 0]], { width: 6, arrow: "both" });
  assert.match(thick, /marker-end="url\(#dt-arrow-x300\)"/);
  assert.match(thick, /points="7\.5,0 92\.5,0"/, "the line stops inside both heads");
  const doc = svgDocument(thick, { width: 120, height: 40 });
  assert.match(doc, /<marker id="[^"]+-arrow-x300" viewBox="0 0 10 10" markerWidth="30" markerHeight="30" refX="6\.5"/);
  const drawn = connector([[0, 0], [100, 0]], { width: 6, animate: "draw" });
  assert.match(drawn, /translate\(100 0\) rotate\(0\.00\) scale\(3\) translate\(-9 -5\)/, "a traced head sits on the endpoint");
  const editor = read("editor/editor.js");
  assert.ok(editor.includes('key === "thickness"') && editor.includes('"thickness", edge.thickness'));
  const before = getLang();
  for (const lang of languages) {
    setLang(lang);
    assert.notEqual(t("f.thickness"), "f.thickness", lang);
  }
  setLang(before);
});

test("a neon connector glows in a palette colour", () => {
  const edgeSvg = (edge) => renderDiagram(sheet({ id: "x", label: "X", x: 600, y: 20, width: 100, height: 50 }, edge));
  const plain = edgeSvg({});
  assert.ok(!plain.includes("-neon"), "no filter without neon");
  const lime = edgeSvg({ neon: true });
  assert.match(lime, /<filter id="dt-[\w]+-neon" filterUnits="userSpaceOnUse"/);
  assert.match(lime, /<g filter="url\(#dt-[\w]+-neon\)"><polyline[^>]*stroke="var\(--dt-accent\)" stroke-width="2\.4"/);
  assert.match(lime, /stroke="var\(--dt-text\)" stroke-width="0\.84"[^>]*opacity="0\.9"/, "a light core");
  assert.match(lime, /<\/g><text[^>]*>flow</, "the label stays outside the glow");
  const green = edgeSvg({ neon: "accentSecondary", thickness: 4 });
  assert.match(green, /stroke="var\(--dt-accent-secondary\)" stroke-width="4"/);
  assert.match(green, /marker-end="url\(#dt-[\w]+-arrow-secondary-x200\)"/, "heads take the neon colour");
  assert.match(green, /<marker id="dt-[\w]+-arrow-secondary-x200"[^>]*><path[^>]*fill="#8DBB18"/);
  for (const neon of [true, false, "accent", "accentSecondary", "text", "lineStrong"]) assert.ok(validateSpec(sheet({ id: "x", label: "X" }, { neon })).ok, String(neon));
  assert.ok(!validateSpec(sheet({ id: "x", label: "X" }, { neon: "pink" })).ok, "palette colours only");
  const editor = read("editor/editor.js");
  assert.ok(editor.includes("const NEON_COLORS") && editor.includes('key === "neon"'));
  const before = getLang();
  for (const lang of languages) {
    setLang(lang);
    assert.notEqual(t("f.neon"), "f.neon", lang);
  }
  setLang(before);
});

test("text appears with scramble, mask, marquee, weight and split", async () => {
  const { textEffectIds, textMotionDuration } = await import("../src/svg/text.js");
  for (const id of ["scramble", "mask", "marquee", "weight", "split"]) assert.ok(textEffectIds.includes(id), id);
  const block = (effect, extra = {}) => renderDiagram({ title: "T", width: 600, height: 200, nodes: [{ id: "t", type: "text", label: "Hola mundo", x: 20, y: 20, width: 400, height: 80, size: 32, textMotion: { by: "letter", effect, ...extra } }] });
  const scramble = block("scramble");
  assert.equal((scramble.match(/dt-anim-text-flash/g) || []).length - 1, 9 * 3, "three flickers per letter");
  assert.match(scramble, /<tspan fill-opacity="0">H<\/tspan>/, "layers keep the other letters invisible");
  const flickers = (svg) => [...svg.matchAll(/dt-anim-text-flash" style="[^"]*">([^<]+)</g)].map((match) => match[1]).join("");
  assert.equal(flickers(scramble), flickers(block("scramble")), "the same text always scrambles the same way");
  assert.match(block("mask"), /<clipPath id="dt-text-mask-[a-z0-9]+"><text[^>]*>Hola mundo<\/text><\/clipPath><linearGradient[^>]*spreadMethod="repeat">/);
  const marquee = block("marquee", { duration: 6 });
  assert.match(marquee, /class="dt-anim-text dt-anim-text-marquee" style="--dt-shift:-[\d.]+px;animation-duration:6s/);
  assert.ok((marquee.match(/>Hola mundo<\/text>/g) || []).length >= 2, "copies follow each other");
  const weight = block("weight");
  assert.match(weight, /class="dt-rich-text dt-rich-text-weight"/);
  assert.match(weight, /stroke="var\(--dt-text\)" stroke-width="0" stroke-linejoin="round"/);
  const split = block("split");
  assert.equal((split.match(/dt-anim-text-split/g) || []).length - 1, 9, "one layer per letter");
  assert.match(split, /--dt-dx:-?[\d.]+px;--dt-dy:-?[\d.]+px/);
  assert.ok(validateSpec({ title: "T", nodes: [{ id: "t", type: "text", label: "x", textMotion: { by: "word", effect: "marquee" } }] }).ok);
  assert.equal(textMotionDuration("Hola", { by: "word", effect: "mask", delay: 1 }), 1.9);
  assert.equal(textMotionDuration("Hola", { by: "word", effect: "marquee" }), 4);
  const long = renderDiagram({ title: "T", width: 900, height: 900, nodes: [{ id: "t", type: "text", label: "palabra ".repeat(80), x: 0, y: 0, width: 880, height: 880, textMotion: { by: "letter", effect: "split" } }] });
  assert.ok(!long.includes('class="dt-anim-text dt-anim-text-split"') && long.includes('class="dt-anim-text dt-anim-text-type"'), "long texts fall back to type");
  const before = getLang();
  for (const lang of languages) {
    setLang(lang);
    for (const key of ["effect.scramble", "effect.mask", "effect.marquee", "effect.weight", "effect.split", "f.marqueeLoop"]) assert.notEqual(t(key), key, `${lang} ${key}`);
  }
  setLang(before);
});
