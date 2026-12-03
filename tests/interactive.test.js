// Tests for the interactive HTML export, the tree layout and the editor model.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import * as C from "../src/svg/index.js";
import { renderDiagram, VERSION } from "../src/generator/render.js";
import { validateSpec, linkPattern } from "../src/generator/validate.js";
import { renderInteractive, interactiveData, autoSlides, slugify, interactiveLanguages } from "../src/generator/interactive.js";
import { layoutTree } from "../src/generator/layout.js";
import { runtime } from "../src/interactive/runtime.js";
import { interactiveStyles } from "../src/interactive/styles.js";
import * as M from "../src/editor/model.js";

const read = (relative) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
const example = () => JSON.parse(read("examples/org-chart-interactive.json"));

const small = () => ({
  title: "Small team",
  width: 800,
  height: 480,
  nodes: [
    { id: "lead", label: "Lead", x: 320, y: 48, width: 160, height: 64, info: "Runs the team.", details: [["Reports", "2"], { key: "Site", value: "Remote" }], href: "https://example.com/lead" },
    { id: "a", label: "Design", x: 160, y: 240, width: 160, height: 64 },
    { id: "b", label: "Build", x: 480, y: 240, width: 160, height: 64 },
  ],
  edges: [
    { from: "lead", to: "a", info: "Reporting line." },
    { from: "lead", to: "b" },
  ],
  groups: [{ label: "Makers", x: 120, y: 200, width: 560, height: 144, info: "People who ship." }],
});

test("the interactive flag only adds wrappers; the default output is unchanged", () => {
  const spec = small();
  const plain = renderDiagram(spec);
  const interactive = renderDiagram(spec, { interactive: true });
  assert.ok(!plain.includes("data-node"));
  assert.ok(!plain.includes("dt-edge"));
  for (const id of ["lead", "a", "b"]) assert.match(interactive, new RegExp(`<g class="dt-node" data-node="${id}">`));
  assert.match(interactive, /<g class="dt-edge" data-edge="0" data-from="lead" data-to="a">/);
  assert.match(interactive, /<g class="dt-edge" data-edge="1" data-from="lead" data-to="b">/);
  assert.match(interactive, /<g class="dt-group" data-group="0">/);
  const unwrap = (markup) => markup.replace(/<g class="dt-(node|edge|group)"[^>]*>/g, "<g>");
  assert.equal(unwrap(interactive).replace(/<g>|<\/g>/g, "").length, plain.replace(/<g>|<\/g>/g, "").length);
});

test("interactive data carries hover text, facts, links and connections", () => {
  const data = interactiveData(small());
  const lead = data.nodes.find((node) => node.id === "lead");
  assert.equal(lead.info, "Runs the team.");
  assert.deepEqual(lead.details, [{ key: "Reports", value: "2" }, { key: "Site", value: "Remote" }]);
  assert.equal(lead.href, "https://example.com/lead");
  assert.ok(lead.search.includes("remote"));
  assert.deepEqual(data.edges.map((edge) => [edge.index, edge.from, edge.to, edge.info]), [[0, "lead", "a", "Reporting line."], [1, "lead", "b", ""]]);
  assert.deepEqual(data.groups[0].members, ["a", "b"]);
  assert.equal(data.groups[0].info, "People who ship.");
  assert.equal(data.slug, "small-team");
  assert.equal(data.lang, "en");
});

test("unsafe links and unknown ends never reach the page", () => {
  const spec = small();
  spec.nodes[0].href = "javascript:alert(1)";
  spec.edges.splice(1, 0, { from: "lead", to: "ghost" });
  const data = interactiveData(spec);
  assert.equal(data.nodes[0].href, "");
  assert.equal(data.edges[1].missing, true);
  assert.equal(data.edges[2].index, 2);
  assert.equal(data.edges[2].to, "b");
  assert.ok(linkPattern.test("mailto:team@example.com"));
  assert.ok(!linkPattern.test("javascript:alert(1)"));
});

test("slides come from the specification or from the levels of the graph", () => {
  const auto = interactiveData(small());
  assert.equal(auto.autoSlides, true);
  assert.deepEqual(auto.slides.map((slide) => slide.focus), [[], ["lead"], ["a", "b"]]);
  assert.equal(auto.slides[0].title, "Small team");
  assert.equal(autoSlides({ title: "One", nodes: [{ id: "x", label: "X" }] }).length, 1);

  const spec = small();
  spec.slides = [{ title: "Start", notes: "Only the lead.", focus: ["lead", "ghost"] }, { title: "Everyone" }];
  spec.presentation = { progressive: true, autoplay: 6, loop: true };
  const declared = interactiveData(spec);
  assert.equal(declared.autoSlides, false);
  assert.deepEqual(declared.slides, [{ title: "Start", notes: "Only the lead.", focus: ["lead"] }, { title: "Everyone", notes: "", focus: [] }]);
  assert.deepEqual(declared.presentation, { progressive: true, autoplay: 6, loop: true, animate: true });
  assert.equal(interactiveData({ ...spec, presentation: { animate: false } }).presentation.animate, false);
});

test("the validator checks hover text, facts, links, slides and presentation options", () => {
  assert.equal(validateSpec(small()).ok, true);
  const spec = small();
  spec.nodes[0].info = 4;
  spec.nodes[0].href = "ftp://example.com";
  spec.nodes[1].details = [["only-key"]];
  spec.edges[0].info = false;
  spec.groups[0].info = [];
  spec.slides = [{ notes: "No title" }, { title: "Bad focus", focus: ["ghost"] }, { title: "Bad notes", notes: 3 }];
  spec.presentation = { progressive: "yes", autoplay: 1 };
  const { ok, errors } = validateSpec(spec);
  const has = (fragment) => assert.ok(errors.some((error) => error.includes(fragment)), `${fragment}\n${errors.join("\n")}`);
  assert.equal(ok, false);
  has("nodes[0].info");
  has("nodes[0].href");
  has("nodes[1].details[0]");
  has("edges[0].info");
  has("groups[0].info");
  has("slides[0].title: is required");
  has('slides[1].focus[0]: unknown node "ghost"');
  has("slides[2].notes");
  has("presentation.progressive");
  has("presentation.autoplay");
});

test("the JSON schema mirrors the interactive fields", () => {
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  const { node, edge, group, slide, presentation } = schema.$defs;
  assert.equal(node.properties.info.type, "string");
  assert.equal(node.properties.details.items.$ref, "#/$defs/row");
  assert.equal(edge.properties.info.type, "string");
  assert.equal(group.properties.info.type, "string");
  const pattern = new RegExp(node.properties.href.pattern);
  for (const link of ["https://example.com", "HTTP://example.com", "mailto:a@example.com", "#node=cto", "javascript:alert(1)", "ftp://example.com", "example.com"]) {
    assert.equal(pattern.test(link), linkPattern.test(link), link);
  }
  assert.deepEqual(slide.required, ["title"]);
  assert.deepEqual(Object.keys(slide.properties), ["title", "notes", "focus"]);
  assert.deepEqual(Object.keys(presentation.properties), ["progressive", "loop", "autoplay", "animate"]);
  assert.equal(presentation.properties.autoplay.minimum, 2);
  assert.equal(schema.properties.slides.items.$ref, "#/$defs/slide");
  assert.equal(schema.properties.presentation.$ref, "#/$defs/presentation");
});

test("the interactive page is one self-contained document", () => {
  const html = renderInteractive(small());
  assert.ok(html.startsWith("<!doctype html>"));
  assert.match(html, new RegExp(`<meta name="generator" content="Dark Technical ${VERSION.replaceAll(".", "\\.")}">`));
  assert.ok(!/<link\b|<script[^>]+src=|<img\b|@import|url\(\s*["']?https?:/i.test(html), "no external resources");
  assert.equal(html.match(/<script/g).length, 2);
  assert.equal(html.match(/<\/script>/g).length, 2);
  const json = html.match(/<script type="application\/json" id="dti-data">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(json);
  assert.equal(data.title, "Small team");
  assert.equal(data.spec.nodes.length, 3);
  for (const action of ["search", "zoom-in", "zoom-out", "fit", "replay", "export", "help", "present", "prev", "next", "fullscreen", "exit"]) {
    assert.ok(html.includes(`data-act="${action}"`), action);
  }
  for (const kind of ["svg", "png", "copy", "json", "print", "link"]) assert.ok(html.includes(`data-export="${kind}"`), kind);
  assert.equal(html.match(/data-slide-dot=/g).length, 3);
});

test("text from the specification cannot break out of the page", () => {
  const spec = small();
  spec.title = "</script><script>alert(1)</script>";
  spec.nodes[0].info = "</script><img src=x onerror=alert(1)>";
  spec.nodes[0].label = "<b>Lead</b>";
  const html = renderInteractive(spec);
  assert.equal(html.match(/<script/g).length, 2);
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("<b>Lead</b>"));
  const data = JSON.parse(html.match(/id="dti-data">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.nodes[0].info, "</script><img src=x onerror=alert(1)>");
});

test("the page speaks the language of the specification", () => {
  assert.deepEqual(interactiveLanguages, ["en", "es"]);
  const english = interactiveData(small()).labels;
  const spanish = interactiveData({ ...small(), lang: "es" }).labels;
  assert.deepEqual(Object.keys(spanish).sort(), Object.keys(english).sort());
  assert.equal(spanish.exports.length, english.exports.length);
  assert.equal(spanish.shortcuts.length, english.shortcuts.length);
  assert.match(renderInteractive({ ...small(), lang: "es" }), /<html lang="es">/);
  assert.equal(interactiveData({ ...small(), lang: "fr" }).lang, "en");
});

test("the runtime is self-contained and the page chrome stays inside the palette", () => {
  const source = runtime.toString();
  assert.ok(!/<\/script/i.test(source), "the runtime must not contain a closing script tag");
  assert.ok(!/\b(import|require)\s*\(/.test(source), "the runtime must not load modules");
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(source), "the runtime must not talk to the network");
  assert.ok(!/\beval\s*\(|new Function\b|innerHTML\s*=|insertAdjacentHTML|document\.write/.test(source), "the runtime builds DOM nodes, never markup from data");
  const hexes = new Set(C.palette.map((color) => color.hex.toUpperCase()));
  // Derived tints the design tokens already define: muted text, subtle lines and the accent hover.
  for (const extra of ["#92999D", "#303639", "#D2FF45"]) hexes.add(extra);
  for (const [hex] of `${interactiveStyles}${read("editor/editor.css")}`.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    assert.ok(hexes.has(hex.toUpperCase()), `${hex} is not a design token`);
  }
});

test("slugify makes file-name-safe titles", () => {
  assert.equal(slugify("Organización técnica, 2026"), "organizacion-tecnica-2026");
  assert.equal(slugify("  ---  "), "diagram");
  assert.equal(slugify(undefined), "diagram");
});

test("the interactive example is valid, declares its slides and renders", () => {
  const spec = example();
  assert.equal(validateSpec(spec).ok, true);
  assert.equal(spec.slides.length, 6);
  for (const node of spec.nodes) {
    assert.ok(node.info, `${node.id}: info`);
    assert.ok(node.details.length, `${node.id}: details`);
  }
  const html = renderInteractive(spec);
  assert.equal(html.match(/class="dt-node"/g).length, spec.nodes.length);
  assert.equal(html.match(/class="dt-edge"/g).length, spec.edges.length);
  assert.equal(html.match(/data-slide-dot=/g).length, 6);
});

test("layoutTree centres parents over their reports and leaves the input alone", () => {
  const spec = {
    title: "Tree",
    width: 400,
    height: 200,
    nodes: [
      { id: "root", label: "Root", width: 160, height: 64 },
      { id: "l", label: "Left", width: 160, height: 64 },
      { id: "r", label: "Right", width: 160, height: 64 },
      { id: "rr", label: "Leaf", width: 160, height: 64 },
      { id: "free", label: "Unlinked", x: 8, y: 8, width: 80, height: 40 },
    ],
    edges: [{ from: "root", to: "l" }, { from: "root", to: "r" }, { from: "r", to: "rr" }, { from: "rr", to: "root" }],
  };
  const before = JSON.stringify(spec);
  const placed = layoutTree(spec, { gapX: 40, gapY: 96, margin: 64 });
  assert.equal(JSON.stringify(spec), before);
  const at = Object.fromEntries(placed.nodes.map((node) => [node.id, node]));
  const centre = (node) => node.x + node.width / 2;
  assert.equal(centre(at.root), (centre(at.l) + centre(at.r)) / 2);
  assert.equal(centre(at.rr), centre(at.r));
  assert.equal(at.l.y, at.r.y);
  assert.equal(at.l.y - at.root.y, 64 + 96);
  assert.equal(at.rr.y - at.r.y, 64 + 96);
  assert.ok(at.r.x - (at.l.x + at.l.width) >= 40);
  assert.deepEqual([at.free.x, at.free.y], [8, 8]);
  assert.deepEqual([placed.edges[0].fromPort, placed.edges[0].toPort], ["bottom", "top"]);
  assert.ok(placed.width >= at.r.x + at.r.width + 64);
  assert.ok(placed.height >= at.rr.y + at.rr.height + 64);
  assert.equal(validateSpec(placed).ok, true);
});

test("editor model: nodes are added, renamed, moved on the grid and removed", () => {
  let spec = M.emptySpec();
  const first = M.addNode(spec, "rect", { x: 101, y: 99 });
  spec = first.spec;
  const second = M.addNode(spec, "rect", { x: 300, y: 99 });
  spec = second.spec;
  assert.notEqual(first.id, second.id);
  assert.equal(spec.nodes[0].x % M.GRID, 0);
  assert.equal(spec.nodes[0].y % M.GRID, 0);

  spec = M.connect(spec, first.id, second.id, { points: [[10, 10], [20, 20]] });
  assert.equal(M.connect(spec, first.id, second.id).edges.length, 1, "no duplicate links");
  assert.equal(M.connect(spec, first.id, first.id).edges.length, 1, "no self links");
  assert.equal(M.connect(spec, first.id, "ghost").edges.length, 1, "no links to unknown nodes");

  spec = M.addSlide(spec, { title: "One", focus: [first.id] });
  spec = M.updateNode(spec, first.id, { id: "start", label: "Start", info: "First step." });
  assert.equal(spec.edges[0].from, "start");
  assert.deepEqual(spec.slides[0].focus, ["start"]);
  assert.equal(M.updateNode(spec, "start", { id: second.id }).nodes[0].id, "start", "an id in use is refused");
  assert.equal("info" in M.updateNode(spec, "start", { info: "" }).nodes[0], false, "empty values are removed");

  const both = M.moveNodes(spec, ["start", second.id], 13, -3);
  assert.deepEqual(both.edges[0].points, [[26, 10], [36, 20]]);
  const one = M.moveNodes(spec, ["start"], 16, 0);
  assert.equal(one.nodes[0].x, spec.nodes[0].x + 16);
  assert.equal("points" in one.edges[0], false, "a route is dropped when one end moves");
  assert.equal(M.resizeNode(spec, "start", 3, 201).nodes[0].width, 24);
  assert.equal(M.resizeNode(spec, "start", 3, 201).nodes[0].height, 200);

  const removed = M.removeNodes(spec, ["start"]);
  assert.equal(removed.nodes.length, 1);
  assert.equal(removed.edges.length, 0);
  assert.deepEqual(removed.slides[0].focus, []);
  assert.equal(spec.nodes.length, 2, "operations never change their input");
});

test("editor model: duplicates, reports, slides and facts", () => {
  const spec = small();
  const copy = M.duplicateNodes(spec, ["lead", "a"]);
  assert.equal(copy.ids.length, 2);
  assert.equal(copy.spec.nodes.length, 5);
  assert.equal(copy.spec.edges.length, 3);
  assert.deepEqual([copy.spec.edges[2].from, copy.spec.edges[2].to], copy.ids);
  assert.equal(new Set(copy.spec.nodes.map((node) => node.id)).size, 5);

  const report = M.addReport(spec, "lead");
  const child = report.spec.nodes.find((node) => node.id === report.id);
  const edge = report.spec.edges.at(-1);
  assert.ok(child.y > spec.nodes[0].y + spec.nodes[0].height);
  assert.ok(child.x >= 640, "a new report goes to the right of its siblings");
  assert.deepEqual([edge.from, edge.to, edge.fromPort, edge.toPort, edge.arrow], ["lead", report.id, "bottom", "top", false]);
  assert.equal(validateSpec(report.spec).ok, true);
  assert.equal(M.addReport(spec, "ghost").id, null);

  let deck = M.addSlide(M.addSlide(spec, { title: "A" }), { title: "B", focus: ["a"] });
  deck = M.moveSlide(deck, 1, -1);
  assert.deepEqual(deck.slides.map((slide) => slide.title), ["B", "A"]);
  assert.deepEqual(M.moveSlide(deck, 0, -1).slides.map((slide) => slide.title), ["B", "A"]);
  deck = M.updateSlide(deck, 0, { notes: "Hello" });
  assert.equal(deck.slides[0].notes, "Hello");
  assert.equal("slides" in M.removeSlide(M.removeSlide(deck, 0), 0), false);

  assert.deepEqual(M.parseDetails("Teams: 2\nno separator\n: nothing\nSite: Remote: yes"), [["Teams", "2"], ["Site", "Remote: yes"]]);
  assert.equal(M.formatDetails([["Teams", "2"], { key: "Site", value: "Remote" }]), "Teams: 2\nSite: Remote");

  const still = M.staticSpec({ ...spec, motion: "build", nodes: [{ ...spec.nodes[0], animate: "rise", delay: 1 }], edges: [{ ...spec.edges[0], animate: "flow" }] });
  assert.equal("motion" in still, false);
  assert.equal("animate" in still.nodes[0], false);
  assert.equal("animate" in still.edges[0], false);
});

test("editor model: history undoes and redoes whole specifications", () => {
  const history = M.createHistory(M.emptySpec(), 3);
  assert.equal(history.canUndo(), false);
  const first = history.current();
  history.push(first);
  assert.equal(history.canUndo(), false, "an unchanged specification is not a step");
  for (const title of ["A", "B", "C", "D"]) history.push({ ...history.current(), title });
  assert.equal(history.current().title, "D");
  assert.equal(history.undo().title, "C");
  assert.equal(history.undo().title, "B");
  assert.equal(history.redo().title, "C");
  history.push({ ...history.current(), title: "E" });
  assert.equal(history.canRedo(), false);
  history.undo();
  history.undo();
  history.undo();
  assert.equal(history.canUndo(), false, "history keeps at most its limit");
  assert.equal(history.reset({ title: "Fresh", nodes: [] }).title, "Fresh");
  assert.equal(history.canUndo(), false);
});

test("the editor page loads its modules and declares no outside scripts", () => {
  const html = read("editor/index.html");
  assert.match(html, /<script type="module" src="editor\.js"><\/script>/);
  assert.equal(html.match(/<script/g).length, 1);
  const source = read("editor/editor.js");
  for (const [, specifier] of source.matchAll(/from\s+"([^"]+)"/g)) {
    const local = /^\.\/[a-z0-9-]+\.js$/.test(specifier);
    assert.ok(specifier.startsWith("../src/") || local, `editor.js may only import the library or its own modules: ${specifier}`);
    assert.ok(fs.existsSync(new URL(`../editor/${specifier}`, import.meta.url)), specifier);
    // The editor's own modules stand alone: no imports at all.
    if (local) assert.doesNotMatch(read(`editor/${specifier.slice(2)}`), /^\s*import\s/m, `${specifier} imports nothing`);
  }
  for (const [, file] of source.matchAll(/"([a-z-]+\.json)"/g)) {
    assert.ok(fs.existsSync(new URL(`../examples/${file}`, import.meta.url)), `example ${file}`);
  }
  for (const [, name] of html.matchAll(/data-icon="([^"]+)"/g)) assert.ok(C.iconNames.includes(name), `icon ${name}`);
});
