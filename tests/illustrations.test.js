// Line illustrations: catalogue, drawing, illustration nodes and the editor model.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { findIllustrations, illustration, illustrationCategories, illustrationNames, illustrationPorts, illustrationRegistry, illustrationsIn } from "../src/svg/illustrations.js";
import { svg } from "../src/svg/components.js";
import { validateSpec } from "../src/generator/validate.js";
import { renderDiagram } from "../src/generator/render.js";
import { dictionaryKeys } from "../editor/i18n.js";
import * as M from "../src/editor/model.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("illustration catalogue covers computers, components, network and energy", () => {
  assert.deepEqual(illustrationCategories.map((category) => category.id), ["computers", "components", "network", "data", "energy", "security", "people", "media", "tools", "apps", "tiles"]);
  for (const name of [
    "monitor", "pc-tower", "laptop", "laptop-slim", "cpu", "cpu-square", "gpu", "gpu-dual", "ram", "motherboard",
    "hdd", "ssd", "nvme", "psu", "router", "server-rack", "satellite-dish", "satellite", "building", "datacenter",
    "sun", "solar-panel", "plug", "outlet", "energy", "battery", "power-tower",
  ]) assert.ok(illustrationNames.includes(name), name);
  assert.equal(illustrationCategories.reduce((sum, category) => sum + illustrationsIn(category.id).length, 0), illustrationNames.length);
  for (const name of illustrationNames) {
    const entry = illustrationRegistry[name];
    assert.ok(entry.w > 0 && entry.h > 0 && entry.label && entry.keywords.length, name);
    assert.match(entry.body, /class="[af]"/, `${name} has a lime accent`);
  }
  assert.ok(findIllustrations("intel").includes("cpu"));
  assert.ok(findIllustrations("amd").includes("cpu-square"));
  assert.ok(findIllustrations("nvidia").includes("gpu"));
  assert.ok(findIllustrations("starlink").includes("satellite-dish"));
  assert.ok(findIllustrations("macbook").includes("laptop-slim"));
});

test("illustrations scale into their box with theme colours and no brand marks", () => {
  for (const name of illustrationNames) {
    const markup = illustration(name, 10, 20, 300, 150);
    assert.match(markup, new RegExp(`data-art="${name}"`));
    assert.doesNotMatch(markup, /#[0-9a-f]{3,6}\b/i, `${name} paints with theme variables`);
    assert.match(markup, /vector-effect="non-scaling-stroke"/);
    assert.doesNotMatch(markup, /class="[sgaf]"/, "art classes become paint");
    assert.match(markup, /var\(--dt-accent\)/);
  }
  const monitor = illustration("monitor", 0, 0, 480, 176);
  assert.match(monitor, /translate\(120 0\) scale\(1\)/, "kept proportions, centred in a wider box");
  assert.doesNotMatch(illustration("gpu", 0, 0, 300, 130), /<text/, "no text unless asked");
  assert.match(illustration("gpu", 0, 0, 300, 130, { text: "RTX 4090" }), /<text[^>]*>RTX 4090<\/text>/);
  assert.doesNotMatch(illustration("sun", 0, 0, 200, 200, { text: "Sol" }), /<text/, "drawings without room for text skip it");
  assert.match(illustration("nothing", 0, 0, 100, 100), /stroke-dasharray/);
});

test("draw traces each line, then lights the accents", () => {
  const drawn = illustration("monitor", 0, 0, 240, 176, { draw: true, delay: 0.5 });
  assert.match(drawn, /pathLength="100" class="dt-anim-draw" style="animation-duration:[\d.]+s;animation-delay:0.5s"/);
  assert.match(drawn, /fill="var\(--dt-accent\)" stroke="none" vector-effect="non-scaling-stroke" class="dt-anim-appear"/);
  assert.match(svg(drawn, { title: "Draw" }), /@keyframes dt-draw/);
  assert.doesNotMatch(illustration("monitor", 0, 0, 240, 176), /dt-anim/);
});

test("illustration nodes validate, render and come from the editor library", () => {
  const spec = {
    title: "Hardware",
    nodes: [
      { id: "gpu", type: "illustration", art: "gpu", label: "Graphics card", subtitle: "RTX 4090", caption: true, draw: true, x: 40, y: 40, width: 300, height: 152 },
      { id: "sun", type: "illustration", art: "sun", label: "Sun", accent: true, x: 400, y: 40, width: 160, height: 160 },
    ],
    edges: [{ from: "sun", to: "gpu" }],
  };
  assert.deepEqual(validateSpec(spec).errors, []);
  const out = renderDiagram(spec);
  assert.match(out, /data-art="gpu"/);
  assert.match(out, />RTX 4090</);
  assert.match(out, />Graphics card</, "caption under the drawing");
  assert.match(out, /dt-anim-draw/);

  const errors = validateSpec({ title: "t", nodes: [{ id: "a", type: "illustration" }, { id: "b", type: "illustration", art: "toaster", draw: "yes" }] }).errors.join(" ");
  assert.match(errors, /nodes\[0\]\.art: is required/);
  assert.match(errors, /nodes\[1\]\.art/);
  assert.match(errors, /nodes\[1\]\.draw/);

  const schema = JSON.parse(read("schema/diagram.schema.json"));
  assert.ok(schema.$defs.node.properties.type.enum.includes("illustration"));
  assert.deepEqual(schema.$defs.node.properties.art.enum, illustrationNames);

  assert.deepEqual(M.illustrationPatch("gpu"), { art: "gpu", width: 200, height: 88 });
  assert.deepEqual(M.illustrationPatch("pc-tower"), { art: "pc-tower", width: 120, height: 200 });
  assert.equal(M.illustrationPatch("toaster").art, "monitor");
  const added = M.addNode({ title: "t", nodes: [] }, "illustration", { x: 200, y: 200 }, { patch: M.illustrationPatch("satellite") });
  assert.deepEqual(validateSpec(added.spec).errors, []);
  const retyped = M.retype({ title: "t", nodes: [{ id: "a", label: "A", x: 0, y: 0, width: 100, height: 60 }] }, "a", "illustration");
  assert.equal(retyped.nodes[0].art, "monitor", "a node turned into an illustration gets a drawing");

  for (const key of ["f.art", "f.artText", "f.captionArt", "f.draw", ...illustrationCategories.map((category) => `group.art-${category.id}`)]) {
    assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
  }
  const editor = read("editor/editor.js");
  assert.match(editor, /illustrationsIn\(category\.id\)\.map\(drawing\)/, "each category is a library group");
});

test("live illustrations move their parts, and text replaces the decoration", async () => {
  const { artMotions, artMotionStyles, illustrationsWithMotion, illustrationsWithText } = await import("../src/svg/illustrations.js");
  assert.deepEqual(artMotions, ["spin", "slow", "turn", "blink", "pulse", "float", "sweep", "charge", "wink", "wiggle", "scan"]);
  assert.equal(illustrationsWithMotion.length, illustrationNames.length, "every drawing has a moving part");
  for (const name of ["monitor", "laptop", "laptop-slim", "smartphone", "pc-tower", "cpu", "gpu", "ssd", "battery", "router", "satellite-dish", "ram"]) {
    assert.ok(illustrationsWithText.includes(name), `${name} takes text`);
  }

  const still = illustration("gpu", 0, 0, 300, 130);
  assert.doesNotMatch(still, /dt-anim/, "no motion unless asked");
  assert.doesNotMatch(still, /class="m-|<!--/, "markers never reach the output");
  const live = illustration("gpu", 0, 0, 300, 130, { live: true });
  assert.match(live, /<g class="dt-anim-art-spin">/);
  assert.match(live, /fill="none" stroke="none"/, "an invisible pivot sets the turning centre");
  assert.match(illustration("router", 0, 0, 240, 150, { live: true }), /class="dt-anim-art-pulse" style="animation-delay:0.4s"/, "signals pulse one after another");
  assert.match(illustration("gpu", 0, 0, 300, 130, { live: true, draw: true, delay: 1 }), /class="dt-anim-art-spin" style="animation-delay:2.8s"/, "loops start after the lines are traced");
  for (const name of illustrationNames) assert.match(illustration(name, 0, 0, 200, 150, { live: true }), /dt-anim-art-/, name);

  const document = svg(live, { title: "Live" });
  assert.match(document, /@keyframes dt-art-spin/);
  assert.match(document, /prefers-reduced-motion: reduce\) \{ \[class\*="dt-anim-art-"\] \{ animation: none !important; \}/);
  assert.doesNotMatch(svg(still, { title: "Still" }), /dt-art-spin/);
  assert.match(artMotionStyles, /transform-box: fill-box; transform-origin: center/);

  const monitor = illustration("monitor", 0, 0, 240, 176, { text: "CPU 98%" });
  assert.match(monitor, />CPU 98%</);
  assert.doesNotMatch(monitor, /var\(--dt-accent\)/, "the grid and pixels give way to the text");
  assert.match(illustration("battery", 0, 0, 230, 120, { text: "85%" }), />85%</);
  assert.equal((illustration("battery", 0, 0, 230, 120).match(/var\(--dt-accent\)/g) || []).length, 3, "three charged cells without text");

  const spec = { title: "t", nodes: [{ id: "f", type: "illustration", art: "fan", label: "Fan", live: true, x: 0, y: 0, width: 160, height: 160 }] };
  assert.deepEqual(validateSpec(spec).errors, []);
  assert.match(renderDiagram(spec), /dt-anim-art-spin/);
  assert.match(validateSpec({ title: "t", nodes: [{ ...spec.nodes[0], live: 1 }] }).errors.join(" "), /live: must be a boolean/);
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  assert.equal(schema.$defs.node.properties.live.type, "boolean");
  const calm = M.staticSpec({ title: "t", nodes: [{ ...spec.nodes[0], draw: true }] }).nodes[0];
  assert.equal(calm.live, undefined, "the editing canvas stays still");
  assert.equal(calm.draw, undefined);
  assert.ok(dictionaryKeys.en.includes("f.live") && dictionaryKeys.es.includes("f.live"));
});

test("the gallery has an illustration explorer built like the icon explorer", async () => {
  const page = read("gallery/illustrations.html");
  const script = read("gallery/illustrations.js");
  for (const id of ["art-search", "art-text", "art-chips", "art-live", "art-draw", "art-replay", "art-grid", "art-preview", "copy-art", "download-art", "copy-node", "art-code"]) {
    assert.match(page, new RegExp(`id="${id}"`), id);
  }
  assert.match(page, /<link rel="stylesheet" href="style.css">/, "same stylesheet as the other gallery pages");
  assert.match(page, /<script type="module" src="illustrations.js"><\/script>/);
  assert.match(page, new RegExp(`${illustrationNames.length} illustrations`));
  const library = await import("../src/svg/index.js");
  const imported = script.match(/import \{([^}]+)\} from "\.\.\/src\/svg\/index\.js"/)[1].split(",").map((name) => name.trim()).filter(Boolean);
  for (const name of imported) assert.ok(name in library, `${name} is exported`);
  assert.match(script, /illustrationPatch/, "the copied node has the editor's size");
  assert.match(script, /live: state\.live, draw: state\.draw, text: state\.text/);
  assert.match(read("gallery/index.html"), /<a href="illustrations.html">Browse ↗<\/a>/, "the gallery card leads to it");
});

test("security, people, office apps and network gear join the catalogue", async () => {
  const { artMotionStyles } = await import("../src/svg/illustrations.js");
  for (const [category, names] of Object.entries({
    network: ["router-enterprise", "access-point", "poe-injector", "switch-5", "switch-8", "switch-poe-8", "switch-16", "switch-24", "rj45", "patch-cable", "wall-jack"],
    security: ["virus", "antivirus", "bug", "error", "warning", "no-connection", "cable-unplugged", "firewall", "phishing"],
    people: ["person", "team", "support-agent", "person-laptop"],
  })) {
    for (const name of names) assert.equal(illustrationRegistry[name]?.category, category, name);
  }
  const apps = illustrationsIn("apps");
  assert.equal(apps.length, 24);
  for (const name of apps) {
    const entry = illustrationRegistry[name];
    assert.ok(entry.slot && entry.keywords.includes("microsoft 365"), `${name} takes the app's name and is found as a Microsoft 365 app`);
    assert.match(illustration(name, 0, 0, 220, 170, { text: "Excel" }), />Excel</, `${name} writes the name in its title bar`);
  }
  // The office suite: seven app tiles float around a hub that takes the suite's name.
  const suite = illustration("office-suite", 0, 0, 320, 240, { text: "365", live: true });
  assert.equal((suite.match(/class="dt-anim-art-float"/g) || []).length, 7);
  assert.ok((suite.match(/class="dt-anim-art-pulse"/g) || []).length >= 7, "pulses run along the links");
  assert.match(suite, />365</);
  assert.ok(findIllustrations("office 365").includes("office-suite"));

  for (const [query, name] of [["excel", "sheet-app"], ["word", "doc-app"], ["teams", "meeting-app"], ["outlook", "mail-app"], ["onedrive", "cloud-drive"], ["sharepoint", "intranet-app"], ["cisco", "router-enterprise"], ["ubiquiti", "access-point"], ["rj45", "rj45"], ["bocas", "switch-24"], ["mesa de ayuda", "support-agent"], ["no conecta", "no-connection"]]) {
    assert.ok(findIllustrations(query).includes(name), `${query} finds ${name}`);
  }

  // A switch draws one RJ45 socket per port, plus SFP uplinks on the 24-port one.
  const sockets = (name) => (illustrationRegistry[name].body.match(/v[\d.]+h-[\d.]+v[\d.]+h-[\d.]+v-[\d.]+h-[\d.]+Z/g) || []).length;
  assert.deepEqual(["switch-5", "switch-8", "switch-16", "switch-24"].map(sockets), [5, 8, 16, 24]);
  assert.ok(illustrationRegistry["switch-24"].w > illustrationRegistry["switch-8"].w);

  // People blink; the bug wiggles; the antivirus scans; the virus turns slowly.
  assert.match(illustration("team", 0, 0, 300, 134, { live: true }), /class="dt-anim-art-wink" style="animation-delay:1.3s"/);
  assert.match(illustration("bug", 0, 0, 180, 200, { live: true }), /dt-anim-art-wiggle/);
  assert.match(illustration("antivirus", 0, 0, 180, 200, { live: true }), /dt-anim-art-scan/);
  assert.match(illustration("virus", 0, 0, 180, 180, { live: true }), /dt-anim-art-turn/);
  for (const kind of ["turn", "wink", "wiggle", "scan"]) assert.match(artMotionStyles, new RegExp(`\.dt-anim-art-${kind} \{ animation:`), kind);
  assert.match(artMotionStyles, /\.dt-anim-art-wink, \.dt-anim-art-wiggle \{ transform-box: fill-box/);

  for (const category of ["security", "people", "apps", "tiles", "data", "media", "tools"]) {
    assert.ok(dictionaryKeys.en.includes(`group.art-${category}`) && dictionaryKeys.es.includes(`group.art-${category}`), category);
  }
  const spanish = read("editor/i18n.js");
  for (const name of illustrationNames) assert.match(spanish, new RegExp(`"art-${name}": "`), `${name} has a Spanish name`);
});

test("chosen switch ports light up and blink to show where to connect", async () => {
  const { illustrationPorts, illustrationsWithPorts } = await import("../src/svg/illustrations.js");
  assert.deepEqual(illustrationsWithPorts, ["router-wedge", "router-enterprise", "poe-injector", "switch-5", "switch-8", "switch-poe-8", "switch-16", "switch-24", "wall-jack"]);
  assert.deepEqual(illustrationPorts("switch-24"), { count: 24, rows: 2, columns: 12 });
  assert.equal(illustrationPorts("monitor"), null);

  const plain = illustration("switch-24", 0, 0, 354, 76, { live: true });
  assert.equal(illustration("switch-24", 0, 0, 354, 76, { live: true, ports: [] }), plain, "no choice keeps the drawing");
  assert.doesNotMatch(plain, /<!--/, "port markers never reach the output");
  const lit = illustration("switch-24", 0, 0, 354, 76, { live: true, ports: [1, 14] });
  assert.equal((lit.match(/dt-anim-art-blink/g) || []).length, 2, "only the chosen ports blink");
  assert.equal((lit.match(/fill="var\(--dt-accent\)"/g) || []).length, 2, "their link lights are lit, the others dim");
  assert.equal((lit.match(/stroke="var\(--dt-accent\)"/g) || []).length, 3, "two lime sockets and the power light");
  assert.doesNotMatch(illustration("switch-8", 0, 0, 246, 56, { ports: [3] }), /dt-anim/, "lime but still without live");

  // Two-row switches count odd ports on top: port 2 sits under port 1.
  const top = (number) => Number(illustration("switch-24", 0, 0, 354, 76, { ports: [number] }).match(/<g><path d="M[\d.]+ ([\d.]+)h[^"]*Z" stroke="var\(--dt-accent\)"/)[1]);
  assert.ok(top(2) > top(1) && top(3) === top(1));

  const spec = { title: "t", nodes: [{ id: "s", type: "illustration", art: "switch-24", label: "Switch", ports: [1, 14], live: true, x: 0, y: 0, width: 200, height: 48 }] };
  assert.deepEqual(validateSpec(spec).errors, []);
  assert.equal((renderDiagram(spec).match(/class="dt-anim-art-blink"/g) || []).length, 2);
  assert.match(validateSpec({ title: "t", nodes: [{ ...spec.nodes[0], ports: [0, "3"] }] }).errors.join(" "), /ports: must be a list of port numbers/);
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  assert.equal(schema.$defs.node.properties.ports.items.type, "integer");

  for (const key of ["ports.title", "ports.one", "ports.all", "ports.none", "ports.hint"]) {
    assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
  }
  const editor = read("editor/editor.js");
  assert.match(editor, /function portsBlock\(node\)/);
  assert.match(editor, /if \(illustrationPorts\(node\.art\)\) fields\.push\(\["custom", "ports"\]\)/);
});

test("app icons: one original tile per kind of app, found by the app's name, each with a moving part", () => {
  const tiles = illustrationsIn("tiles");
  assert.equal(tiles.length, 20);
  for (const name of tiles) {
    const entry = illustrationRegistry[name];
    assert.equal(entry.w, 120, name);
    assert.equal(entry.slot, null, `${name} takes its name as the label, not on the drawing`);
    assert.doesNotMatch(entry.body, /<text/, `${name} draws no letters`);
    assert.match(illustration(name, 0, 0, 120, 120, { live: true }), /class="dt-anim-art-/, `${name} moves`);
  }
  for (const [query, name] of [["word", "tile-docs"], ["excel", "tile-sheets"], ["powerpoint", "tile-slides"], ["outlook", "tile-mail"], ["teams", "tile-chat"], ["onedrive", "tile-cloud"], ["sharepoint", "tile-sites"], ["onenote", "tile-notes"], ["planner", "tile-planner"], ["forms", "tile-forms"], ["power bi", "tile-reports"], ["power automate", "tile-flows"], ["defender", "tile-security"], ["copilot", "tile-assistant"], ["bookings", "tile-calendar"], ["to do", "tile-tasks"], ["whiteboard", "tile-whiteboard"], ["stream", "tile-video"], ["intune", "tile-devices"], ["edge", "tile-browser"]]) {
    assert.ok(findIllustrations(query).includes(name), `${query} finds ${name}`);
  }
});

test("servers, data and code, media, and tools and vehicles: each drawing moves and is found by name", () => {
  const groups = {
    data: ["server-tower", "server-blade", "server-cloud", "database", "database-cluster", "database-backup", "data-table", "code-file", "code-editor", "terminal", "code-branch", "api"],
    media: ["picture", "photo-stack", "video-player", "film-strip", "camera", "video-camera", "music", "mp3-file", "mp4-file", "headphones", "cd-disc", "usb-drive"],
    tools: ["screwdriver", "electric-screwdriver", "toolbox", "checklist", "tools", "safety-helmet", "electric-car", "electric-pickup"],
  };
  for (const [category, names] of Object.entries(groups)) {
    assert.deepEqual(illustrationsIn(category), names, category);
    for (const name of names) {
      const drawn = illustration(name, 0, 0, 240, 200, { live: true, draw: true });
      assert.match(drawn, /class="dt-anim-art-/, `${name} moves`);
      assert.doesNotMatch(drawn, /NaN|undefined/, name);
    }
  }
  for (const name of ["phone-island", "phone-punch"]) assert.equal(illustrationRegistry[name].category, "computers", name);
  assert.equal(illustrationRegistry.photographer.category, "people");
  // No logos: the language or format is text on the drawing; brand names are only keywords.
  for (const name of ["code-file", "mp3-file", "mp4-file", "database"]) {
    assert.match(illustration(name, 0, 0, 140, 180, { text: "PY" }), />PY<\/text>/, `${name} takes text`);
  }
  for (const [query, name] of [["python", "code-file"], ["sql", "database"], ["git", "code-branch"], ["mp3", "mp3-file"], ["mp4", "mp4-file"], ["pendrive", "usb-drive"], ["audifonos", "headphones"], ["atornillador", "screwdriver"], ["casco", "safety-helmet"], ["tesla", "electric-car"], ["cybertruck", "electric-pickup"], ["iphone", "phone-island"], ["android", "phone-punch"], ["sacando foto", "photographer"], ["camara", "camera"], ["respaldo", "database-backup"]]) {
    assert.ok(findIllustrations(query).includes(name), `${query} finds ${name}`);
  }
});

test("satellite internet kit: dish, router, cable, phone screens and setup, found as Starlink", () => {
  const kitNames = ["satellite-panel", "dish-kickstand", "router-wedge", "router-ring", "dish-cable", "phone-alignment", "phone-wifi", "dish-setup"];
  for (const name of kitNames) {
    assert.equal(illustrationRegistry[name]?.category, "network", name);
    assert.ok(findIllustrations("starlink").includes(name), `starlink finds ${name}`);
    assert.match(illustration(name, 0, 0, 300, 200, { live: true }), /class="dt-anim-art-/, `${name} moves`);
  }
  assert.match(illustration("dish-cable", 0, 0, 160, 260, { text: "15 m" }), />15 m</);
  assert.match(illustration("phone-wifi", 0, 0, 160, 260, { text: "OFICINA" }), />OFICINA</);
  assert.deepEqual(illustrationPorts("router-wedge"), { count: 4, rows: 1, columns: 4 });
  assert.equal((illustration("router-wedge", 0, 0, 300, 180, { live: true, ports: [1] }).match(/class="dt-anim-art-blink"/g) || []).length, 1, "the dish port blinks");
});

test("tablets, moon, light bulbs, charger, UPS, fire and checklist move and are found by name", () => {
  const expected = { "tablet-slim": "computers", "tablet-punch": "computers", moon: "energy", "light-bulb": "energy", "light-bulb-burnt": "energy", "phone-charger": "energy", ups: "energy", fire: "security", checklist: "tools" };
  for (const [name, category] of Object.entries(expected)) {
    assert.equal(illustrationRegistry[name]?.category, category, name);
    const drawn = illustration(name, 0, 0, 240, 200, { live: true, draw: true });
    assert.match(drawn, /class="dt-anim-art-/, `${name} moves`);
    assert.match(drawn, /dt-anim-draw/, `${name} traces its lines`);
    assert.doesNotMatch(drawn, /NaN|undefined/, name);
  }
  for (const [query, name] of [["ipad", "tablet-slim"], ["tableta", "tablet-punch"], ["android", "tablet-punch"], ["media luna", "moon"], ["ampolleta", "light-bulb"], ["ampolleta quemada", "light-bulb-burnt"], ["fuego", "fire"], ["incendio", "fire"], ["cargador", "phone-charger"], ["ups", "ups"], ["respaldo", "ups"], ["checklist", "checklist"], ["tareas", "checklist"]]) {
    assert.ok(findIllustrations(query).includes(name), `${query} finds ${name}`);
  }
  // Text on the screens and the UPS display.
  assert.match(illustration("tablet-slim", 0, 0, 280, 200, { text: "INTRANET" }), />INTRANET</);
  assert.match(illustration("ups", 0, 0, 200, 240, { text: "85%" }), />85%</);
});

test("the skill's generator reference names every illustration", () => {
  const reference = read(".agents/skills/greensystems/references/generator.md");
  const missing = illustrationNames.filter((name) => !reference.includes(`\`${name}\``));
  assert.deepEqual(missing, [], "add new arts to the Illustration nodes list");
});
