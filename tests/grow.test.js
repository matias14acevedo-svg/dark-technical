// Charts and tables that build in (`"grow": true`): bars grow, lines draw,
// donuts sweep, progress bars fill and table rows enter one by one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderDiagram } from "../src/generator/render.js";
import { soundTimeline } from "../src/generator/sound.js";
import { validateSpec } from "../src/generator/validate.js";
import { barChart, donutChart, lineChart, progressBar, dataTable, matrixTable, motionStyles } from "../src/svg/index.js";

const count = (svg, name) => (svg.match(new RegExp(`class="dt-anim-${name}"`, "g")) || []).length;
const delays = (svg, name) => [...svg.matchAll(new RegExp(`class="dt-anim-${name}" style="[^"]*animation-delay:([\\d.]+)s`, "g"))].map((match) => Number(match[1]));

const nodes = [
  { id: "bar", type: "chart", chart: "bar", label: "Bars", x: 20, y: 20, width: 400, height: 200, values: [3, 5, 2, 8], labels: ["a", "b", "c", "d"] },
  { id: "line", type: "chart", chart: "line", label: "Line", x: 440, y: 20, width: 400, height: 200, values: [[1, 3, 2, 5]] },
  { id: "donut", type: "chart", chart: "donut", label: "Donut", x: 20, y: 240, width: 400, height: 200, values: [3, 5, 2], labels: ["a", "b", "c"], center: "10" },
  { id: "progress", type: "chart", chart: "progress", label: "Progress", x: 440, y: 240, width: 400, height: 200, values: [30, 70], labels: ["x", "y"] },
  { id: "data", type: "data-table", label: "Data", x: 20, y: 460, width: 400, height: 150, columns: ["a", "b"], data: [["1", "2"], ["3", "4"], ["5", "6"]] },
  { id: "kv", type: "table", label: "Key value", x: 440, y: 460, width: 300, height: 150, rows: [["a", "1"], ["b", "2"]] },
  { id: "matrix", type: "matrix", label: "Matrix", x: 20, y: 640, width: 400, height: 130, columns: ["", "A", "B"], data: [["x", "yes", "no"], ["y", "partial", "yes"]] },
  { id: "raci", type: "raci", label: "RACI", x: 440, y: 640, width: 400, height: 160, columns: ["Task", "Ana", "Leo"], data: [["Plan", "A", "R"], ["Ship", "C", "A"]], legend: true },
  { id: "roster", type: "roster", label: "Team", x: 20, y: 820, width: 400, height: 120, people: [{ name: "Ana Soto", role: "Lead" }, { name: "Leo Paz", role: "Dev" }] },
];
const still = { title: "Charts and tables", width: 900, height: 960, nodes };
const grown = { ...still, nodes: nodes.map((node) => ({ ...node, grow: true })) };

test("without grow, charts and tables stay still", () => {
  const svg = renderDiagram(still);
  for (const name of ["grow", "stretch", "arc", "row", "fade", "draw"]) assert.equal(count(svg, name), 0, name);
});

test("grow builds every chart and table in", () => {
  const svg = renderDiagram(grown);
  assert.equal(count(svg, "grow"), 4, "one growing rect per bar");
  assert.equal(count(svg, "draw"), 1, "the line draws");
  assert.match(svg, /class="dt-anim-draw"[^>]*pathLength="100"/);
  assert.equal(count(svg, "appear"), 4, "each point appears when the line reaches it");
  assert.equal(count(svg, "arc"), 3, "one arc per donut segment");
  assert.equal(count(svg, "stretch"), 2, "one fill per progress bar");
  // Rows: 3 data + 2 key-value + 2 matrix + 2 RACI + 2 roster + 3 donut legend rows.
  assert.equal(count(svg, "row"), 14);
  assert.ok(count(svg, "fade") >= 2, "donut centre and RACI legend fade in");
});

test("bars and rows enter in order, after the node itself", () => {
  const svg = renderDiagram({ ...grown, nodes: [{ ...grown.nodes[0], delay: 1 }] });
  const bars = delays(svg, "grow");
  assert.equal(bars.length, 4);
  assert.ok(bars[0] >= 1.25, `first bar after the node (${bars[0]})`);
  assert.ok(bars.every((value, index) => index === 0 || value > bars[index - 1]));
  const table = renderDiagram({ ...grown, nodes: [grown.nodes[4]] });
  const rows = delays(table, "row");
  assert.ok(rows.every((value, index) => index === 0 || value > rows[index - 1]));
});

test("a donut sweeps its ring as one continuous arc", () => {
  const svg = donutChart(100, 100, 60, [1, 1, 2], { motion: { delay: 0 }, sweep: 1.2 });
  const arcs = [...svg.matchAll(/class="dt-anim-arc" style="([^"]*)"/g)].map((match) => match[1]);
  const timing = arcs.map((style) => ({
    duration: Number(/animation-duration:([\d.]+)s/.exec(style)[1]),
    delay: Number((/animation-delay:([\d.]+)s/.exec(style) || [0, 0])[1]),
  }));
  assert.deepEqual(timing.map((item) => item.duration), [0.3, 0.3, 0.6]);
  assert.deepEqual(timing.map((item) => item.delay), [0, 0.3, 0.6]);
  assert.match(svg, /pathLength="100"/);
});

test("the motion option is off by default in the SVG helpers", () => {
  for (const svg of [
    barChart(0, 0, [1, 2]),
    lineChart(0, 0, 200, 100, [[1, 2, 3]]),
    donutChart(50, 50, 30, [1, 2]),
    progressBar(0, 0, 100, 50),
    dataTable(0, 0, ["a"], [["1"]]),
    matrixTable(0, 0, { columns: ["A"], rows: [{ label: "x", cells: [true] }] }),
  ]) assert.doesNotMatch(svg, /dt-anim-/);
});

test("the build-in classes have keyframes and stop under reduced motion", () => {
  for (const name of ["grow", "stretch", "arc", "fade", "row"]) {
    assert.match(motionStyles, new RegExp(`\\.dt-anim-${name} \\{`), name);
    assert.match(motionStyles, new RegExp(`reduce\\) \\{[^@]*\\.dt-anim-${name}[,\\s]`), `${name} under reduced motion`);
  }
});

test("charts and tables building in have their own sounds", () => {
  const timeline = soundTimeline({ ...grown, sound: { enabled: true } });
  const kinds = new Set(timeline.cues.map((cue) => cue.k));
  for (const kind of ["pop", "sweep", "soft"]) assert.ok(kinds.has(kind), kind);
  const silent = soundTimeline({ ...still, sound: { enabled: true } });
  assert.equal(silent.cues.length, 0, "still charts and tables make no sound");
});

test("grow is validated as a boolean", () => {
  assert.equal(validateSpec(grown).ok, true, JSON.stringify(validateSpec(grown).errors));
  const bad = validateSpec({ ...still, nodes: [{ ...nodes[0], grow: "yes" }] });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((error) => String(error).includes("grow")));
});
