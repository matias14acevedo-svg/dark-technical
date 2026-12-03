import test from "node:test";
import assert from "node:assert/strict";

import {
  rect, decision, event, database, hexagon, entity, connector, svg, text,
  group, panel, eyebrow, heading, tag, legendItem, theme,
  arrowheadShapes, arrowheadCatalog, connectorMotions, nodeMotions, reveal, motionTiming,
} from "../src/svg/components.js";
import { hierarchyConnector, personCard } from "../src/svg/org-chart.js";
import fs from "node:fs";
import {
  validateSpec, nodeTypes, nodeKinds, nodeStatuses, edgePorts, motionPresets, nodeAnimations,
} from "../src/generator/validate.js";
import {
  icon, iconInline, iconTile, iconBadge, iconSvg, iconSpriteSvg,
  iconNames, iconCount, iconCategories, iconRegistry, findIcons, getIcon,
} from "../src/svg/icons.js";
import {
  lineChart, areaChart, barChart, histogram, distributionChart,
  donutChart, progressBar, legend, dataTable, chartFrame,
} from "../src/svg/charts.js";
import { renderDiagram, renderHtml, routeEdge, buildSequence } from "../src/generator/render.js";

test("SVG documents expose unique accessible ids", () => {
  const first = svg(rect(10, 10, 160, 60, "Service"), { title: "A title", description: "A description" });
  const second = svg(rect(10, 10, 160, 60, "Service"), { title: "A title", description: "A description" });
  assert.match(first, /viewBox="0 0 960 540"/);
  assert.match(first, /role="img"/);
  assert.match(first, /<title id="[^"]+">A title<\/title>/);
  assert.match(first, /<desc id="[^"]+">A description<\/desc>/);
  const firstIds = [...first.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  const secondIds = [...second.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(firstIds).size, firstIds.length);
  assert.equal(firstIds.filter((id) => secondIds.includes(id)).length, 0);
});

test("SVG documents can embed a display font face", () => {
  const embedded = svg(text(0, 0, "Title"), { fontFace: '@font-face{font-family:"Test";src:url(data:font/woff2;base64,AAAA)}' });
  assert.match(embedded, /@font-face\{font-family:"Test"/);
  assert.match(embedded, /data:font\/woff2;base64,AAAA/);
  assert.doesNotMatch(svg(text(0, 0, "Title")), /data:font\/woff2/);
});

test("generator can embed a display font face", () => {
  const out = renderDiagram({ title: "Font test", nodes: [], edges: [] }, {
    fontFace: '@font-face{font-family:"Test";src:url(data:font/woff2;base64,AAAA)}',
  });
  assert.match(out, /@font-face\{font-family:"Test"/);
  assert.doesNotMatch(renderDiagram({ title: "Font test", nodes: [], edges: [] }), /data:font\/woff2/);
});

test("marker references are scoped to the document prefix", () => {
  const out = svg(connector([[0, 0], [40, 0]], { color: theme.accent }), { title: "Scoped" });
  const prefix = /aria-labelledby="([^"]+)"/.exec(out)[1].split("-title")[0];
  assert.match(out, new RegExp(`marker-end="url\\(#${prefix}-arrow-accent\\)"`));
  assert.match(out, new RegExp(`id="${prefix}-arrow-accent"`));
});

test("all reusable node primitives render SVG shapes", () => {
  assert.match(rect(0, 0, 100, 50, "A"), /<rect/);
  assert.match(decision(50, 50, 80, 60, "B"), /<polygon/);
  assert.match(event(50, 50, 20, "C"), /<circle/);
  assert.match(database(0, 0, 100, 60, "D"), /<path/);
  assert.match(hexagon(50, 50, 100, 60, "E"), /<polygon/);
  assert.match(group(0, 0, 200, 100, "GROUP"), /stroke-dasharray/);
  assert.match(panel(0, 0, 200, 120, "Panel", { icon: "database" }), /dt-icon/);
  assert.match(eyebrow(0, 10, "System"), /SYSTEM/);
  assert.match(heading(0, 40, "Title", { face: "display" }), /var\(--dt-font-display\)/);
  assert.match(heading(0, 40, "Title"), /var\(--dt-font-sans\)/);
  assert.match(tag(0, 0, "Live"), /Live/);
  assert.match(legendItem(0, 0, { label: "Primary", color: theme.accent }), /Primary/);
});

test("node icons are rendered and text is wrapped", () => {
  const out = rect(0, 0, 240, 90, "A long service name that should wrap", {
    subtitle: "Node.js",
    icon: "server",
  });
  assert.match(out, /dt-icon/);
  assert.match(out, /A long service/);
  assert.match(out, /Node.js/);
});

test("labels are escaped against SVG injection", () => {
  assert.match(text(1, 2, "<script>"), /&lt;script&gt;/);
  assert.match(rect(0, 0, 100, 50, '"><script>'), /&lt;script&gt;/);
});

test("connector supports labels, dashes, arrows and explicit label positions", () => {
  const out = connector([[0, 0], [0, 20], [40, 20]], { label: "YES", dash: "5 5" });
  assert.match(out, /stroke-dasharray="5 5"/);
  assert.match(out, /YES/);
  assert.match(out, /marker-end/);
  const positioned = connector([[0, 0], [100, 0]], {
    label: "ROUTE",
    labelPosition: { x: 40, y: 18, anchor: "start" },
  });
  assert.match(positioned, /<text x="40" y="10"/);
  assert.match(connector([[0, 0], [10, 0]], { arrow: false }), /^<g><polyline(?!.*marker-end)/);
});

test("connectors support the arrowhead catalogue and placements", () => {
  assert.equal(arrowheadShapes.length, 18);
  assert.equal(arrowheadCatalog.length, 18);
  for (const shape of arrowheadShapes) {
    const out = connector([[0, 0], [100, 0]], { arrow: shape, color: theme.accent });
    const expected = shape === "triangle" ? "dt-arrow-accent" : `dt-head-${shape}-accent`;
    assert.match(out, new RegExp(`marker-end="url\\(#${expected}\\)"`));
  }
  const both = connector([[0, 0], [100, 0]], { arrow: { shape: "crowfoot", at: "both" } });
  assert.match(both, /marker-start="url\(#dt-head-crowfoot\)"/);
  assert.match(both, /marker-end="url\(#dt-head-crowfoot\)"/);
  const split = connector([[0, 0], [100, 0]], { arrow: { start: "circle", end: "bar" } });
  assert.match(split, /marker-start="url\(#dt-head-circle\)"/);
  assert.match(split, /marker-end="url\(#dt-head-bar\)"/);
  const startOnly = connector([[0, 0], [100, 0]], { arrow: { start: "open" } });
  assert.match(startOnly, /marker-start="url\(#dt-head-open\)"/);
  assert.doesNotMatch(startOnly, /marker-end/);
  assert.doesNotMatch(connector([[0, 0], [100, 0]], { arrow: { shape: "open", at: "none" } }), /marker-/);
  assert.match(connector([[0, 0], [100, 0]], { arrow: "both" }), /marker-start="url\(#dt-arrow\)"/);
  assert.match(connector([[0, 0], [100, 0]], { arrow: "not-a-shape" }), /marker-end="url\(#dt-arrow\)"/);
  assert.match(connector([[0, 0], [100, 0]], { arrow: "accent" }), /marker-end="url\(#dt-arrow-accent\)"/);
  assert.match(connector([[0, 0], [100, 0]], { arrow: "danger" }), /marker-end="url\(#dt-arrow-danger\)"/);
});

test("svg defines only the markers a connector uses", () => {
  const doc = svg(connector([[0, 0], [100, 0]], { arrow: "open", color: theme.accent }), { title: "Arrow" });
  assert.match(doc, /<marker id="[^"]+-head-open-accent"/);
  assert.doesNotMatch(doc, /<marker id="[^"]+-head-crowfoot/);
  assert.match(doc, /url\(#[^"]+-head-open-accent\)/);
});

test("connectors support opt-in motion and node markers", () => {
  const flow = connector([[0, 0], [100, 0]], { animate: "flow", color: theme.accent });
  assert.match(flow, /dt-anim-flow/);
  const draw = connector([[0, 0], [100, 0]], { animate: "draw" });
  assert.match(draw, /dt-anim-draw/);
  assert.match(draw, /pathLength="100"/);
  assert.match(draw, /dt-anim-draw-head/);
  const dashed = connector([[0, 0], [100, 0]], { animate: "dash" });
  assert.match(dashed, /dt-anim-dash/);
  assert.match(dashed, /stroke-dasharray="9 9"/);
  const nodes = connector([[0, 0], [50, 0], [100, 0]], { animate: "node" });
  assert.match(nodes, /dt-anim-node/);
  assert.match(nodes, /animation-delay:0.35s/);
  assert.equal((nodes.match(/<circle/g) || []).length, 3);
  const pulse = connector([[0, 0], [100, 0]], { animate: "pulse" });
  assert.match(pulse, /dt-anim-pulse/);
  const travel = connector([[0, 0], [100, 0]], { animate: "travel", color: theme.accent });
  assert.match(travel, /dt-anim-travel/);
  assert.match(travel, /stroke-dasharray="1 99"/);
  assert.match(svg(travel, { title: "Motion" }), /@keyframes dt-travel/);
  assert.match(svg(pulse, { title: "Motion" }), /@keyframes dt-pulse/);
  assert.match(svg(flow, { title: "Motion" }), /@keyframes dt-flow/);
  assert.match(svg(flow, { title: "Motion" }), /prefers-reduced-motion/);
  assert.doesNotMatch(svg(rect(0, 0, 10, 10, "Static"), { title: "Static" }), /@keyframes dt-flow/);
  assert.equal(connectorMotions.length, 6);
  const drawBoth = connector([[0, 0], [100, 0]], { animate: "draw", arrow: { shape: "crowfoot", at: "both" } });
  assert.equal((drawBoth.match(/dt-anim-draw-head/g) || []).length, 2);
  assert.match(drawBoth, /M1 5 L9 1 M1 5 L9 5 M1 5 L9 9/);
  assert.doesNotMatch(drawBoth, /marker-(start|end)/);
});

test("icon registry is complete, categorized and renderable", () => {
  assert.equal(iconCount, 163);
  assert.equal(iconCategories.length, 13);
  for (const name of [
    "server-rack", "server-tower", "container", "cluster", "load-balancer",
    "database-replica", "bucket", "cache", "queue", "router", "switch",
    "api", "gateway", "cdn", "firewall", "logs", "monitoring",
    "browser", "tablet", "sensor",
  ]) {
    assert.ok(getIcon(name), `missing ${name}`);
  }
  assert.equal(iconNames.length, iconCount);
  const categoryIds = new Set(iconCategories.map((category) => category.id));
  for (const name of iconNames) {
    const meta = getIcon(name);
    assert.ok(meta, `missing metadata for ${name}`);
    assert.ok(categoryIds.has(meta.category), `unknown category for ${name}`);
    assert.ok(meta.label.length > 0);
    assert.ok(meta.keywords.length > 0);
    assert.match(icon(name, { x: 10, y: 10, size: 24 }), /^<g/);
    assert.match(iconInline(name), /^<svg[^>]+viewBox="0 0 24 24"/);
    assert.match(iconSvg(name), /<svg[^>]+viewBox="0 0 24 24"/);
    assert.match(iconSvg(name), /<title/);
  }
  assert.equal(findIcons("database").includes("database"), true);
  assert.equal(findIcons("", "ai").length, 9);
  assert.match(iconSpriteSvg(), /<symbol id="dt-database"/);
  assert.match(iconTile(0, 0, { name: "cpu", size: 40 }), /dt-icon/);
  assert.match(iconBadge(50, 50, 20, { name: "sparkles" }), /circle/);
});

test("icon tones and accessibility can be configured", () => {
  const mono = icon("database", { tone: "mono", color: "#fff", accent: "#0f0", title: "Storage" });
  assert.match(mono, /aria-label="Storage"/);
  assert.doesNotMatch(mono, /#0f0/);
  const accent = icon("database", { tone: "accent", color: "#fff", accent: "#0f0" });
  assert.match(accent, /#0f0/);
  const inline = iconInline("database", { title: "Storage" });
  assert.match(inline, /^<svg[^>]+role="img" aria-label="Storage"/);
  assert.match(iconInline("database"), /aria-hidden="true"/);
  assert.equal(iconInline("not-an-icon"), "");
});

test("line, area and bar charts render scales, labels and values", () => {
  const line = lineChart(0, 0, 400, 200, [[2, 4, 3, 6], [1, 2, 2, 4]], {
    labels: ["T0", "T1", "T2", "T3"],
    title: "Trend",
  });
  assert.match(line, /<path/);
  assert.match(line, /Trend/);
  assert.match(line, /T0/);
  assert.match(areaChart(0, 0, 300, 120, [1, 2, 3]), /opacity=".08"/);
  const bars = barChart(0, 0, [2, 4, 3], { labels: ["A", "B", "C"], showValues: true });
  assert.match(bars, /<rect/);
  assert.match(bars, />4</);
});

test("histogram and normal distribution are deterministic and labelled", () => {
  const values = Array.from({ length: 100 }, (_, index) => 50 + (index % 10));
  const hist = histogram(0, 0, values, { width: 400, height: 200, bins: 8 });
  assert.match(hist, /<rect/);
  assert.match(hist, /<path/);
  const dist = distributionChart(0, 0, { width: 400, height: 200, mean: 0, stdDev: 1 });
  assert.match(dist, /34.13%/);
  assert.match(dist, /\+3/);
});

test("donut, progress, legend and tables render", () => {
  assert.match(donutChart(100, 100, 60, [{ value: 3 }, { value: 2 }], { centerValue: "60%" }), /stroke-dasharray/);
  assert.match(progressBar(0, 0, 200, 42, { label: "Capacity" }), /42%/);
  assert.match(legend(0, 0, [{ label: "PRIMARY", color: theme.accent }]), /PRIMARY/);
  assert.match(dataTable(0, 0, ["Service", "State"], [["API", "Healthy"]]), /Healthy/);
  assert.match(chartFrame(0, 0, 200, 100, { min: 0, max: 10 }).markup, /<line/);
});

test("domain components render cards, routes and wrappers", async () => {
  const org = await import("../src/svg/org-chart.js");
  const flow = await import("../src/svg/flowchart.js");
  const architecture = await import("../src/svg/architecture.js");
  const dashboard = await import("../src/svg/dashboard.js");

  assert.match(org.personCard(0, 0, { name: "Ada", role: "Lead" }), /Ada/);
  assert.match(org.teamCard(0, 0, { name: "Platform", icon: "team" }), /Platform/);
  assert.match(org.hierarchyConnector(20, 20, [10, 30], 60), /<path/);
  assert.match(org.orgChart(org.personCard(0, 0)), /<svg/);

  assert.match(flow.processStep(0, 0, "Build", { icon: "rocket" }), /Build/);
  assert.match(flow.decisionNode(40, 40, "Pass?"), /<polygon/);
  assert.match(flow.terminator(40, 40, "Start"), /<circle/);
  assert.match(flow.swimlane(0, 0, 100, 100, "TEAM"), /TEAM/);
  assert.match(flow.branchLabel(0, 0, "YES"), /YES/);
  assert.match(flow.flowchart(flow.processStep(0, 0, "Run")), /<svg/);

  assert.match(architecture.serviceNode(0, 0, { name: "API", kind: "api" }), /API/);
  assert.match(architecture.dataStore(0, 0, { name: "Warehouse" }), /Warehouse/);
  assert.match(architecture.externalSystem(100, 100, { name: "Partner" }), /Partner/);
  assert.match(architecture.architectureBoundary(0, 0, 300, 200, "CLOUD"), /CLOUD/);
  assert.match(architecture.architecture(architecture.serviceNode(0, 0)), /<svg/);

  assert.match(dashboard.metricCard(0, 0, { label: "Latency", value: "42", unit: "ms" }), /42/);
  assert.match(dashboard.statusBadge(0, 0, "Healthy", { status: "healthy" }), /Healthy/);
  assert.match(dashboard.sparkline(0, 0, [1, 3, 2, 5]), /<polyline/);
  assert.match(dashboard.barChart(0, 0, [2, 4, 3]), /<rect/);
  assert.match(dashboard.dashboardPanel(0, 0, 300, 180, "Traffic"), /Traffic/);
  assert.match(dashboard.dashboard(dashboard.metricCard(0, 0)), /<svg/);
});

test("generator routes edges between node borders, never through centers", () => {
  const from = { x: 0, y: 0, width: 100, height: 60 };
  const to = { x: 300, y: 160, width: 100, height: 60 };
  const route = routeEdge(from, to);
  assert.deepEqual(route[0], [100, 30]);
  assert.deepEqual(route[route.length - 1], [300, 190]);
  for (const point of route) {
    const insideSource = point[0] > 0 && point[0] < 100 && point[1] > 0 && point[1] < 60;
    const insideTarget = point[0] > 300 && point[0] < 400 && point[1] > 160 && point[1] < 220;
    assert.equal(insideSource || insideTarget, false);
  }
});

test("diagram renders connectors, icons, services and accessible SVG", () => {
  const out = renderDiagram({
    title: "Demo",
    nodes: [
      { id: "a", label: "A", x: 0, y: 0 },
      { id: "b", label: "B", x: 300, y: 0, icon: "database" },
      { id: "c", type: "service", label: "API", technology: "Node.js", kind: "api", x: 0, y: 200 },
    ],
    edges: [{ from: "a", to: "b", label: "reads" }],
  });
  assert.match(out, /<svg/);
  assert.match(out, /marker-end/);
  assert.match(out, /reads/);
  assert.match(out, /dt-icon/);
  assert.match(out, /Node\.js/);
  assert.doesNotMatch(out, /NaN/);
});

test("generator edges accept arrowhead shapes and motion", () => {
  const out = renderDiagram({
    title: "Arrow demo",
    nodes: [
      { id: "a", label: "A", x: 0, y: 0 },
      { id: "b", label: "B", x: 300, y: 0 },
    ],
    edges: [{ from: "a", to: "b", arrow: { start: "circle", end: "crowfoot" }, animate: "travel" }],
  });
  assert.match(out, /marker-start="url\(#[^"]+-head-circle\)"/);
  assert.match(out, /marker-end="url\(#[^"]+-head-crowfoot\)"/);
  assert.match(out, /dt-anim-travel/);
  assert.match(out, /@keyframes dt-travel/);
});

test("HTML generator embeds SVG and CSS without external runtime", () => {
  const out = renderHtml({ title: "Demo", nodes: [{ id: "a", label: "A", x: 0, y: 0 }] });
  assert.match(out, /<!doctype html>/i);
  assert.match(out, /<style>/);
  assert.match(out, /<svg/);
  assert.match(out, /@font-face/);
});

test("renderer escapes HTML title and respects language", () => {
  const out = renderHtml({ title: "<img src=x>", lang: "es", nodes: [] });
  assert.doesNotMatch(out, /<h1><img/);
  assert.match(out, /<html lang="es">/);
});

test("entity renders a header, typed fields and key badges", () => {
  const out = entity(0, 0, 300, 190, "ORDER", {
    accent: true,
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "customer_id", type: "uuid", key: "FK" },
      "status",
    ],
  });
  assert.match(out, />ORDER</);
  assert.match(out, />PK</);
  assert.match(out, />FK</);
  assert.match(out, />customer_id</);
  assert.match(out, />uuid</);
  assert.match(out, />status</);
  assert.match(out, /stroke="var\(--dt-accent\)"/);
  assert.doesNotMatch(out, /NaN|undefined/);
});

test("entity summarizes fields that do not fit and escapes their text", () => {
  const out = entity(0, 0, 300, 100, "<AUDIT>", {
    fields: ["a", "b", { name: "<script>", type: "a&b" }, "d", "e"],
  });
  assert.match(out, />&lt;AUDIT&gt;</);
  assert.match(out, />a</);
  assert.match(out, />b</);
  assert.match(out, />\+3 more</);
  assert.doesNotMatch(out, /<script>/);
  assert.doesNotMatch(out, />d</);

  const empty = entity(0, 0, 300, 100, "EMPTY");
  assert.match(empty, />EMPTY</);
  assert.doesNotMatch(empty, /more</);
});

test("generator renders entity nodes with cardinality arrowheads", () => {
  const out = renderDiagram({
    title: "Schema",
    nodes: [
      { id: "customer", type: "entity", label: "CUSTOMER", x: 0, y: 0, width: 260, height: 160, fields: [{ name: "id", type: "uuid", key: "PK" }] },
      { id: "order", type: "entity", label: "ORDER", x: 400, y: 0, width: 260, height: 160, fields: [{ name: "customer_id", type: "uuid", key: "FK" }] },
    ],
    edges: [{ from: "customer", to: "order", label: "places", arrow: { start: "bar", end: "crowfoot" } }],
  });
  assert.match(out, />CUSTOMER</);
  assert.match(out, />customer_id</);
  assert.match(out, /marker-start="url\(#[^"]+-head-bar\)"/);
  assert.match(out, /marker-end="url\(#[^"]+-head-crowfoot\)"/);
  assert.doesNotMatch(out, /NaN|undefined/);
});

test("validateSpec accepts a well-formed specification", () => {
  const result = validateSpec({
    title: "Demo",
    width: 800,
    height: 400,
    nodes: [
      { id: "a", label: "A", x: 0, y: 0, icon: "database" },
      { id: "b", label: "B", type: "entity", x: 300, y: 0, fields: ["id", { name: "name", type: "text", key: "PK" }] },
    ],
    edges: [
      { from: "a", to: "b", arrow: { start: "bar", end: "crowfoot" }, animate: "flow", points: [[10, 10], [20, 10]] },
      { from: "b", to: "a", arrow: "accent", animate: null, labelPosition: { x: 1, y: 2, anchor: "middle" } },
    ],
    groups: [{ label: "GROUP", x: 0, y: 0, width: 10, height: 10 }],
    annotations: [{ text: "Note", x: 0, y: 0 }],
    legend: { items: [{ label: "PATH", color: "var(--dt-accent)" }] },
  });
  assert.deepEqual(result, { ok: true, errors: [] });
});

test("validateSpec reports every problem with its path", () => {
  assert.deepEqual(validateSpec(null), { ok: false, errors: ["spec: must be an object"] });
  assert.deepEqual(validateSpec([]), { ok: false, errors: ["spec: must be an object"] });

  const { ok, errors } = validateSpec({
    nodes: [
      { id: "a", label: "A", type: "blob", icon: "not-an-icon", width: 4 },
      { id: "a", label: "Again" },
      { id: "c", fields: [{ type: "text" }, 7] },
    ],
    edges: [
      { from: "a", to: "ghost", animate: "wobble", arrow: "sideways" },
      { from: "a", to: "c", arrow: { shape: "bar", at: "middle" }, points: [[0, 0]] },
      { from: "a", to: "c", arrow: {}, fromPort: "center", points: [[0, 0], [1, "x"]] },
    ],
    groups: [{ x: 0 }],
    annotations: [{ x: 0 }],
    legend: { items: [] },
  });
  assert.equal(ok, false);
  const has = (fragment) => assert.ok(errors.some((error) => error.includes(fragment)), `expected an error containing: ${fragment}\n${errors.join("\n")}`);
  has("title: is required");
  has("nodes[0].type: must be one of");
  has('nodes[0].icon: unknown icon "not-an-icon"');
  has("nodes[0].width: must be >= 24");
  has('nodes[1].id: duplicate id "a"');
  has("nodes[2].label: is required");
  has("nodes[2].fields[0].name: is required");
  has("nodes[2].fields[1]: must be a string or field object");
  has('edges[0].to: unknown node "ghost"');
  has("edges[0].animate: must be one of");
  has("edges[0].arrow: must be a boolean");
  has("edges[1].arrow.at: must be one of");
  has("edges[1].points: must contain at least two");
  has("edges[2].arrow: must include shape/at or start/end");
  has("edges[2].fromPort: must be one of");
  has("edges[2].points[1]: must be [x, y]");
  has("groups[0].label: is required");
  has("annotations[0].text: is required");
  has("legend.items: must be a non-empty array");

  assert.equal(validateSpec({ title: "Empty", nodes: [] }).ok, false);
});

test("JSON schema mirrors the runtime validator", () => {
  const schema = JSON.parse(fs.readFileSync(new URL("../schema/diagram.schema.json", import.meta.url), "utf8"));
  const { node, edge, arrow } = schema.$defs;
  assert.deepEqual(node.properties.type.enum, nodeTypes);
  assert.deepEqual(node.properties.kind.enum, nodeKinds);
  assert.deepEqual(node.properties.status.enum, nodeStatuses);
  assert.deepEqual(edge.properties.fromPort.enum, edgePorts);
  assert.deepEqual(edge.properties.toPort.enum, edgePorts);
  assert.deepEqual(edge.properties.animate.enum.filter(Boolean), connectorMotions.map((motion) => motion.id));
  const shapeObject = arrow.oneOf.find((option) => option.properties?.shape);
  assert.deepEqual(shapeObject.properties.shape.enum, arrowheadShapes);
  assert.deepEqual(node.properties.animate.enum.filter(Boolean), nodeAnimations);
  const motionObject = schema.$defs.motion.oneOf.find((option) => option.properties?.preset);
  assert.deepEqual(motionObject.properties.preset.enum, motionPresets);
  assert.deepEqual(schema.$defs.motion.oneOf[0].enum.filter(Boolean), motionPresets);
});

test("bundled examples and templates are valid specifications", () => {
  for (const directory of ["examples", "templates"]) {
    const base = new URL(`../${directory}/`, import.meta.url);
    const files = fs.readdirSync(base).filter((name) => name.endsWith(".json"));
    assert.ok(files.length >= 3, `${directory} should contain JSON specifications`);
    for (const name of files) {
      const spec = JSON.parse(fs.readFileSync(new URL(name, base), "utf8"));
      const result = validateSpec(spec);
      assert.deepEqual(result.errors, [], `${directory}/${name}`);
      assert.doesNotMatch(renderDiagram(spec), /NaN|undefined/, `${directory}/${name}`);
    }
  }
});

test("cardinality heads stay clear of the node border", () => {
  // Nodes are drawn over connector ends, so a mark placed exactly on the
  // endpoint would be hidden. Bar and circle must end before the endpoint.
  const out = svg(connector([[0, 50], [200, 50]], { arrow: { start: "bar", end: "circle" } }));
  const bar = /<marker id="[^"]+-head-bar"[^>]*refX="([\d.]+)"[^>]*><path d="M([\d.]+) /.exec(out);
  const circle = /<marker id="[^"]+-head-circle"[^>]*refX="([\d.]+)"[^>]*><path d="M([\d.]+) [\d.]+ A([\d.]+) /.exec(out);
  assert.ok(bar && circle);
  assert.ok(Number(bar[1]) - Number(bar[2]) >= 4, "bar sits at least 4 px before the endpoint");
  assert.ok(Number(circle[2]) + Number(circle[3]) <= Number(circle[1]), "circle ends at or before the endpoint");
});

test("reveal wraps content in a one-shot entrance with ordered delays", () => {
  const card = personCard(0, 0, { name: "Ada", role: "Lead" });
  assert.equal(reveal(card), `<g class="dt-anim-reveal">${card}</g>`);
  assert.match(reveal(card, { delay: 1.5 }), /^<g class="dt-anim-reveal" style="animation-delay:1.5s">/);
  assert.match(reveal(card, { delay: 1.5, order: 2 }), /animation-delay:1.74s/);
  assert.match(reveal(card, { order: 3, step: 0.5, duration: 0.4 }), /style="animation-duration:0.4s;animation-delay:1.5s"/);
  assert.equal(nodeMotions.length, 1);

  assert.equal(motionTiming(), null);
  assert.equal(motionTiming({ delay: 0, duration: 0 }), null);
  assert.equal(motionTiming({ delay: 0.25, offset: 0.1 }), "animation-delay:0.35s");

  const doc = svg(reveal(card), { title: "Reveal" });
  assert.match(doc, /@keyframes dt-reveal/);
  assert.match(doc, /prefers-reduced-motion: reduce\) \{[^@]*\.dt-anim-reveal[^{]*\{ animation: none !important; \}/);
});

test("connectors accept duration and delay, and drawn labels follow the stroke", () => {
  const timed = connector([[0, 0], [100, 0]], { animate: "draw", duration: 0.8, delay: 1.2, label: "reports to" });
  assert.match(timed, /class="dt-anim-draw"[^>]*style="animation-duration:0.8s;animation-delay:1.2s"/);
  assert.match(timed, /<path class="dt-anim-draw-head" style="animation-duration:0.8s;animation-delay:1.2s"/);
  assert.match(timed, /<g class="dt-anim-draw-head" style="animation-duration:0.8s;animation-delay:1.2s"><text/);

  const flow = connector([[0, 0], [100, 0]], { animate: "flow", delay: 2, label: "sync" });
  assert.match(flow, /class="dt-anim-flow" style="animation-delay:2s"/);
  assert.doesNotMatch(flow, /dt-anim-draw-head/);

  const stops = connector([[0, 0], [50, 0], [100, 0]], { animate: "node", delay: 1 });
  assert.match(stops, /animation-delay:1\.00s/);
  assert.match(stops, /animation-delay:1\.70s/);

  // Timing never leaks into a static connector.
  assert.doesNotMatch(connector([[0, 0], [100, 0]], { duration: 1, delay: 1 }), /style=/);
});

test("hierarchy connectors stay static by default and animate from the parent", () => {
  const still = hierarchyConnector(300, 100, [100, 300, 500], 200);
  assert.doesNotMatch(still, /dt-anim-/);
  assert.equal((still.match(/<path/g) || []).length, 5);

  const drawn = hierarchyConnector(300, 100, [100, 300, 500], 200, { animate: true, arrow: true, delay: 0.5, duration: 0.9 });
  assert.equal((drawn.match(/class="dt-anim-draw"/g) || []).length, 3);
  assert.match(drawn, /points="300,100 300,150 100,150 100,200"/);
  assert.match(drawn, /points="300,100 300,200"/);
  assert.equal((drawn.match(/class="dt-anim-draw-head" style="animation-duration:0.9s;animation-delay:0.5s"/g) || []).length, 3);
  assert.doesNotMatch(drawn, /marker-/);

  const flowing = hierarchyConnector(300, 100, [100, 300, 500], 200, { animate: "flow" });
  assert.match(flowing, /<g opacity="0.24">/);
  assert.equal((flowing.match(/class="dt-anim-flow"/g) || []).length, 3);
  // Side routes are 300 px, the centre route is 100 px: one shared scale.
  assert.equal((flowing.match(/pathLength="100"/g) || []).length, 2);
  assert.match(flowing, /pathLength="33.33"/);
  assert.equal((flowing.match(/<path d=/g) || []).length, 5);

  const travelling = hierarchyConnector(300, 100, [100, 500], 200, { animate: "travel" });
  assert.equal((travelling.match(/class="dt-anim-travel"/g) || []).length, 4);

  assert.match(hierarchyConnector(300, 100, [100, 500], 200, { animate: "pulse", delay: 1 }), /^<g class="dt-anim-pulse" style="animation-delay:1s">/);
  assert.equal((hierarchyConnector(300, 100, [100, 500], 200, { animate: "dash" }).match(/class="dt-anim-dash"/g) || []).length, 2);
  assert.equal((hierarchyConnector(300, 100, [100, 500], 200, { animate: "node" }).match(/class="dt-anim-node"/g) || []).length, 4);
  assert.doesNotMatch(hierarchyConnector(300, 100, [100, 500], 200, { animate: "wobble" }), /dt-anim-/);
});

test("build motion reveals nodes by level and draws edges after their source", () => {
  const nodes = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }, { id: "x" }, { id: "y" }];
  const edges = [
    { from: "a", to: "b" }, { from: "a", to: "c" }, { from: "b", to: "d" }, { from: "d", to: "b" },
    { from: "x", to: "y" }, { from: "y", to: "x" }, { from: "a", to: "ghost" },
  ];
  assert.equal(buildSequence(nodes, edges, undefined), null);
  assert.equal(buildSequence(nodes, edges, "spin"), null);
  const sequence = buildSequence(nodes, edges, { preset: "build", step: 1, start: 0 });
  assert.deepEqual(["a", "b", "c", "d", "x", "y"].map((id) => sequence.depth.get(id)), [0, 1, 1, 2, 0, 1]);
  assert.equal(sequence.nodeDelay("d"), 2);
  assert.equal(sequence.edgeDelay({ from: "b", to: "d" }), 1.2);
  assert.equal(sequence.edgeDuration, 0.8);

  const spec = {
    title: "Org",
    motion: "build",
    nodes: [
      { id: "lead", label: "Lead", x: 200, y: 0 },
      { id: "one", label: "One", x: 0, y: 200 },
      { id: "two", label: "Two", x: 400, y: 200, delay: 3 },
    ],
    edges: [
      { from: "lead", to: "one", label: "owns" },
      { from: "lead", to: "two", animate: false },
    ],
  };
  assert.equal(validateSpec(spec).ok, true);
  const out = renderDiagram(spec);
  assert.equal((out.match(/class="dt-anim-reveal"/g) || []).length, 3);
  assert.match(out, /class="dt-anim-reveal" style="animation-delay:0.2s"/);
  assert.match(out, /class="dt-anim-reveal" style="animation-delay:0.7s"/);
  assert.match(out, /class="dt-anim-reveal" style="animation-delay:3s"/);
  assert.equal((out.match(/class="dt-anim-draw"/g) || []).length, 1);
  assert.match(out, /class="dt-anim-draw"[^>]*style="animation-duration:0.4s;animation-delay:0.4s"/);
  assert.match(out, /@keyframes dt-reveal/);

  const explicit = renderDiagram({ ...spec, edges: [{ from: "lead", to: "one", animate: "flow" }] });
  assert.match(explicit, /class="dt-anim-flow"\/>/);
  assert.doesNotMatch(explicit, /class="dt-anim-draw"/);

  const still = renderDiagram({ ...spec, motion: undefined });
  assert.doesNotMatch(still, /dt-anim-/);
  const single = renderDiagram({ title: "One", nodes: [{ id: "a", label: "A", animate: "reveal", delay: 0.5 }, { id: "b", label: "B" }] });
  assert.equal((single.match(/class="dt-anim-reveal"/g) || []).length, 1);
});

test("validateSpec checks motion presets and timing", () => {
  const base = { title: "T", nodes: [{ id: "a", label: "A" }, { id: "b", label: "B" }] };
  assert.equal(validateSpec({ ...base, motion: "build" }).ok, true);
  assert.equal(validateSpec({ ...base, motion: { preset: "build", step: 0.4, start: 0 } }).ok, true);
  assert.equal(validateSpec({ ...base, motion: false }).ok, true);
  const { errors } = validateSpec({
    title: "T",
    motion: { step: 0 },
    nodes: [{ id: "a", label: "A", animate: "spin", delay: -1 }, { id: "b", label: "B" }],
    edges: [{ from: "a", to: "b", delay: -2, duration: 0 }],
  });
  const has = (fragment) => assert.ok(errors.some((error) => error.includes(fragment)), `expected: ${fragment}\n${errors.join("\n")}`);
  has("motion.preset: is required");
  has("motion.step: must be >= 0.1");
  has("nodes[0].animate: must be one of reveal");
  has("nodes[0].delay: must be >= 0");
  has("edges[0].delay: must be >= 0");
  has("edges[0].duration: must be >= 0.1");
  assert.deepEqual(validateSpec({ ...base, motion: "spin" }).errors, ["motion: must be one of build"]);
  assert.deepEqual(validateSpec({ ...base, motion: 3 }).errors, ["motion: must be a preset name or an object"]);
});
