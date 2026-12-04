// Tests for the extended catalogue: palette, arrowheads, shapes, tables,
// windows, terminals and fonts.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";
import {
  validateSpec, nodeTypes, nodeSystems, nodeDirections, nodeSides, fontRoleNames, fontIds, terminalTones,
} from "../src/generator/validate.js";
import { renderDiagram, routeEdge } from "../src/generator/render.js";
import { embedFonts, fontAvailable, fontPath } from "../src/generator/fonts.js";

const read = (relative) => fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");

// Colours the main palette allows, as CSS variables and as literal values.
const paletteVariables = new Set(C.palette.map((color) => color.token));
const paletteHexes = new Set(C.palette.map((color) => color.hex.toUpperCase()));

/** Fails when markup uses a colour outside the main palette. */
function assertPaletteOnly(markup, label) {
  for (const [, name] of markup.matchAll(/var\((--dt-(?!font|caret)[a-z-]+)/g)) {
    assert.ok(paletteVariables.has(name), `${label}: ${name} is not in the main palette`);
  }
  for (const [hex] of markup.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    assert.ok(paletteHexes.has(hex.toUpperCase()), `${label}: ${hex} is not in the main palette`);
  }
}

test("the main palette has eight colours that match the design tokens", () => {
  const tokens = JSON.parse(read("assets/tokens/tokens.json"));
  assert.equal(C.palette.length, 8);
  for (const color of C.palette) {
    assert.equal(tokens.color[color.id].value, color.hex, color.name);
    assert.match(read("assets/css/tokens.css"), new RegExp(`${color.token}: ${color.hex};`));
    assert.equal(theme[color.id], `var(${color.token})`);
  }
  assert.deepEqual(C.palette.map((color) => color.name), [
    "Carbon Black", "Graphite", "Dark Steel", "Technical Grey", "Silver", "Technical White", "Electric Lime", "Lime Dark",
  ]);
  assert.equal(Object.values(C.paletteDistribution).reduce((sum, share) => sum + share, 0), 100);
  assert.equal(C.paletteDistribution.accent, 7);
});

test("extended arrowheads define scoped markers, hollow fills and compound heads", () => {
  assert.equal(new Set(C.arrowheadShapes).size, C.arrowheadShapes.length);
  assert.deepEqual(C.arrowheadCatalog.map((head) => head.id), C.arrowheadShapes);
  assert.deepEqual([...new Set(C.arrowheadCatalog.map((head) => head.family))].sort(), ["cardinality", "direction", "structure"]);

  for (const shape of C.arrowheadShapes) {
    const doc = C.svg(C.connector([[0, 0], [100, 0]], { arrow: { start: shape, end: shape } }));
    const id = shape === "triangle" ? "arrow" : `head-${shape}`;
    assert.match(doc, new RegExp(`<marker id="dt-[a-z0-9]+-${id}" `), shape);
    assert.equal((doc.match(/<marker /g) || []).length, 1, shape);
  }

  const hollow = C.svg(C.connector([[0, 0], [100, 0]], { arrow: "triangle-open", color: theme.accent }));
  assert.match(hollow, /<marker id="dt-[a-z0-9]+-head-triangle-open-accent"[^>]*><path d="[^"]+" fill="#101214" stroke="#B9F21D"/);

  const compound = C.svg(C.connector([[0, 0], [100, 0]], { arrow: { start: "one-only", end: "zero-many" } }));
  assert.match(compound, /markerWidth="14"[^>]*refX="13"/);
  assert.match(compound, /markerWidth="20"[^>]*refX="19"[^>]*><path [^>]*fill="#101214"[^>]*\/><path d="M10 5 L19 1/);

  // A drawn connector renders compound heads as a group that appears with the stroke.
  const drawn = C.connector([[0, 0], [100, 0]], { arrow: "zero-one", animate: "draw" });
  assert.match(drawn, /<g class="dt-anim-draw-head" transform="translate\(100 0\) rotate\(0\.00\) translate\(-19 -5\)"><path /);
  assert.doesNotMatch(drawn, /marker-end/);
});

test("every catalogue shape renders, escapes its label and stays in the palette", () => {
  assert.equal(C.shapeCatalog.length, 20);
  assert.deepEqual(C.shapeIds, C.shapeCatalog.map((item) => item.id));
  for (const item of C.shapeCatalog) {
    const markup = C.shape(item.id, 10, 20, 180, 72, "A < B", { subtitle: "note" });
    assert.match(markup, /^<g>.*<\/g>$/s, item.id);
    assert.match(markup, /<(path|polygon|rect|circle) /, item.id);
    assert.match(markup, /A &lt; B/, item.id);
    assert.doesNotMatch(markup, /NaN|undefined/, item.id);
    assertPaletteOnly(markup, item.id);
    assert.match(C.shape(item.id, 0, 0, 180, 72, "x", { accent: true }), /var\(--dt-accent\)/, item.id);
  }
  assert.equal(C.shape("not-a-shape", 0, 0, 10, 10, "x"), "");
});

test("block arrows point in five directions and steps can open a chain", () => {
  const points = (markup) => markup.match(/points="([^"]+)"/)[1].split(" ").map((pair) => pair.split(",").map(Number));
  const tip = (direction) => {
    const list = points(C.blockArrow(0, 0, 200, 60, "", { direction }));
    return { maxX: Math.max(...list.map(([x]) => x)), minX: Math.min(...list.map(([x]) => x)), count: list.length };
  };
  assert.deepEqual(tip("right"), { maxX: 200, minX: 0, count: 7 });
  assert.deepEqual(tip("left"), { maxX: 200, minX: 0, count: 7 });
  assert.equal(tip("both").count, 10);
  const down = points(C.blockArrow(0, 0, 60, 200, "", { direction: "down" }));
  assert.ok(down.some(([x, y]) => x === 30 && y === 200), "down arrow tips at the bottom centre");
  const up = points(C.blockArrow(0, 0, 60, 200, "", { direction: "up" }));
  assert.ok(up.some(([x, y]) => x === 30 && y === 0), "up arrow tips at the top centre");

  assert.equal(points(C.step(0, 0, 200, 60, "Plan", { first: true })).length, 5);
  assert.equal(points(C.step(0, 0, 200, 60, "Build")).length, 6);
});

test("tables render marks, chips and rows inside the main palette", () => {
  const matrix = C.matrixTable(0, 0, {
    columns: ["A", "B", "C"],
    highlight: 1,
    rows: [{ label: "One <1>", cells: [true, false, "partial"] }, { label: "Two", cells: ["5", "n/a", true] }],
  });
  assert.equal((matrix.match(/l3\.5 3\.5 l6\.5 -7\.5/g) || []).length, 2);
  assert.match(matrix, /One &lt;1&gt;/);
  assert.match(matrix, />n\/a</);
  assert.equal(C.tableHeight(2), 94);
  assert.equal(C.matrixTable(0, 0, { columns: [], rows: [] }), "");

  const raci = C.raciMatrix(0, 0, {
    roles: ["Lead", "Ops"],
    legend: true,
    tasks: [{ label: "Ship", assign: ["A", "R"] }, { label: "Review", assign: ["c", ""] }],
  });
  // One accountable chip in the table and one in the legend carry the lime fill.
  assert.equal((raci.match(/fill="var\(--dt-accent\)" stroke="var\(--dt-accent\)"/g) || []).length, 2);
  assert.match(raci, />RESPONSIBLE</);
  assert.deepEqual(C.raciRoles.map((role) => role.id), ["R", "A", "C", "I"]);

  const sheet = C.keyValueTable(0, 0, [["Owner", "Platform"], { key: "Status", value: "Active", accent: true }], { title: "Service" });
  assert.match(sheet, />SERVICE</);
  assert.match(sheet, /fill="var\(--dt-accent\)"[^>]*>Active</);

  const roster = C.rosterTable(0, 0, [
    { name: "Ada Moreno", role: "Lead", team: "Platform", status: "active", lead: true },
    { name: "Bruno Díaz", role: "SRE", team: "Platform" },
  ]);
  assert.match(roster, />AM</);
  assert.match(roster, />BD</);
  assert.match(roster, /stroke="var\(--dt-accent\)"/);

  for (const [label, markup] of Object.entries({ matrix, raci, sheet, roster })) {
    assert.doesNotMatch(markup, /NaN|undefined/, label);
    assertPaletteOnly(markup, label);
  }
});

test("windows draw macOS and Windows chrome without traffic-light colours", () => {
  const mac = C.windowFrame(0, 0, 400, 240, { os: "macos", title: "Notes <1>", content: "<circle id=\"inner\" r=\"1\"/>" });
  assert.equal((mac.match(/<circle cx="(16|32|48)" cy="15" r="4\.5"/g) || []).length, 3);
  assert.match(mac, /text-anchor="middle"[^>]*>Notes &lt;1&gt;</);
  assert.match(mac, /<circle id="inner" r="1"\/>/);

  const win = C.windowFrame(0, 0, 400, 240, { os: "windows", title: "Explorer", icon: "folder" });
  assert.doesNotMatch(win, /<circle cx="16"/);
  assert.match(win, /l9 9 M[\d.]+ [\d.]+ l-9 9/);
  assert.match(win, /class="dt-icon"/);
  assert.match(win, /text-anchor="start"[^>]*>Explorer</);

  assert.deepEqual(C.windowContentBox(10, 20, 400, 240, { os: "macos" }), { x: 10, y: 50, width: 400, height: 210 });
  assert.deepEqual(C.windowContentBox(10, 20, 400, 240, { os: "windows" }), { x: 10, y: 52, width: 400, height: 208 });
  assert.match(C.windowFrame(0, 0, 400, 240, { titleFace: "tech", title: "HUD" }), /font-family="var\(--dt-font-tech\)"/);
  assert.match(C.windowFrame(0, 0, 400, 240, { accent: true }), /fill="none" stroke="var\(--dt-accent\)"/);

  for (const [label, markup] of Object.entries({ mac, win })) assertPaletteOnly(markup, label);
});

test("a terminal is static by default and shows prompts, tones and a banner", () => {
  const lines = [
    { banner: "BOOT" },
    { command: "npm test" },
    "plain output",
    { text: "ok <done>", tone: "accent" },
    { text: "# note", tone: "muted" },
    { command: "dir", prompt: "C:>" },
  ];
  const out = C.terminal(0, 0, 520, 280, { os: "windows", title: "Shell", lines });
  assert.doesNotMatch(out, /dt-anim-/);
  assert.match(out, /font-family="var\(--dt-font-tech\)"[^>]*>BOOT</);
  assert.match(out, /fill="var\(--dt-accent\)"[^>]*font-weight="600"[^>]*>&gt;</);
  assert.match(out, />C:&gt;</);
  assert.match(out, />npm test</);
  assert.match(out, /fill="var\(--dt-line-strong\)"[^>]*>plain output</);
  assert.match(out, /fill="var\(--dt-accent\)"[^>]*>ok &lt;done&gt;</);
  assert.match(out, /fill="var\(--dt-line\)"[^>]*># note</);
  assert.equal(C.terminalDuration(520, 280, { lines }), 0);
  assertPaletteOnly(out, "terminal");

  // No cursor on request, and the default prompt follows the operating system.
  assert.doesNotMatch(C.terminal(0, 0, 520, 280, { lines: ["x"], cursor: false }), /width="7\.2" height="14\.4"/);
  assert.match(C.terminal(0, 0, 520, 280, { os: "macos", lines: [{ command: "ls" }] }), />\$</);
});

test("a typing terminal types each command once and holds the final screen", () => {
  const lines = [{ command: "npm test" }, "ok", { command: "ls" }];
  const out = C.terminal(0, 0, 520, 280, { lines, typing: true, speed: 20, delay: 1, pause: 0.5 });

  // "npm test" is 8 characters: 0.4 s at 20 characters per second, starting at 1 s.
  assert.match(out, /class="dt-anim-type"[^>]*width="57\.6"[^>]*opacity="0" style="animation-duration:0\.4s;animation-delay:1s;animation-timing-function:steps\(8,end\)"/);
  assert.match(out, /textLength="57\.6" lengthAdjust="spacing"[^>]*>npm test</);
  assert.match(out, /class="dt-anim-caret" opacity="0" style="[^"]*--dt-caret-x:57\.6px"/);
  // The caret rests at the end of the first command until the second starts at 2.02 s.
  assert.match(out, /class="dt-anim-caret-rest" opacity="0" style="animation-duration:0\.62s;animation-delay:1\.4s"/);
  assert.match(out, /<g class="dt-anim-appear" style="animation-delay:1\.9s"><text [^>]*>ok</);
  assert.match(out, /steps\(2,end\)/);
  assert.equal((out.match(/class="dt-anim-type"/g) || []).length, 2);
  assert.equal((out.match(/class="dt-anim-caret-blink"/g) || []).length, 1);
  assert.equal(C.terminalDuration(520, 280, { lines, typing: true, speed: 20, delay: 1, pause: 0.5 }), 2.62);

  const doc = C.svg(out);
  assert.match(doc, /@keyframes dt-type/);
  assert.match(doc, /\.dt-anim-type \{ transform-box: fill-box; transform-origin: right center;/);
  assert.match(doc, /prefers-reduced-motion: reduce\) \{ [^}]*\.dt-anim-type, \.dt-anim-caret, \.dt-anim-caret-rest \{ display: none; \}/);
  assert.match(doc, /prefers-reduced-motion: reduce\) \{[^@]*\.dt-anim-appear, \.dt-anim-caret-blink \{ animation: none !important; \}/);
});

test("a terminal keeps its latest lines and truncates long ones", () => {
  const many = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`);
  const out = C.terminal(0, 0, 400, 160, { lines: many });
  assert.doesNotMatch(out, />line 1</);
  assert.match(out, />line 30</);
  const long = C.terminal(0, 0, 200, 160, { lines: ["x".repeat(80)] });
  assert.match(long, />x+…</);
});

test("the font catalogue separates bundled faces from local-only faces", () => {
  const bundled = C.fontCatalog.filter((font) => font.bundled);
  const local = C.fontCatalog.filter((font) => !font.bundled);
  assert.deepEqual(bundled.map((font) => font.id), ["greensystems", "greensystems-outline", "chakra-petch", "lazenby-computer-smooth", "lazenby-computer-liquid"]);
  assert.deepEqual(local.map((font) => font.id), ["terminator-real-nfi", "tourner", "futuristic-armour"]);

  for (const font of bundled) {
    assert.ok(fontAvailable(font.id), `${font.id} ships with the repository`);
    assert.ok(font.accents, `${font.id} covers Spanish`);
    assert.ok(!font.file.includes("/local/"));
  }
  for (const font of local) {
    assert.ok(font.file.startsWith("assets/fonts/local/"), font.id);
    assert.equal(font.accents, false);
  }

  // Redistributable faces keep their licence next to the files.
  assert.match(read("assets/fonts/lazenby-computer/LICENSE.txt"), /Attribution-ShareAlike 4\.0/);
  assert.match(read("assets/fonts/lazenby-computer/LICENSE.txt"), /Andrew Young/);
  assert.ok(fs.existsSync(new URL("../assets/fonts/chakra-petch/OFL.txt", import.meta.url)));
  // Local-only faces stay out of version control.
  const ignore = read(".gitignore");
  assert.match(ignore, /^assets\/fonts\/local\/\*$/m);
  assert.match(ignore, /^!assets\/fonts\/local\/README\.md$/m);
});

test("font helpers build stacks, variables and embedded faces", () => {
  assert.equal(C.fontStack("lazenby-computer-liquid"), '"Lazenby Computer Liquid","Lazenby Computer Smooth","Chakra Petch","Space Grotesk",Arial,sans-serif');
  assert.equal(C.fontStack("chakra-petch"), '"Chakra Petch","Space Grotesk",Arial,sans-serif');
  assert.equal(C.fontStack("tourner", "display"), '"Tourner","Chakra Petch","Space Grotesk",Arial,sans-serif');
  assert.equal(C.fontStack("missing"), C.fontRoles.display.fallback);

  assert.equal(C.fontVariables({ display: "tourner", nope: "tourner", tech: "missing" }), '--dt-font-display:"Tourner","Chakra Petch","Space Grotesk",Arial,sans-serif;');
  assert.equal(C.fontVariables(null), "");

  assert.equal(C.fontCovers("tourner", "PLATFORM 2026"), true);
  assert.equal(C.fontCovers("tourner", "DIRECCIÓN"), false);
  assert.equal(C.fontCovers("lazenby-computer-smooth", "DIRECCIÓN"), true);

  const doc = C.svg(C.heading(0, 40, "HUD", { face: "tech" }), { fonts: { display: "futuristic-armour" } });
  assert.match(doc, /--dt-font-tech:"Lazenby Computer Smooth","Chakra Petch"/);
  assert.match(doc, /--dt-font-display:"Futuristic Armour","Chakra Petch"/);
  assert.match(doc, /font-family="var\(--dt-font-tech\)"/);

  const embedded = embedFonts(["lazenby-computer-smooth", "not-a-font"]);
  assert.deepEqual(embedded.embedded, ["lazenby-computer-smooth"]);
  assert.deepEqual(embedded.missing, ["not-a-font"]);
  assert.match(embedded.css, /^@font-face\{font-family:"Lazenby Computer Smooth";[^}]*src:url\(data:font\/ttf;base64,[A-Za-z0-9+/=]+\) format\("truetype"\)\}$/);
  assert.ok(fontPath("tourner").replaceAll("\\", "/").endsWith("assets/fonts/local/tourner.ttf"));
});

test("committed showcases never embed a local-only face", () => {
  const localFamilies = C.fontCatalog.filter((font) => !font.bundled).map((font) => font.family);
  const directory = new URL("../examples/", import.meta.url);
  for (const name of fs.readdirSync(directory).filter((file) => file.endsWith(".svg"))) {
    const source = fs.readFileSync(new URL(name, directory), "utf8");
    for (const family of localFamilies) {
      assert.ok(!source.includes(`@font-face{font-family:"${family}"`), `${name} embeds ${family}`);
    }
  }
  const windows = read("examples/library-windows.svg");
  assert.match(windows, /@font-face\{font-family:"Lazenby Computer Smooth"/);
});

test("the generator renders shapes, windows, terminals and tables", () => {
  const spec = {
    title: "Catalogue",
    fonts: { display: "lazenby-computer-liquid" },
    nodes: [
      { id: "io", type: "parallelogram", label: "Data", x: 0, y: 0, width: 200, height: 60 },
      { id: "arrow", type: "block-arrow", label: "Go", direction: "left", x: 300, y: 0, width: 160, height: 60 },
      { id: "span", type: "bracket", label: "Rows", side: "right", x: 500, y: 0, width: 24, height: 60 },
      { id: "win", type: "window", os: "windows", label: "Viewer", subtitle: "preview", icon: "window", x: 0, y: 100, width: 300, height: 160 },
      { id: "term", type: "terminal", label: "Shell", typing: true, speed: 10, prompt: "%", lines: [{ command: "go" }, "done"], x: 320, y: 100, width: 300, height: 160 },
      { id: "sheet", type: "table", label: "Facts", rows: [["Owner", "Team"], { key: "State", value: "Live", accent: true }], x: 0, y: 300, width: 300, height: 100 },
    ],
    edges: [{ from: "io", to: "arrow", arrow: "zero-many" }],
  };
  assert.deepEqual(validateSpec(spec).errors, []);
  const out = renderDiagram(spec);
  assert.doesNotMatch(out, /NaN|undefined/);
  assert.match(out, /<polygon points="21,0 200,0 179,60 0,60"/);
  assert.match(out, />Viewer</);
  assert.match(out, />preview</);
  assert.match(out, /class="dt-anim-type"[^>]*steps\(2,end\)/);
  assert.match(out, />%</);
  assert.match(out, />FACTS</);
  assert.match(out, /--dt-font-display:"Lazenby Computer Liquid"/);
  assert.match(out, /head-zero-many/);

  // The connector leaves the parallelogram on its slanted edge, not on the bounding box.
  const route = routeEdge(spec.nodes[0], spec.nodes[1]);
  assert.deepEqual(route[0], [189.5, 30]);
  assert.deepEqual(route[route.length - 1], [300, 30]);
  assert.deepEqual(routeEdge({ type: "document", x: 0, y: 0, width: 200, height: 100 }, { x: 0, y: 300, width: 200, height: 60 })[0], [100, 90]);
  assert.deepEqual(routeEdge({ type: "merge", x: 0, y: 0, width: 200, height: 100 }, { x: 400, y: 20, width: 200, height: 60 })[0], [150, 50]);
});

test("a terminal in a build sequence starts typing after it is revealed", () => {
  const out = renderDiagram({
    title: "Build",
    motion: { preset: "build", step: 1, start: 0 },
    nodes: [
      { id: "a", label: "Start", x: 0, y: 0 },
      { id: "t", type: "terminal", label: "Shell", typing: true, speed: 10, lines: [{ command: "go" }], x: 300, y: 0, width: 300, height: 160 },
    ],
    edges: [{ from: "a", to: "t" }],
  });
  // Level 1 reveals at 1 s; typing waits a further 0.4 s.
  assert.match(out, /<g class="dt-anim-reveal" style="animation-delay:1s">/);
  assert.match(out, /class="dt-anim-type"[^>]*animation-delay:1\.4s/);
});

test("validateSpec checks fonts, windows, terminal lines and table rows", () => {
  const { errors } = validateSpec({
    title: "Bad",
    fonts: { display: "comic-sans", headline: "tourner" },
    nodes: [
      { id: "t", label: "T", type: "terminal", os: "linux", typing: "yes", speed: 0, lines: ["ok", 5, { text: "a", command: "b" }, { text: "a", tone: "loud" }, {}] },
      { id: "r", label: "R", type: "table", rows: [["only-one"], { value: "x" }, 3] },
      { id: "b", label: "B", type: "block-arrow", direction: "sideways", side: "middle" },
    ],
  });
  const has = (fragment) => assert.ok(errors.some((error) => error.includes(fragment)), `expected an error containing: ${fragment}\n${errors.join("\n")}`);
  has("fonts.display: must be one of");
  has("fonts.headline: unknown role");
  has("nodes[0].os: must be one of macos, windows");
  has("nodes[0].typing: must be a boolean");
  has("nodes[0].speed: must be >= 1");
  has("nodes[0].lines[1]: must be a string or a line object");
  has("nodes[0].lines[2]: must include exactly one of text, command or banner");
  has("nodes[0].lines[3].tone: must be one of");
  has("nodes[0].lines[4]: must include exactly one of text, command or banner");
  has("nodes[1].rows[0]: must be a [key, value] pair");
  has("nodes[1].rows[1].key: is required");
  has("nodes[1].rows[2]: must be a [key, value] pair or an object");
  has("nodes[2].direction: must be one of");
  has("nodes[2].side: must be one of left, right");
});

test("the JSON schema mirrors the new node types, fonts and terminal lines", () => {
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  const { node, arrowHead, arrow, fonts, line } = schema.$defs;
  for (const id of [...C.shapeIds, "window", "terminal", "table"]) assert.ok(nodeTypes.includes(id), id);
  assert.deepEqual(node.properties.type.enum, nodeTypes);
  assert.deepEqual(node.properties.os.enum, nodeSystems);
  assert.deepEqual(node.properties.direction.enum, nodeDirections);
  assert.deepEqual(node.properties.side.enum, nodeSides);
  assert.deepEqual(Object.keys(fonts.properties), fontRoleNames);
  for (const role of fontRoleNames) assert.deepEqual(fonts.properties[role].enum, fontIds);
  assert.deepEqual(line.oneOf.find((option) => option.properties?.tone).properties.tone.enum, terminalTones);
  for (const shape of C.arrowheadShapes) {
    assert.ok(arrowHead.oneOf[2].enum.includes(shape), `arrowHead: ${shape}`);
    assert.ok(arrow.oneOf[1].enum.includes(shape), `arrow: ${shape}`);
  }
  assert.equal(schema.properties.fonts.$ref, "#/$defs/fonts");
});

test("new showcases stay inside the main palette", () => {
  // The shared poster header and footer use the derived secondary-text tint,
  // so it is the one extra colour a showcase page may carry.
  paletteVariables.add("--dt-text-muted");
  // Showcases embed fonts as base64, which can contain "#" sequences: strip them first.
  for (const name of ["library-shapes.svg", "library-tables.svg", "library-windows.svg", "library-typography.svg", "library-palette.svg", "library-illustrations.svg"]) {
    const source = read(`examples/${name}`).replace(/@font-face\{[^}]*\}/g, "").replace(/svg\{[^}]*\}/, "");
    assertPaletteOnly(source, name);
  }
});
