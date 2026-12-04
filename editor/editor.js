// Dark Technical — reference editor.
//
// A thin interface over three pure modules: the renderer draws the canvas from
// the specification, `src/editor/model.js` changes the specification, and
// `validateSpec` reports on it. The editor itself only keeps view state:
// selection, camera, the gesture in progress, and the interface language.
import { renderDiagram, buildSequence } from "../src/generator/render.js";
import { renderInteractive, slugify } from "../src/generator/interactive.js";
import {
  validateSpec, nodeTypes, edgePorts, chartKinds, iconVariants, textFontNames, textColorIds, textWeights,
  textAligns, textValigns, textMotionUnits, textEffectIds,
} from "../src/generator/validate.js";
import { layoutTree } from "../src/generator/layout.js";
import { exportFormats, fitToFormat, formatSlug, getFormat } from "../src/generator/formats.js";
import { createZip } from "../src/generator/zip.js";
import { iconInline, iconNames, iconCategories, findIcons } from "../src/svg/icons.js";
import { arrowheadShapes, connectorMotions, connector, palette, svg as svgDocument, theme } from "../src/svg/components.js";
import { shapeCatalog, shapeDirections } from "../src/svg/shapes.js";
import { geometryIds } from "../src/svg/geometry.js";
import { illustrationCategories, illustrationNames, illustrationPorts, illustrationRegistry, illustrationsIn, illustrationsWithMotion } from "../src/svg/illustrations.js";
import { resolveMarks, textColors, textMotionDuration, textSentences, textWords } from "../src/svg/text.js";
import { fontFaceRule, getFont } from "../src/svg/fonts.js";
import { cleanTheme, extractPalette, harmonize, presetOf, themePresets } from "../src/svg/theme.js";
import * as M from "../src/editor/model.js";
import { getLang, labelOf, languages, nameOf, setLang, t, translatePage } from "./i18n.js";

const STORAGE = "dark-technical-editor:spec";
const FORMAT_STORE = "dark-technical-editor:format";
const SVG_NS = "http://www.w3.org/2000/svg";
const EXAMPLES = [
  "org-chart-interactive.json",
  "content-kit.json",
  "sheets-deck.json",
  "org-chart-advanced.json",
  "flowchart-shapes.json",
  "architecture-advanced.json",
  "er-diagram.json",
  "terminal-windows.json",
];
const preset = (key) => `preset:${key}`;
const drawing = (name) => `art:${name}`;
const PALETTE = [
  ["text", ["text-heading", "text-subheading", "text-paragraph", "text-eyebrow", "text-animated", "text-typewriter"].map(preset)],
  ["geometry", geometryIds],
  ["basic", ["rect", "decision", "event", "database", "hexagon"]],
  ["cards", ["person", "service", "metric", "entity", "icon", "image"]],
  ...illustrationCategories.map((category) => [`art-${category.id}`, illustrationsIn(category.id).map(drawing)]),
  ["charts", ["chart-bar", "chart-line", "chart-area", "chart-donut", "chart-progress"].map(preset)],
  ["tables", ["table", "data-table", "matrix", "raci", "roster"]],
  ["connectors", null],
  ["flow", shapeCatalog.filter((shape) => shape.family === "flow").map((shape) => shape.id)],
  ["system", shapeCatalog.filter((shape) => shape.family === "system").map((shape) => shape.id)],
  ["notes", shapeCatalog.filter((shape) => ["annotation", "people"].includes(shape.family)).map((shape) => shape.id)],
  ["windows", ["window", "terminal"]],
];
/** Connection styles offered in the library. */
const CONNECTORS = [
  ["edge-flow", {}],
  ["edge-line", { arrow: false }],
  ["edge-dashed", { dashed: true }],
  ["edge-both", { arrow: "both" }],
  ["edge-async", { dashed: true, arrow: "open" }],
  ["edge-inherit", { arrow: "triangle-open" }],
  ["edge-compose", { arrow: "diamond" }],
  ["edge-aggregate", { arrow: "diamond-open" }],
  ["edge-er", { arrow: { start: "one-only", end: "one-many" } }],
  ["edge-blocked", { arrow: "cross", dashed: true }],
  ["edge-active", { accent: true, animate: "flow" }],
  ["edge-travel", { animate: "travel" }],
  ["edge-draw", { animate: "draw" }],
  ["edge-pulse", { accent: true, animate: "pulse" }],
];
const STYLE_KEYS = ["arrow", "dashed", "accent", "animate"];

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}
function svgEl(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}
const icon = (name, size = 16) => iconInline(name, { size, tone: "mono" });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const clone = (value) => JSON.parse(JSON.stringify(value));

const host = $(".ed-canvas");
const stage = $(".ed-stage");
const inspector = $(".ed-inspector");
const menu = $(".ed-menu");

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE));
    if (saved && (Array.isArray(saved.nodes) || Array.isArray(saved.pages))) return saved;
  } catch (error) {
    // A broken or blocked store only means starting from the example.
  }
  return null;
}
function loadFormat() {
  try {
    const saved = window.localStorage.getItem(FORMAT_STORE);
    return getFormat(saved) ? saved : null;
  } catch (error) {
    return null;
  }
}

const history = M.createHistory(load() || M.emptySpec());
const ui = {
  selection: new Set(),
  edge: null,
  view: null,
  snap: true,
  slide: null,
  page: 0,
  draft: null,
  gesture: null,
  wire: null,
  added: 0,
  playing: false,
  format: loadFormat(),
  connector: CONNECTORS[0],
  words: { node: null, unit: "word", picked: new Set() },
};
// The history keeps whole documents; the canvas edits one sheet of it.
const docNow = () => history.current();
const pageNow = () => M.pageAt(history.current(), ui.page);
const current = () => ui.draft || pageNow();
const sheetLabel = (index) => M.pageName(docNow(), index) || t("sheets.default", { n: index + 1 });
const grid = () => (ui.snap ? M.GRID : 1);
const boxOf = (node) => ({
  x: number(node.x, 0),
  y: number(node.y, 0),
  w: Math.max(24, number(node.width, 180)),
  h: Math.max(24, number(node.height, 64)),
});
const nodeById = (id) => (current().nodes || []).find((node) => node.id === id);

function toast(message) {
  const note = $(".ed-toast");
  note.textContent = message;
  note.hidden = false;
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => { note.hidden = true; }, 2200);
}

/** Commit an edited sheet: write it back into the document. */
function commit(next) {
  commitDoc(M.setPage(docNow(), ui.page, next));
}
/** Commit a whole document (sheet operations, undo, opening a file). */
function commitDoc(doc) {
  ui.draft = null;
  history.push(doc);
  ui.page = clamp(ui.page, 0, M.pageCount(docNow()) - 1);
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(docNow()));
  } catch (error) {
    // Saving is a convenience; the editor works without it.
  }
  const ids = new Set((pageNow().nodes || []).map((node) => node.id));
  for (const id of [...ui.selection]) if (!ids.has(id)) ui.selection.delete(id);
  if (ui.edge !== null && !(pageNow().edges || [])[ui.edge]) ui.edge = null;
  renderAll();
}
function replace(spec) {
  history.reset(spec);
  ui.page = 0;
  ui.selection.clear();
  ui.edge = null;
  ui.slide = null;
  commitDoc(spec);
  fit();
}
/** Show sheet `index`: clear the selection and frame the sheet. */
function openPage(index) {
  ui.page = clamp(index, 0, M.pageCount(docNow()) - 1);
  ui.selection.clear();
  ui.edge = null;
  ui.slide = null;
  ui.draft = null;
  ui.view = null;
  renderAll();
  fit();
}

// ── Camera ────────────────────────────────────────────────────────────────
function stageSize() {
  const box = host.getBoundingClientRect();
  return { left: box.left, top: box.top, w: Math.max(1, box.width), h: Math.max(1, box.height) };
}
const scale = () => stageSize().w / ui.view.w;
function frame(box, pad) {
  const size = stageSize();
  const k = Math.min(size.w / (box.w + pad * 2), size.h / (box.h + pad * 2));
  return { x: box.x + box.w / 2 - size.w / 2 / k, y: box.y + box.h / 2 - size.h / 2 / k, w: size.w / k, h: size.h / k };
}
const pageView = () => frame({ x: 0, y: 0, w: number(current().width, 1100), h: number(current().height, 680) }, 40);
function applyView(view) {
  ui.view = view;
  const svg = stage.firstElementChild;
  if (svg) svg.setAttribute("viewBox", `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
  ui.k = scale();
  $("[data-zoom]").textContent = `${Math.round(scale() * 100)}%`;
  drawOverlay();
}
function fit() {
  applyView(pageView());
}
function zoomAt(factor, clientX, clientY) {
  const size = stageSize();
  const k = scale();
  const next = clamp(k * factor, 0.1, 8);
  const px = (clientX ?? size.left + size.w / 2) - size.left;
  const py = (clientY ?? size.top + size.h / 2) - size.top;
  const ux = ui.view.x + px / k;
  const uy = ui.view.y + py / k;
  applyView({ x: ux - px / next, y: uy - py / next, w: size.w / next, h: size.h / next });
}
function toDiagram(clientX, clientY) {
  const size = stageSize();
  const k = scale();
  return { x: ui.view.x + (clientX - size.left) / k, y: ui.view.y + (clientY - size.top) / k };
}

// ── Canvas ────────────────────────────────────────────────────────────────
function renderCanvas() {
  const spec = current();
  stage.innerHTML = renderDiagram(ui.playing ? spec : M.staticSpec(spec), { interactive: true });
  const svg = stage.firstElementChild;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  const page = svgEl("rect", { class: "ed-page", x: 0, y: 0, width: number(spec.width, 1100), height: number(spec.height, 680) });
  const background = $(":scope > rect", svg);
  if (background) background.after(page);
  for (const edge of $$("[data-edge]", svg)) {
    const line = $("polyline", edge);
    if (line) edge.append(svgEl("polyline", { class: "ed-hit", points: line.getAttribute("points") }));
  }
  // Text and free-standing lines are hard to grab by their glyphs alone.
  for (const nodeEl of $$("[data-node]", svg)) {
    const node = nodeById(nodeEl.getAttribute("data-node"));
    if (node && ["text", "line-arrow", "icon"].includes(node.type)) {
      const box = boxOf(node);
      nodeEl.prepend(svgEl("rect", { class: "ed-grab", x: box.x, y: box.y, width: box.w, height: box.h }));
    }
  }
  svg.append(svgEl("g", { class: "ed-overlay" }));
  if (!ui.view) ui.view = pageView();
  applyView(ui.view);
}

function drawOverlay() {
  const svg = stage.firstElementChild;
  const overlay = svg && $(".ed-overlay", svg);
  if (!overlay) return;
  const spec = current();
  const unit = 1 / scale();
  overlay.replaceChildren();
  const slide = ui.slide !== null ? (spec.slides || [])[ui.slide] : null;
  if (slide) {
    for (const id of slide.focus || []) {
      const node = nodeById(id);
      if (!node || ui.selection.has(id)) continue;
      const box = boxOf(node);
      overlay.append(svgEl("rect", { class: "ed-select ed-select--focus", x: box.x - 6, y: box.y - 6, width: box.w + 12, height: box.h + 12, rx: 10 }));
    }
  }
  if (ui.edge !== null) {
    const line = $(`[data-edge="${ui.edge}"] polyline`, svg);
    if (line) overlay.append(svgEl("polyline", { class: "ed-edge-select", points: line.getAttribute("points") }));
  }
  for (const id of ui.selection) {
    const node = nodeById(id);
    if (!node) continue;
    const box = boxOf(node);
    overlay.append(svgEl("rect", { class: "ed-select", x: box.x - 4, y: box.y - 4, width: box.w + 8, height: box.h + 8, rx: 10 }));
  }
  if (ui.selection.size === 1 && !ui.wire) {
    const box = boxOf(nodeById([...ui.selection][0]) || {});
    const size = 9 * unit;
    overlay.append(
      svgEl("rect", { class: "ed-handle ed-handle--resize", "data-handle": "resize", x: box.x + box.w + 4 - size / 2, y: box.y + box.h + 4 - size / 2, width: size, height: size, rx: 2 * unit }),
      svgEl("circle", { class: "ed-handle ed-handle--connect", "data-handle": "connect", cx: box.x + box.w + 18 * unit, cy: box.y + box.h / 2, r: 6 * unit }),
    );
  }
  if (ui.wire) overlay.append(svgEl("path", { class: "ed-wire", d: `M${ui.wire.from.x} ${ui.wire.from.y} L${ui.wire.to.x} ${ui.wire.to.y}` }));
}

// ── Playback: run the animations once on the canvas ───────────────────────
function motionLength(spec) {
  const nodes = spec.nodes || [];
  const edges = spec.edges || [];
  const sequence = buildSequence(nodes, edges, spec.motion);
  let end = 0;
  let loops = false;
  for (const node of nodes) {
    const base = number(node.delay, sequence ? sequence.nodeDelay(node.id) : 0);
    if (sequence || node.animate === "reveal") end = Math.max(end, base + 0.7);
    if (node.textMotion) end = Math.max(end, base + textMotionDuration(node.label, node.textMotion));
    if (node.typing) end = Math.max(end, base + 5);
    if (node.draw) end = Math.max(end, base + 1.8);
    if (node.live) loops = true;
  }
  for (const edge of edges) {
    if (!edge.animate && !sequence) continue;
    if (["flow", "dash", "pulse", "travel", "node"].includes(edge.animate)) loops = true;
    end = Math.max(end, number(edge.delay, 0) + number(edge.duration, 4.6));
  }
  return loops ? Math.max(end, 4) : end;
}
function play() {
  const length = motionLength(pageNow());
  if (!length) return toast(t("toast.noMotion"));
  ui.playing = true;
  renderCanvas();
  window.clearTimeout(play.timer);
  play.timer = window.setTimeout(() => {
    ui.playing = false;
    renderCanvas();
  }, (length + 0.8) * 1000);
}

// ── Inspector ─────────────────────────────────────────────────────────────
// Terminal lines keep their colour as a prefix: see M.formatTerminal.
const terminalText = (lines) => M.formatTerminal(lines);
const parseTerminal = (text) => M.parseTerminal(text);

/** The text styles of the library, to restyle the selected text. */
function textStyleBlock(node) {
  const block = el("section", "ed-tstyle");
  block.append(el("span", "ed-label", t("tstyle.title")));
  const active = M.textStyleOf(node);
  const list = el("div", "ed-shapes");
  for (const key of M.textStyleKeys) {
    const button = el("button", "ed-shape");
    button.type = "button";
    button.dataset.textStyle = key;
    button.title = nameOf(key);
    button.setAttribute("aria-pressed", String(active === key));
    button.append(art(thumbnail(`preset:${key}`)), el("span", "ed-shape__name", nameOf(key)));
    list.append(button);
  }
  block.append(list, el("p", "ed-hint ed-hint--small", t("tstyle.hint")));
  return block;
}

/** The ports of a switch, router, PoE injector or wall jack, laid out as on the device: picked ones blink. */
function portsBlock(node) {
  const layout = illustrationPorts(node.art);
  const picked = new Set(Array.isArray(node.ports) ? node.ports : []);
  const block = el("section", "ed-ports");
  block.append(el("span", "ed-label", t("ports.title")));
  const grid = el("div", "ed-ports__grid");
  grid.style.gridTemplateColumns = `repeat(${layout.columns}, minmax(0, 1fr))`;
  for (let row = 0; row < layout.rows; row += 1) {
    for (let column = 0; column < layout.columns; column += 1) {
      const number = layout.rows === 2 ? column * 2 + row + 1 : column + 1;
      const button = el("button", "ed-port", String(number));
      button.type = "button";
      button.dataset.port = String(number);
      button.title = t("ports.one", { n: number });
      button.setAttribute("aria-pressed", String(picked.has(number)));
      grid.append(button);
    }
  }
  const actions = el("div", "ed-ports__actions");
  for (const value of ["all", "none"]) {
    const button = el("button", "ed-chip", t(`ports.${value}`));
    button.type = "button";
    button.dataset.ports = value;
    actions.append(button);
  }
  block.append(grid, actions, el("p", "ed-hint ed-hint--small", t("ports.hint")));
  return block;
}

/** One row per output line with its colour: normal, accent, strong or muted. */
function terminalBlock(node) {
  const block = el("section", "ed-term");
  block.append(el("span", "ed-label", t("term.title")));
  const colour = { output: paletteHex("lineStrong"), accent: paletteHex("accent"), strong: paletteHex("text"), muted: paletteHex("line") };
  let rows = 0;
  (node.lines || []).forEach((line, index) => {
    if (line && typeof line === "object" && (line.command !== undefined || line.banner !== undefined)) return;
    const text = typeof line === "string" ? line : (line && line.text) || "";
    const tone = line && typeof line === "object" && M.terminalLineTones.includes(line.tone) ? line.tone : "output";
    const row = el("div", "ed-term__row");
    const sample = el("span", "ed-term__text", text || " ");
    sample.style.color = colour[tone];
    sample.title = text;
    const tones = el("div", "ed-term__tones");
    tones.setAttribute("role", "group");
    tones.setAttribute("aria-label", text);
    for (const value of M.terminalLineTones) {
      const button = el("button", "ed-term__tone");
      button.type = "button";
      button.dataset.termLine = String(index);
      button.dataset.termTone = value;
      button.title = t(`term.${value}`);
      button.setAttribute("aria-label", `${t(`term.${value}`)}: ${text}`);
      button.setAttribute("aria-pressed", String(tone === value));
      const dot = el("span", "ed-term__dot");
      dot.style.background = colour[value];
      button.append(dot);
      tones.append(button);
    }
    row.append(sample, tones);
    block.append(row);
    rows += 1;
  });
  if (!rows) block.append(el("p", "ed-hint ed-hint--small", t("term.none")));
  block.append(el("p", "ed-hint ed-hint--small", t("term.hint")));
  return block;
}

/** Read any accepted `arrow` value as a head shape and where it sits. */
function arrowParts(arrow) {
  if (arrow === false || arrow === "none") return { shape: "triangle", at: "none" };
  if (arrow === undefined || arrow === null || arrow === true) return { shape: "triangle", at: "end" };
  if (typeof arrow === "string") {
    if (["both", "start", "end"].includes(arrow)) return { shape: "triangle", at: arrow };
    return { shape: arrowheadShapes.includes(arrow) ? arrow : "triangle", at: "end" };
  }
  if ("start" in arrow || "end" in arrow) {
    if (arrow.start && arrow.end) return { shape: arrow.end, at: "both" };
    if (arrow.start) return { shape: arrow.start, at: "start" };
    if (arrow.end) return { shape: arrow.end, at: "end" };
    return { shape: "triangle", at: "none" };
  }
  return { shape: arrow.shape || "triangle", at: arrow.at || "end" };
}
function arrowValue(shape, at) {
  if (at === "none") return false;
  if (at === "end") return shape === "triangle" ? undefined : shape;
  if (shape === "triangle") return at;
  return { shape, at };
}

const options = (values, label) => values.map((value) => [String(value), label(value)]);
const weightName = { 400: "opt.regular", 500: "opt.medium", 600: "opt.semibold", 700: "opt.bold" };
const unitName = { word: "opt.byWord", sentence: "opt.bySentence", line: "opt.byLine", letter: "opt.byLetter" };
const alignName = { start: "opt.textStart", middle: "opt.textMiddle", end: "opt.textEnd" };
const paletteName = (id) => (palette.find((item) => item.id === id) || {}).name || id;
/** A palette colour as this document paints it: its own palette first. */
function paletteHex(id) {
  const own = cleanTheme(docNow().theme);
  return (own && own[id]) || (palette.find((item) => item.id === id) || {}).hex || id;
}

function nodeFields(node) {
  const type = node.type || "rect";
  const typeOptions = nodeTypes.map((item) => [item, nameOf(item)]).sort((a, b) => a[1].localeCompare(b[1], getLang()));
  const fields = [];
  if (type === "text") {
    fields.push([t("f.text"), "label", node.label || "", { type: "textarea" }]);
  } else {
    fields.push([t("f.label"), "label", node.label || ""]);
    if (type === "illustration") {
      if ((illustrationRegistry[node.art] || {}).slot) fields.push([t("f.artText"), "subtitle", node.subtitle || ""]);
    } else if (!["line-arrow", "icon"].includes(type)) fields.push([t("f.subtitle"), "subtitle", node.subtitle || ""]);
  }
  if (type === "service") fields.push([t("f.technology"), "technology", node.technology || ""]);
  fields.push([t("f.type"), "type", type, { type: "select", options: typeOptions }]);
  if (!["text", "line-arrow", "chart", "data-table", "matrix", "raci", "roster", "illustration"].includes(type)) {
    fields.push([t("f.icon"), "icon", node.icon || "", { list: "ed-icons" }]);
  }
  if (type !== "text") fields.push([t("f.accent"), "accent", Boolean(node.accent), { type: "checkbox" }]);

  if (type === "text") {
    const motion = typeof node.textMotion === "string" ? { by: node.textMotion } : node.textMotion || {};
    fields.push(
      ["custom", "textStyle"],
      [t("f.size"), "size", number(node.size, 18), { type: "number", half: true, min: 6 }],
      [t("f.weight"), "weight", String(node.weight || 500), { type: "select", half: true, options: options(textWeights, (value) => t(weightName[value])) }],
      [t("f.font"), "font", node.font || "body", { type: "select", options: options(textFontNames, (value) => t(`font.${value}`)) }],
      [t("f.color"), "color", node.color || "text", { type: "select", half: true, options: options(textColorIds, paletteName) }],
      [t("f.align"), "align", node.align || "start", { type: "select", half: true, options: options(textAligns, (value) => t(alignName[value])) }],
      [t("f.valign"), "valign", node.valign || "top", { type: "select", half: true, options: options(textValigns, (value) => t(`opt.${value}`)) }],
      [t("f.lineHeight"), "lineHeight", number(node.lineHeight, 1.3), { type: "number", half: true, min: 0.8, step: 0.05 }],
      [t("f.tracking"), "tracking", number(node.tracking, 0), { type: "number", half: true, step: 0.01 }],
      [t("f.uppercase"), "uppercase", Boolean(node.uppercase), { type: "checkbox" }],
      ["rule"],
      ["custom", "words"],
      ["rule"],
      [t("f.motionBy"), "motion-by", motion.by || "", { type: "select", options: [["", t("opt.none")], ...options(textMotionUnits, (value) => t(unitName[value]))] }],
    );
    if (motion.by) {
      fields.push(
        [t("f.motionEffect"), "motion-effect", motion.effect || (motion.by === "letter" ? "type" : "fade"), { type: "select", options: options(textEffectIds, (value) => t(`effect.${value}`)) }],
        [t("f.motionStep"), "motion-step", number(motion.step, { word: 0.12, sentence: 0.7, line: 0.4, letter: 0.035 }[motion.by]), { type: "number", half: true, min: 0.01, step: 0.01 }],
        [t("f.delay"), "motion-delay", number(motion.delay, 0), { type: "number", half: true, min: 0, step: 0.1 }],
      );
    }
  }
  if (type === "icon") {
    fields.push(
      [t("f.variant"), "variant", node.variant || "tile", { type: "select", options: options(iconVariants, (value) => t(`opt.${value}`)) }],
      [t("f.caption"), "caption", Boolean(node.caption), { type: "checkbox" }],
    );
  }
  if (type === "illustration") {
    fields.push(
      [t("f.art"), "art", node.art || "monitor", { type: "select", options: illustrationNames.map((name) => [name, artName(name)]) }],
      [t("f.captionArt"), "caption", Boolean(node.caption), { type: "checkbox" }],
      [t("f.draw"), "draw", Boolean(node.draw), { type: "checkbox" }],
      ...(illustrationsWithMotion.includes(node.art) ? [[t("f.live"), "live", Boolean(node.live), { type: "checkbox" }]] : []),
    );
    if (illustrationPorts(node.art)) fields.push(["custom", "ports"]);
  }
  if (type === "image") {
    fields.push(
      [t("f.fit"), "fit", node.fit || "contain", { type: "select", options: [["contain", t("opt.contain")], ["cover", t("opt.cover")]] }],
      [t("f.border"), "border", Boolean(node.border), { type: "checkbox" }],
    );
  }
  if (type === "chart") {
    const kind = node.chart || "bar";
    fields.push(
      [t("f.chart"), "chart", kind, { type: "select", options: options(chartKinds, (value) => t(`chart.${value}`)) }],
      [t("f.values"), "values", M.formatValues(node.values), { type: "textarea", kind: "values" }],
      [t("f.labels"), "labels", M.formatList(node.labels), { kind: "list" }],
    );
    if (kind === "progress") fields.push([t("f.max"), "max", number(node.max, 100), { type: "number", min: 0 }]);
    if (kind === "donut") fields.push([t("f.center"), "center", node.center === undefined ? "" : String(node.center)]);
  }
  if (["data-table", "matrix", "raci"].includes(type)) {
    const hint = type === "matrix" ? "f.gridMatrix" : type === "raci" ? "f.gridRaci" : "f.grid";
    fields.push([t(hint), "grid", M.formatGrid(node.columns, node.data), { type: "textarea", kind: "grid", tall: true }]);
    if (type === "matrix") fields.push([t("f.highlight"), "highlight", Number.isInteger(node.highlight) ? node.highlight + 1 : 0, { type: "number", min: 0 }]);
    if (type === "raci") fields.push([t("f.legend"), "legend", Boolean(node.legend), { type: "checkbox" }]);
  }
  if (type === "roster") fields.push([t("f.people"), "people", M.formatPeople(node.people), { type: "textarea", kind: "people", tall: true }]);
  if (type === "window" || type === "terminal") fields.push([t("f.system"), "os", node.os || "macos", { type: "select", options: [["macos", "macOS"], ["windows", "Windows"]] }]);
  if (type === "terminal") {
    fields.push([t("f.lines"), "lines", terminalText(node.lines), { type: "textarea", kind: "terminal" }]);
    fields.push(["custom", "terminal"]);
    fields.push([t("f.typing"), "typing", Boolean(node.typing), { type: "checkbox" }]);
  }
  if (type === "table") fields.push([t("f.rows"), "rows", M.formatDetails(node.rows), { type: "textarea", kind: "details" }]);
  if (type === "block-arrow" || type === "line-arrow") {
    fields.push([t("f.direction"), "direction", node.direction || "right", { type: "select", options: options(shapeDirections, (value) => (value === "both" ? t("opt.both") : t(`opt.${value}`))) }]);
  }
  if (type === "bracket") fields.push([t("f.side"), "side", node.side || "left", { type: "select", options: [["left", t("opt.left")], ["right", t("opt.right")]] }]);
  fields.push(
    ["rule"],
    [t("f.reveal"), "animate", node.animate === "reveal", { type: "checkbox" }],
    [t("f.delay"), "delay", number(node.delay, 0), { type: "number", min: 0, step: 0.1 }],
    ["rule"],
    [t("f.info"), "info", node.info || "", { type: "textarea" }],
    [t("f.details"), "details", M.formatDetails(node.details), { type: "textarea", kind: "details" }],
    [t("f.link"), "href", node.href || "", { placeholder: "https://" }],
    ["rule"],
    ["X", "x", number(node.x, 0), { type: "number", half: true }],
    ["Y", "y", number(node.y, 0), { type: "number", half: true }],
    [t("f.width"), "width", boxOf(node).w, { type: "number", half: true, min: 24 }],
    [t("f.height"), "height", boxOf(node).h, { type: "number", half: true, min: 24 }],
    [t("f.id"), "id", node.id],
  );
  return fields;
}

function inspectorModel() {
  const spec = current();
  if (ui.edge !== null && (spec.edges || [])[ui.edge]) {
    const edge = spec.edges[ui.edge];
    const head = arrowParts(edge.arrow);
    return {
      scope: "edge",
      id: String(ui.edge),
      heading: t("insp.connection"),
      hint: `${(nodeById(edge.from) || {}).label || edge.from} → ${(nodeById(edge.to) || {}).label || edge.to}`,
      fields: [
        [t("f.label"), "label", edge.label || ""],
        [t("f.info"), "info", edge.info || "", { type: "textarea" }],
        [t("f.arrow"), "arrow", head.shape, { type: "select", half: true, options: arrowheadShapes.map((shape) => [shape, nameOf(`head-${shape}`, shape.replace(/-/g, " "))]) }],
        [t("f.arrowAt"), "arrowAt", head.at, { type: "select", half: true, options: [["end", t("opt.end")], ["start", t("opt.start")], ["both", t("opt.both")], ["none", t("opt.none")]] }],
        [t("f.motion"), "animate", edge.animate || "", { type: "select", options: [["", t("opt.none")], ...connectorMotions.map((motion) => [motion.id, nameOf(`motion-${motion.id}`, motion.label)])] }],
        [t("f.delay"), "delay", number(edge.delay, 0), { type: "number", min: 0, step: 0.1 }],
        [t("f.fromPort"), "fromPort", edge.fromPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port === "auto" ? t("opt.auto") : t(`opt.${port}`)]), half: true }],
        [t("f.toPort"), "toPort", edge.toPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port === "auto" ? t("opt.auto") : t(`opt.${port}`)]), half: true }],
        [t("f.dashed"), "dashed", Boolean(edge.dashed), { type: "checkbox" }],
        [t("f.edgeAccent"), "accent", Boolean(edge.accent), { type: "checkbox" }],
      ],
      actions: [["play", "start", t("act.play")], ["delete", "trash", t("act.deleteEdge")]],
    };
  }
  if (ui.selection.size === 1) {
    const node = nodeById([...ui.selection][0]);
    return {
      scope: "node",
      id: node.id,
      heading: nameOf(node.type || "rect"),
      hint: "",
      fields: nodeFields(node),
      actions: [
        ...(node.type === "image" ? [["image-replace", "refresh", t("act.imageReplace")], ["image-palette", "sparkles", t("act.imagePalette")]] : []),
        ["play", "start", t("act.play")], ["report", "org-chart", t("act.report")], ["duplicate", "copy", t("act.duplicate")], ["delete", "trash", t("act.delete")],
      ],
    };
  }
  if (ui.selection.size > 1) {
    return {
      scope: "many",
      id: [...ui.selection].join(","),
      heading: t("insp.nodes", { n: ui.selection.size }),
      hint: t("insp.manyHint"),
      fields: [],
      actions: [["slide", "list", t("act.slide")], ["duplicate", "copy", t("act.duplicate")], ["delete", "trash", t("act.delete")]],
    };
  }
  const presentation = spec.presentation || {};
  const width = number(spec.width, 1100);
  const height = number(spec.height, 680);
  const page = exportFormats.find((format) => format.width === width && format.height === height);
  const paged = M.isPaged(docNow());
  const sheets = M.pageCount(docNow());
  return {
    scope: "diagram",
    id: `diagram:${ui.page}`,
    heading: t("insp.diagram"),
    hint: t("insp.diagramHint"),
    fields: [
      [t("f.title"), "title", spec.title || ""],
      [t("f.description"), "description", spec.description || "", { type: "textarea" }],
      ["rule"],
      [t("f.sheetName", { n: ui.page + 1, total: sheets }), "sheetName", paged ? M.pageName(docNow(), ui.page) || "" : "", { placeholder: sheetLabel(ui.page) }],
      [t("f.page"), "page", page ? page.id : "", { type: "select", options: [["", t("opt.custom")], ...exportFormats.map((format) => [format.id, `${format.id} · ${nameOf(`format-${format.id}`, format.label)} · ${format.width}×${format.height}`])] }],
      [t("f.width"), "width", width, { type: "number", half: true, min: 200 }],
      [t("f.height"), "height", height, { type: "number", half: true, min: 200 }],
      [t("f.lang"), "lang", spec.lang || "en", { type: "select", options: [["en", "English"], ["es", "Español"]] }],
      ["rule"],
      [t("f.build"), "motion", Boolean(spec.motion), { type: "checkbox" }],
      [t("f.progressive"), "progressive", Boolean(presentation.progressive), { type: "checkbox" }],
      [t("f.loop"), "loop", Boolean(presentation.loop), { type: "checkbox" }],
      [t("f.autoplay"), "autoplay", number(presentation.autoplay, 0), { type: "number", min: 0 }],
      [t("f.presentationAnimate"), "presentationAnimate", presentation.animate !== false, { type: "checkbox" }],
      ["rule"],
      ["custom", "palette"],
    ],
    actions: [
      ["play", "start", t("act.play")],
      ["sheet-add", "plus", t("sheets.add")],
      ["sheet-duplicate", "copy", t("sheets.duplicate")],
      ...(paged ? [
        ["sheet-left", "arrow-left", t("sheets.left")],
        ["sheet-right", "arrow-right", t("sheets.right")],
        ["sheet-delete", "trash", t("sheets.delete")],
      ] : []),
    ],
  };
}

function control(label, key, value, opts = {}) {
  const type = opts.type || "text";
  if (type === "checkbox") {
    const wrap = el("label", "ed-check");
    const input = el("input");
    input.type = "checkbox";
    input.checked = Boolean(value);
    input.dataset.key = key;
    wrap.append(input, el("span", null, label));
    return wrap;
  }
  const wrap = el("label", "ed-field");
  wrap.append(el("span", null, label));
  let input;
  if (type === "select") {
    input = el("select", "ed-input");
    for (const [optionValue, optionLabel] of opts.options) {
      const option = el("option", null, optionLabel);
      option.value = optionValue;
      input.append(option);
    }
  } else if (type === "textarea") {
    input = el("textarea", `ed-input${opts.tall ? " ed-input--tall" : ""}`);
    input.spellcheck = false;
  } else {
    input = el("input", "ed-input");
    input.type = type;
    input.spellcheck = false;
    if (opts.list) input.setAttribute("list", opts.list);
    if (opts.placeholder) input.placeholder = opts.placeholder;
    if (opts.min !== undefined) input.min = String(opts.min);
    if (opts.step !== undefined) input.step = String(opts.step);
  }
  input.value = String(value ?? "");
  input.dataset.key = key;
  if (opts.kind) input.dataset.kind = opts.kind;
  wrap.append(input);
  return wrap;
}

// Colour and weight by word or sentence, for text nodes.
function wordsBlock(node) {
  if (ui.words.node !== node.id) ui.words = { node: node.id, unit: ui.words.unit, picked: new Set() };
  const unit = ui.words.unit;
  const block = el("section", "ed-words");
  block.append(el("span", "ed-label", t("words.title")));
  const seg = el("div", "ed-seg");
  for (const value of ["word", "sentence"]) {
    const button = el("button", "ed-seg__btn", t(`words.${value}`));
    button.type = "button";
    button.dataset.wordsUnit = value;
    button.setAttribute("aria-pressed", String(unit === value));
    seg.append(button);
  }
  block.append(seg);
  const words = textWords(node.label);
  const styles = resolveMarks(words, node.marks);
  const chips = el("div", "ed-chips");
  const units = unit === "word" ? words.map((word) => word.text) : textSentences(node.label);
  units.forEach((label, index) => {
    const chip = el("button", "ed-chip", label);
    chip.type = "button";
    chip.dataset.chip = String(index);
    chip.setAttribute("aria-pressed", String(ui.words.picked.has(index)));
    const style = unit === "word" ? styles[index] : styles[words.findIndex((word) => word.sentence === index)] || {};
    if (style.color) chip.style.color = textColors[style.color] ? paletteHex(style.color) : style.color;
    if (style.weight) chip.style.fontWeight = String(style.weight);
    chips.append(chip);
  });
  block.append(chips);
  const swatches = el("div", "ed-swatches");
  for (const item of palette) {
    const swatch = el("button", "ed-swatch");
    swatch.type = "button";
    swatch.dataset.swatch = item.id;
    swatch.title = item.name;
    swatch.setAttribute("aria-label", item.name);
    swatch.style.background = paletteHex(item.id);
    swatches.append(swatch);
  }
  block.append(swatches);
  const row = el("div", "ed-words__row");
  const weight = el("select", "ed-input");
  weight.dataset.wordsWeight = "";
  weight.setAttribute("aria-label", t("words.weight"));
  for (const [value, label] of [["", t("opt.keep")], ...textWeights.map((value) => [String(value), t(weightName[value])])]) {
    const option = el("option", null, label);
    option.value = value;
    weight.append(option);
  }
  const all = el("button", "ed-btn ed-btn--text", t("words.all"));
  all.type = "button";
  all.dataset.wordsAll = "";
  const clear = el("button", "ed-btn ed-btn--text", t("words.clear"));
  clear.type = "button";
  clear.dataset.wordsClear = "";
  row.append(weight, all, clear);
  block.append(row, el("p", "ed-hint", t("words.hint")));
  return block;
}

// ── Palette of the document being edited ─────────────────────────────────
// A theme recolours the diagram only; the editor keeps its own colours.
let extracted = [];
let paletteSource = { accent: null, secondary: null };
function paletteBlock() {
  const own = cleanTheme(docNow().theme) || {};
  const block = el("section", "ed-palette");
  block.append(el("span", "ed-label", t("pal.title")));
  const seg = el("div", "ed-seg");
  for (const mode of ["dark", "light"]) {
    const button = el("button", "ed-seg__btn", t(`pal.${mode}`));
    button.type = "button";
    button.dataset.themeMode = mode;
    button.setAttribute("aria-pressed", String((own.mode || "dark") === mode));
    seg.append(button);
  }
  block.append(seg);
  // Ready-made palettes keep their colours exact in both modes.
  const active = presetOf(own);
  const presets = el("div", "ed-presets");
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", t("pal.presets"));
  for (const preset of themePresets) {
    const button = el("button", "ed-preset");
    button.type = "button";
    button.dataset.themePreset = preset.id;
    button.setAttribute("aria-pressed", String(Boolean(active && active.preset.id === preset.id)));
    for (const colour of preset.colors) {
      const dot = el("span", "ed-preset__dot");
      dot.style.background = colour;
      button.append(dot);
    }
    button.append(el("span", null, t(`pal.preset.${preset.id}`)));
    presets.append(button);
  }
  block.append(el("span", "ed-label", t("pal.presets")), presets);
  const grid = el("div", "ed-palette__grid");
  for (const item of palette) {
    const wrap = el("label", "ed-palette__item");
    const input = el("input", "ed-palette__color");
    input.type = "color";
    input.value = (own[item.id] || item.hex).toLowerCase();
    input.dataset.themeKey = item.id;
    wrap.append(input, el("span", null, t(`pal.${item.id}`)));
    grid.append(wrap);
  }
  block.append(grid);
  if (extracted.length) {
    block.append(el("span", "ed-label", t("pal.picked")));
    const row = el("div", "ed-swatches");
    for (const hex of extracted) {
      const swatch = el("button", "ed-swatch");
      swatch.type = "button";
      swatch.dataset.themePick = hex;
      swatch.title = hex;
      swatch.setAttribute("aria-label", hex);
      swatch.setAttribute("aria-pressed", String(hex === paletteSource.accent || hex === paletteSource.secondary));
      swatch.style.background = hex;
      row.append(swatch);
    }
    block.append(row, el("p", "ed-hint ed-hint--small", t("pal.pickHint")));
  }
  const buttons = el("div", "ed-words__row");
  const fromImage = el("button", "ed-btn ed-btn--text", t("pal.fromImage"));
  fromImage.type = "button";
  fromImage.dataset.themeImage = "";
  const reset = el("button", "ed-btn ed-btn--text", t("pal.reset"));
  reset.type = "button";
  reset.dataset.themeReset = "";
  reset.disabled = !docNow().theme;
  buttons.append(fromImage, reset);
  block.append(buttons, el("p", "ed-hint", t("pal.hint")));
  return block;
}
function setTheme(next) {
  const spec = clone(pageNow());
  const own = cleanTheme(next);
  if (own) spec.theme = own;
  else delete spec.theme;
  commit(spec);
}
function themeFromPicks(mode) {
  const own = cleanTheme(docNow().theme) || {};
  const accent = paletteSource.accent || own.accent || "#B9F21D";
  const secondary = paletteSource.secondary || (extracted.length ? null : own.accentSecondary || null);
  return harmonize(extracted.length ? extracted : [accent], { mode, accent, secondary });
}
function applyExtracted(colours) {
  if (!colours.length) return toast(t("toast.image"));
  extracted = colours;
  paletteSource = { accent: null, secondary: null };
  setTheme(harmonize(colours, { mode: (cleanTheme(docNow().theme) || {}).mode || "dark" }));
  toast(t("toast.paletteApplied"));
}

// ── Images: upload, drop, paste ───────────────────────────────────────────
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"];
const imageInput = el("input");
imageInput.type = "file";
imageInput.accept = IMAGE_TYPES.join(",");
imageInput.hidden = true;
document.body.append(imageInput);
let imageTarget = "add";
function pickImage(target) {
  imageTarget = target;
  imageInput.click();
}
const readDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = reject;
  reader.readAsDataURL(file);
});
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (/^https:/i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
/** A file as an embeddable image, scaled down to 1600 px on its long side. */
async function readImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("type");
  if (file.size > 12 * 1024 * 1024) throw new Error("big");
  const original = await readDataUrl(file);
  const image = await loadImage(original);
  const width = image.naturalWidth || 320;
  const height = image.naturalHeight || 240;
  const MAX = 1600;
  if (file.type === "image/svg+xml" || (Math.max(width, height) <= MAX && file.size < 900 * 1024)) return { src: original, width, height, image };
  const k = Math.min(1, MAX / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  const type = file.type === "image/jpeg" ? "image/jpeg" : file.type === "image/webp" ? "image/webp" : "image/png";
  const scaled = canvas.toDataURL(type, 0.88);
  return { src: scaled.length < original.length ? scaled : original, width, height, image };
}
/** The main colours of a loaded image. */
function coloursOf(image) {
  const width = image.naturalWidth || 160;
  const height = image.naturalHeight || 160;
  const k = Math.min(1, 160 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * k));
  canvas.height = Math.max(1, Math.round(height * k));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return extractPalette(context.getImageData(0, 0, canvas.width, canvas.height).data, { count: 8 }).map((colour) => colour.hex);
}
async function useImage(file, target = "add", at = null) {
  try {
    const picture = await readImage(file);
    if (target === "palette") return applyExtracted(coloursOf(picture.image));
    const selected = nodeById([...ui.selection][0]);
    if (target === "replace" && selected && selected.type === "image") return commit(M.updateNode(pageNow(), selected.id, { src: picture.src }));
    const k = Math.min(1, 320 / picture.width, 240 / picture.height);
    const patch = { src: picture.src, width: Math.max(48, Math.round(picture.width * k)), height: Math.max(48, Math.round(picture.height * k)) };
    const label = file.name.replace(/\.[a-z0-9]+$/i, "").trim() || labelOf("image") || "Image";
    if (!at) return addAtCentre("image", { label, patch });
    const result = M.addNode(pageNow(), "image", at, { grid: grid(), label, patch });
    selectOnly([result.id]);
    commit(result.spec);
  } catch (error) {
    toast(t(error && error.message === "big" ? "toast.imageBig" : "toast.image"));
  }
}
imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  imageInput.value = "";
  if (file) useImage(file, imageTarget);
});

function renderInspector() {
  const model = inspectorModel();
  const signature = `${getLang()}:${model.scope}:${model.id}:${model.fields.map((field) => field[1] || "-").join(",")}`;
  if (inspector.dataset.signature === signature) {
    // Same subject: refresh the values without rebuilding, so focus survives.
    for (const [, key, value, opts = {}] of model.fields) {
      const input = key && key !== "words" && $(`[data-key="${key}"]`, inspector);
      if (!input || input === document.activeElement) continue;
      if (opts.type === "checkbox") input.checked = Boolean(value);
      else input.value = String(value ?? "");
    }
    const block = $(".ed-words", inspector);
    if (block && model.scope === "node") block.replaceWith(wordsBlock(nodeById(model.id)));
    const colours = $(".ed-palette", inspector);
    if (colours) colours.replaceWith(paletteBlock());
    const style = $(".ed-tstyle", inspector);
    if (style && model.scope === "node") style.replaceWith(textStyleBlock(nodeById(model.id)));
    const lines = $(".ed-term", inspector);
    if (lines && model.scope === "node") lines.replaceWith(terminalBlock(nodeById(model.id)));
    const sockets = $(".ed-ports", inspector);
    if (sockets && model.scope === "node") sockets.replaceWith(portsBlock(nodeById(model.id)));
    return;
  }
  inspector.dataset.signature = signature;
  inspector.dataset.scope = model.scope;
  inspector.replaceChildren(el("span", "ed-eyebrow", t("insp.properties")), el("h2", "ed-heading", model.heading));
  if (model.hint) inspector.append(el("p", "ed-hint", model.hint));
  let row = null;
  for (const [label, key, value, opts = {}] of model.fields) {
    if (label === "rule") {
      row = null;
      inspector.append(el("hr", "ed-rule"));
      continue;
    }
    if (label === "custom") {
      row = null;
      inspector.append(
        key === "palette" ? paletteBlock()
          : key === "terminal" ? terminalBlock(nodeById(model.id))
            : key === "textStyle" ? textStyleBlock(nodeById(model.id))
              : key === "ports" ? portsBlock(nodeById(model.id))
                : wordsBlock(nodeById(model.id)),
      );
      continue;
    }
    const field = control(label, key, value, opts);
    if (opts.half) {
      if (!row || row.children.length === 2) {
        row = el("div", "ed-row");
        inspector.append(row);
      }
      row.append(field);
    } else {
      row = null;
      inspector.append(field);
    }
  }
  if (model.actions.length) {
    inspector.append(el("hr", "ed-rule"));
    const actionsEl = el("div", "ed-actions");
    for (const [action, iconName, label] of model.actions) {
      const button = el("button", "ed-btn ed-btn--text ed-btn--wide");
      button.type = "button";
      button.dataset.act = action;
      button.innerHTML = icon(iconName, 14);
      button.append(el("span", null, label));
      actionsEl.append(button);
    }
    inspector.append(actionsEl);
  }
}

function changeTextMotion(node, key, value) {
  const motion = typeof node.textMotion === "string" ? { by: node.textMotion } : { ...(node.textMotion || {}) };
  if (key === "motion-by") {
    if (!value) return undefined;
    motion.by = value;
    if (value === "letter" && !motion.effect) motion.effect = "type";
    if (value !== "letter" && motion.effect === "type") delete motion.effect;
    delete motion.step;
  } else if (key === "motion-effect") {
    motion.effect = value;
  } else if (key === "motion-step") {
    motion.step = Math.max(0.01, value);
  } else if (key === "motion-delay") {
    if (value > 0) motion.delay = value;
    else delete motion.delay;
  }
  return motion.by ? motion : undefined;
}

inspector.addEventListener("change", (event) => {
  const input = event.target;
  if (input.dataset.themeKey) {
    const own = cleanTheme(docNow().theme) || {};
    return setTheme({ ...own, [input.dataset.themeKey]: input.value.toUpperCase() });
  }
  if (input.dataset.wordsWeight !== undefined) return markWords({ weight: input.value ? Number(input.value) : null });
  const key = input.dataset.key;
  if (!key) return;
  const spec = pageNow();
  const scope = inspector.dataset.scope;
  let value = input.type === "checkbox" ? input.checked : input.value;
  if (input.type === "number") value = number(value, 0);
  if (input.dataset.kind === "details") value = M.parseDetails(value);
  if (input.dataset.kind === "terminal") value = parseTerminal(value);
  if (input.dataset.kind === "values") value = M.parseValues(value);
  if (input.dataset.kind === "list") value = M.parseList(value);
  if (input.dataset.kind === "people") value = M.parsePeople(value);
  if (typeof value === "string" && input.tagName !== "TEXTAREA") value = value.trim();
  if (typeof value === "string" && input.tagName === "TEXTAREA") value = value.replace(/^\s+|\s+$/g, "");

  if (scope === "node") {
    const id = [...ui.selection][0];
    const node = nodeById(id);
    if (key === "icon" && value && !iconNames.includes(value)) return toast(t("toast.unknownIcon", { name: value }));
    if (key === "href" && value && !/^(https?:|mailto:|#)/i.test(value)) return toast(t("toast.link"));
    if (key === "id") {
      if (!value || (spec.nodes || []).some((item) => item.id === value && item.id !== id)) return toast(t("toast.id"));
      ui.selection = new Set([value]);
    }
    if (key === "type") return commit(M.retype(spec, id, value));
    if (key.startsWith("motion-")) return commit(M.updateNode(spec, id, { textMotion: changeTextMotion(node, key, value) }));
    if (input.dataset.kind === "grid") {
      const grid = M.parseGrid(value);
      return commit(M.updateNode(spec, id, { columns: grid.columns, data: grid.data }));
    }
    if (key === "animate") value = value ? "reveal" : undefined;
    if (key === "weight") value = Number(value) === 500 ? undefined : Number(value);
    if (key === "highlight") value = value >= 1 ? Math.round(value) - 1 : undefined;
    if (key === "delay" && !value) value = undefined;
    if (key === "color" && value === "text") value = undefined;
    if (key === "tracking" && !value) value = undefined;
    if (["accent", "typing", "uppercase", "caption", "legend", "border"].includes(key) && !value) value = undefined;
    if (key === "fit" && value === "contain") value = undefined;
    return commit(M.updateNode(spec, id, { [key]: value }));
  }
  if (scope === "edge") {
    if (key === "arrow" || key === "arrowAt") {
      const shape = $('[data-key="arrow"]', inspector).value;
      const at = $('[data-key="arrowAt"]', inspector).value;
      const next = M.updateEdge(spec, ui.edge, { arrow: undefined });
      const arrow = arrowValue(shape, at);
      if (arrow !== undefined) next.edges[ui.edge].arrow = arrow;
      return commit(next);
    }
    if (key === "fromPort" || key === "toPort") value = value === "auto" ? undefined : value;
    if ((key === "dashed" || key === "accent") && !value) value = undefined;
    if (key === "delay" && !value) value = undefined;
    return commit(M.updateEdge(spec, ui.edge, { [key]: value }));
  }
  if (scope === "diagram" && key === "sheetName") {
    return commitDoc(M.renamePage(docNow(), ui.page, value));
  }
  if (scope === "diagram") {
    const next = clone(spec);
    if (["progressive", "loop", "autoplay", "presentationAnimate"].includes(key)) {
      const presentation = { ...(next.presentation || {}) };
      if (key === "presentationAnimate") {
        if (value) delete presentation.animate;
        else presentation.animate = false;
      } else if (key === "autoplay") {
        if (value >= 2) presentation.autoplay = value;
        else delete presentation.autoplay;
      } else if (value) presentation[key] = true;
      else delete presentation[key];
      if (Object.keys(presentation).length) next.presentation = presentation;
      else delete next.presentation;
    } else if (key === "page") {
      const format = getFormat(value);
      if (!format) return;
      next.width = format.width;
      next.height = format.height;
    } else if (key === "motion") {
      if (value) next.motion = "build";
      else delete next.motion;
    } else if (key === "width" || key === "height") {
      next[key] = Math.max(200, value);
    } else if (key === "title") {
      next.title = value || t("doc.untitled");
    } else if (value === "" || (key === "lang" && value === "en")) {
      delete next[key];
    } else {
      next[key] = value;
    }
    commit(next);
    if (["width", "height", "page"].includes(key)) fit();
  }
});

function markWords(style) {
  const id = [...ui.selection][0];
  if (!id || !ui.words.picked.size) return toast(t("words.pick"));
  commit(M.markText(pageNow(), id, { unit: ui.words.unit, indexes: [...ui.words.picked], style }));
}
inspector.addEventListener("click", (event) => {
  const styleButton = event.target.closest("[data-text-style]");
  if (!styleButton) return;
  const id = [...ui.selection][0];
  if (id) commit(M.applyTextStyle(pageNow(), id, styleButton.dataset.textStyle));
});
inspector.addEventListener("click", (event) => {
  const button = event.target.closest("[data-port],[data-ports]");
  if (!button) return;
  const id = [...ui.selection][0];
  const node = id && nodeById(id);
  const layout = node && illustrationPorts(node.art);
  if (!layout) return;
  const before = new Set(Array.isArray(node.ports) ? node.ports : []);
  let picked = new Set(before);
  if (button.dataset.port) {
    const number = Number(button.dataset.port);
    if (picked.has(number)) picked.delete(number);
    else picked.add(number);
  } else {
    picked = new Set(button.dataset.ports === "all" ? Array.from({ length: layout.count }, (_, index) => index + 1) : []);
  }
  const patch = { ports: [...picked].sort((a, b) => a - b) };
  // The first port picked also starts the blinking.
  if (!before.size && picked.size) patch.live = true;
  commit(M.updateNode(pageNow(), id, patch));
});
inspector.addEventListener("click", (event) => {
  const toneButton = event.target.closest("[data-term-tone]");
  if (!toneButton) return;
  const id = [...ui.selection][0];
  if (id) commit(M.setLineTone(pageNow(), id, Number(toneButton.dataset.termLine), toneButton.dataset.termTone));
});
inspector.addEventListener("click", (event) => {
  const pick = event.target.closest("[data-theme-mode],[data-theme-pick],[data-theme-image],[data-theme-reset],[data-theme-preset]");
  if (!pick) return;
  if (pick.dataset.themeImage !== undefined) return pickImage("palette");
  if (pick.dataset.themeReset !== undefined) {
    extracted = [];
    paletteSource = { accent: null, secondary: null };
    setTheme(null);
    return toast(t("toast.paletteReset"));
  }
  const mode = pick.dataset.themeMode || (cleanTheme(docNow().theme) || {}).mode || "dark";
  const chosen = pick.dataset.themePreset ? themePresets.find((preset) => preset.id === pick.dataset.themePreset) : null;
  const current = presetOf(docNow().theme);
  if (chosen || (pick.dataset.themeMode && current)) {
    extracted = [];
    paletteSource = { accent: null, secondary: null };
    return setTheme((chosen || current.preset)[mode]);
  }
  if (pick.dataset.themePick) {
    const hex = pick.dataset.themePick;
    if (event.shiftKey) paletteSource.secondary = hex === paletteSource.accent ? null : hex;
    else paletteSource = { accent: hex, secondary: paletteSource.secondary === hex ? null : paletteSource.secondary };
  }
  setTheme(themeFromPicks(mode));
});
inspector.addEventListener("click", (event) => {
  const target = event.target.closest("[data-chip],[data-swatch],[data-words-unit],[data-words-clear],[data-words-all]");
  if (!target) return;
  if (target.dataset.wordsUnit) {
    ui.words.unit = target.dataset.wordsUnit;
    ui.words.picked = new Set();
    return renderInspector();
  }
  if (target.dataset.chip !== undefined) {
    const index = Number(target.dataset.chip);
    if (ui.words.picked.has(index)) ui.words.picked.delete(index);
    else ui.words.picked.add(index);
    target.setAttribute("aria-pressed", String(ui.words.picked.has(index)));
    return;
  }
  if (target.dataset.wordsAll !== undefined) {
    const chips = $$("[data-chip]", inspector);
    const every = chips.length && chips.every((chip) => ui.words.picked.has(Number(chip.dataset.chip)));
    ui.words.picked = new Set(every ? [] : chips.map((chip) => Number(chip.dataset.chip)));
    for (const chip of chips) chip.setAttribute("aria-pressed", String(ui.words.picked.has(Number(chip.dataset.chip))));
    return;
  }
  if (target.dataset.swatch) return markWords({ color: target.dataset.swatch });
  if (target.dataset.wordsClear !== undefined) return markWords({ color: null, weight: null });
});

// ── Library: shapes, connectors, icons and slides ─────────────────────────
const artName = (name) => nameOf(`art-${name}`, (illustrationRegistry[name] || {}).label);
const itemName = (item) => (item.startsWith("preset:") ? nameOf(item.slice(7)) : item.startsWith("art:") ? artName(item.slice(4)) : nameOf(item));
function thumbnail(item) {
  const key = item.startsWith("preset:") ? item.slice(7) : null;
  const entry = key ? M.presets[key] : item.startsWith("art:") ? { type: "illustration", patch: M.illustrationPatch(item.slice(4)) } : null;
  const type = entry ? entry.type : item;
  const node = M.createNode({ nodes: [] }, type, { x: 0, y: 0 }, { grid: 1, patch: entry ? entry.patch : null });
  delete node.textMotion;
  if (type === "image") node.label = itemName(item);
  if (type === "text") {
    node.label = itemName(item);
    node.width = Math.max(60, node.label.length * number(node.size, 18) * 0.6);
    node.height = number(node.size, 18) * 1.3;
  }
  node.x = 6;
  node.y = 6;
  return renderDiagram({ title: type, width: node.width + 12, height: node.height + 12, nodes: [node] }).replace(/<rect width="100%" height="100%"[^>]*\/>/, "");
}
function connectorThumb(style) {
  return svgDocument(connector([[6, 14], [86, 14]], {
    arrow: style.arrow ?? true,
    dash: style.dashed ? "5 5" : null,
    color: style.accent ? theme.accent : theme.lineStrong,
    width: style.accent ? 2 : 1.6,
  }), { width: 92, height: 28, title: "connector" }).replace(/<rect width="100%" height="100%"[^>]*\/>/, "");
}
function art(markup, className = "ed-shape__art") {
  const wrap = el("span", className);
  wrap.innerHTML = markup;
  const svg = wrap.firstElementChild;
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("aria-hidden", "true");
  return wrap;
}
function renderShapes() {
  const pane = $('[data-pane="shapes"]');
  const query = ($("[data-library-search]", pane) || {}).value || "";
  pane.replaceChildren();
  const search = el("input", "ed-input ed-search");
  search.type = "search";
  search.placeholder = t("library.search");
  search.setAttribute("aria-label", t("library.search"));
  search.dataset.librarySearch = "";
  search.value = query;
  pane.append(search);
  for (const [group, items] of PALETTE) {
    const section = el("section", "ed-group");
    section.dataset.group = group;
    section.append(el("span", "ed-label", t(`group.${group}`)));
    if (!items) {
      const list = el("div", "ed-shapes");
      for (const [key, style] of CONNECTORS) {
        const button = el("button", "ed-shape ed-shape--line");
        button.type = "button";
        button.dataset.connector = key;
        button.dataset.name = `${key} ${nameOf(key)}`.toLowerCase();
        button.title = nameOf(key);
        button.setAttribute("aria-pressed", String(ui.connector[0] === key));
        button.append(art(connectorThumb(style)), el("span", "ed-shape__name", nameOf(key)));
        list.append(button);
      }
      section.append(list, el("p", "ed-hint ed-hint--small", t("connectors.hint")));
      pane.append(section);
      continue;
    }
    const list = el("div", "ed-shapes");
    for (const item of items) {
      const button = el("button", "ed-shape");
      button.type = "button";
      button.dataset.add = item;
      const keywords = item.startsWith("art:") ? (illustrationRegistry[item.slice(4)] || { keywords: [] }).keywords.join(" ") : "";
      button.dataset.name = `${item} ${itemName(item)} ${keywords}`.toLowerCase();
      button.title = item === "image" ? t("library.upload") : t("library.add", { name: itemName(item) });
      button.append(art(thumbnail(item)), el("span", "ed-shape__name", itemName(item)));
      list.append(button);
    }
    section.append(list);
    pane.append(section);
  }
  pane.append(Object.assign(el("p", "ed-hint", t("library.none")), { hidden: true, className: "ed-hint ed-empty" }));
  filterShapes(query);
}
function filterShapes(query) {
  const pane = $('[data-pane="shapes"]');
  const term = query.trim().toLowerCase();
  let shown = 0;
  for (const section of $$(".ed-group", pane)) {
    let any = false;
    for (const button of $$("[data-name]", section)) {
      const match = !term || button.dataset.name.includes(term);
      button.hidden = !match;
      any = any || match;
    }
    section.hidden = !any;
    if (any) shown += 1;
  }
  $(".ed-empty", pane).hidden = shown > 0;
}

function renderIcons() {
  const pane = $('[data-pane="icons"]');
  const query = ($("[data-icon-search]", pane) || {}).value || "";
  const category = ($("[data-icon-category]", pane) || {}).value || "all";
  pane.replaceChildren();
  const search = el("input", "ed-input ed-search");
  search.type = "search";
  search.placeholder = t("icons.search");
  search.setAttribute("aria-label", t("icons.search"));
  search.dataset.iconSearch = "";
  search.value = query;
  const select = el("select", "ed-input ed-search");
  select.dataset.iconCategory = "";
  select.setAttribute("aria-label", t("icons.all"));
  for (const [value, label] of [["all", t("icons.all")], ...iconCategories.map((item) => [item.id, nameOf(`cat-${item.id}`, item.label)])]) {
    const option = el("option", null, label);
    option.value = value;
    select.append(option);
  }
  select.value = category;
  const found = findIcons(query, category);
  const list = el("div", "ed-icons");
  for (const name of found) {
    const button = el("button", "ed-icon");
    button.type = "button";
    button.dataset.addIcon = name;
    button.title = name;
    button.setAttribute("aria-label", name);
    button.innerHTML = iconInline(name, { size: 22 });
    list.append(button);
  }
  pane.append(search, select, el("span", "ed-label", t("icons.count", { n: found.length })), list, el("p", "ed-hint ed-hint--small", t("icons.hint")));
}

function renderSlides() {
  const pane = $('[data-pane="slides"]');
  const slides = current().slides || [];
  const active = document.activeElement;
  if (active && pane.contains(active) && active.matches("input,textarea") && pane.dataset.count === String(slides.length)) return;
  pane.dataset.count = String(slides.length);
  pane.replaceChildren();
  const add = el("button", "ed-btn ed-btn--text ed-btn--wide");
  add.type = "button";
  add.dataset.act = "slide";
  add.innerHTML = icon("plus", 14);
  add.append(el("span", null, ui.selection.size ? t("slides.fromSelection") : t("slides.new")));
  pane.append(add);
  pane.append(el("p", "ed-hint", slides.length ? t("slides.hintSome") : t("slides.hintNone")));
  pane.firstElementChild.style.marginBottom = "12px";
  slides.forEach((slide, index) => {
    const card = el("div", "ed-slide");
    const open = ui.slide === index;
    card.classList.toggle("is-open", open);
    const head = el("button", "ed-slide__head");
    head.type = "button";
    head.dataset.slide = String(index);
    head.setAttribute("aria-expanded", String(open));
    head.append(el("span", "ed-slide__num", String(index + 1).padStart(2, "0")), el("span", "ed-slide__title", slide.title || t("slides.untitled")), el("span", "ed-slide__count", `${(slide.focus || []).length}`));
    card.append(head);
    if (open) {
      const body = el("div", "ed-slide__body");
      const title = control(t("slides.title"), "title", slide.title || "");
      const notes = control(t("slides.notes"), "notes", slide.notes || "", { type: "textarea" });
      const tools = el("div", "ed-mini");
      for (const [action, iconName, label] of [["slide-focus", "target", t("slides.focus")], ["slide-select", "eye", t("slides.select")], ["slide-up", "arrow-up", t("slides.up")], ["slide-down", "arrow-down", t("slides.down")], ["slide-delete", "trash", t("slides.delete")]]) {
        const button = el("button", "ed-btn");
        button.type = "button";
        button.dataset.act = action;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.innerHTML = icon(iconName, 14);
        tools.append(button);
      }
      body.append(title, notes, tools);
      card.append(body);
    }
    pane.append(card);
  });
}
$('[data-pane="slides"]').addEventListener("change", (event) => {
  const key = event.target.dataset.key;
  if (key && ui.slide !== null) commit(M.updateSlide(pageNow(), ui.slide, { [key]: event.target.value }));
});
$('[data-pane="shapes"]').addEventListener("input", (event) => {
  if (event.target.dataset.librarySearch !== undefined) filterShapes(event.target.value);
});
$('[data-pane="icons"]').addEventListener("input", (event) => {
  if (event.target.dataset.iconSearch === undefined && event.target.dataset.iconCategory === undefined) return;
  const focused = event.target.dataset.iconSearch !== undefined;
  const caret = event.target.selectionStart;
  renderIcons();
  if (focused) {
    const search = $("[data-icon-search]");
    search.focus();
    if (caret !== null && caret !== undefined) search.setSelectionRange(caret, caret);
  }
});

// ── Status ────────────────────────────────────────────────────────────────
function renderStatus() {
  const spec = current();
  const result = validateSpec(docNow());
  const state = $(".ed-status__state");
  state.classList.toggle("is-invalid", !result.ok);
  $("[data-status]").textContent = result.ok ? t("status.valid") : t(result.errors.length === 1 ? "status.problem" : "status.problems", { n: result.errors.length });
  state.dataset.errors = JSON.stringify(result.errors);
  const nodes = (spec.nodes || []).length;
  const edges = (spec.edges || []).length;
  $("[data-selection]").textContent = ui.edge !== null ? t("status.edge") : ui.selection.size ? t("status.selected", { n: ui.selection.size }) : t("status.counts", { nodes, edges });
  $("[data-act=undo]").disabled = !history.canUndo();
  $("[data-act=redo]").disabled = !history.canRedo();
  $("[data-act=snap]").setAttribute("aria-pressed", String(ui.snap));
  const title = $("[data-field=title]");
  if (title !== document.activeElement) title.value = spec.title || "";
}

function renderAll() {
  renderCanvas();
  renderInspector();
  renderSlides();
  renderSheets();
  renderStatus();
}

// ── Export ────────────────────────────────────────────────────────────────
const fontCache = new Map();
async function fontCss(markup) {
  const ids = ["chakra-petch", ...Object.values(current().fonts || {})];
  if (markup.includes("var(--dt-font-tech)")) ids.push("lazenby-computer-smooth");
  let css = "";
  for (const id of new Set(ids)) {
    const font = getFont(id);
    if (!font || !font.bundled) continue;
    if (!fontCache.has(id)) {
      try {
        const response = await fetch(`../${font.file}`);
        if (!response.ok) throw new Error(String(response.status));
        const bytes = new Uint8Array(await response.arrayBuffer());
        let binary = "";
        for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
        const mime = font.format === "woff2" ? "font/woff2" : "font/ttf";
        fontCache.set(id, fontFaceRule(id, `data:${mime};base64,${window.btoa(binary)}`));
      } catch (error) {
        fontCache.set(id, "");
      }
    }
    css += fontCache.get(id);
  }
  return css;
}
function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = el("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function guard() {
  const result = validateSpec(docNow());
  if (!result.ok) toast(t("toast.fix", { n: result.errors.length }));
  return result.ok;
}
/** File name for a sheet: title, then the sheet number and name when there are several, then the format. */
const fileName = (spec, format, extension, index = ui.page) => {
  const sheet = M.isPaged(docNow()) ? `-${String(index + 1).padStart(2, "0")}-${slugify(sheetLabel(index))}` : "";
  return `${slugify(spec.title)}${sheet}${format ? `-${formatSlug(format)}` : ""}.${extension}`;
};

/** A still PNG of the diagram, optionally fitted to a format. Resolves to a Blob. */
async function pngBlob(spec, format) {
  const still = M.staticSpec(spec);
  const width = number(still.width, 1100);
  const height = number(still.height, 680);
  const frameBox = format ? fitToFormat(width, height, format) : { width, height };
  let factor = 3;
  while (factor > 1 && frameBox.width * factor * frameBox.height * factor > 16e6) factor -= 1;
  const markup = renderDiagram(still, { fontFace: await fontCss(renderDiagram(still)), format })
    .replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${frameBox.width * factor}" height="${frameBox.height * factor}"`);
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const canvas = el("canvas");
    canvas.width = frameBox.width * factor;
    canvas.height = frameBox.height * factor;
    canvas.getContext("2d").drawImage(image, 0, 0);
    return await new Promise((resolve) => canvas.toBlob(resolve));
  } finally {
    URL.revokeObjectURL(url);
  }
}
const exporters = {
  json() {
    download(`${slugify(docNow().title)}.json`, `${JSON.stringify(docNow(), null, 2)}\n`, "application/json");
  },
  async svg() {
    if (!guard()) return;
    const spec = pageNow();
    download(fileName(spec, ui.format, "svg"), renderDiagram(spec, { fontFace: await fontCss(renderDiagram(spec)), format: ui.format }), "image/svg+xml");
  },
  async png() {
    if (!guard()) return;
    const spec = pageNow();
    try {
      const blob = await pngBlob(spec, ui.format);
      if (blob) download(fileName(spec, ui.format, "png"), blob);
    } catch (error) {
      toast(t("toast.image"));
    }
  },
  async zip() {
    if (!guard()) return;
    // Every sheet, each in its original size and in every format.
    const doc = docNow();
    const count = M.pageCount(doc);
    const formats = [null, ...exportFormats.map((format) => format.id)];
    toast(t("toast.zip", { n: count * formats.length * 2 }));
    const fontFace = await fontCss(renderDiagram(doc));
    const files = [];
    try {
      for (let index = 0; index < count; index += 1) {
        const spec = M.pageAt(doc, index);
        for (const format of formats) {
          files.push({ name: fileName(spec, format, "svg", index), data: renderDiagram(spec, { fontFace, format }) });
          const blob = await pngBlob(spec, format);
          if (blob) files.push({ name: fileName(spec, format, "png", index), data: new Uint8Array(await blob.arrayBuffer()) });
        }
      }
    } catch (error) {
      return toast(t("toast.image"));
    }
    download(`${slugify(doc.title)}${count > 1 ? "-sheets" : "-formats"}.zip`, new Blob([createZip(files)], { type: "application/zip" }));
  },
  async html() {
    if (!guard()) return;
    const spec = docNow();
    download(`${slugify(spec.title)}.html`, renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)) }), "text/html");
  },
};
async function preview() {
  if (!guard()) return;
  const spec = docNow();
  const page = renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)) });
  const url = URL.createObjectURL(new Blob([page], { type: "text/html" }));
  if (!window.open(url, "_blank")) toast(t("toast.popup"));
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// ── Menus ─────────────────────────────────────────────────────────────────
function closeMenu() {
  menu.hidden = true;
  $$("[aria-expanded=true]").forEach((button) => button.setAttribute("aria-expanded", "false"));
}
function openMenu(button, build, align = "right") {
  const wasOpen = !menu.hidden && menu.dataset.owner === button.dataset.act;
  closeMenu();
  if (wasOpen) return;
  menu.replaceChildren();
  build(menu);
  menu.dataset.owner = button.dataset.act;
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const box = button.getBoundingClientRect();
  menu.style.top = "";
  menu.style.bottom = "";
  menu.style.left = "";
  menu.style.right = "";
  if (align === "status") {
    menu.style.left = `${box.left}px`;
    menu.style.bottom = `${window.innerHeight - box.top + 8}px`;
  } else {
    menu.style.top = `${box.bottom + 8}px`;
    menu.style.right = `${Math.max(8, window.innerWidth - box.right)}px`;
  }
}
function item(mark, label, data) {
  const button = el("button", "ed-item");
  button.type = "button";
  Object.assign(button.dataset, data);
  button.append(el("span", "ed-item__mark", mark), el("span", "ed-item__label", label));
  return button;
}
function formatChips() {
  const row = el("div", "ed-formats");
  for (const [value, label] of [["", t("menu.original")], ...exportFormats.map((format) => [format.id, format.id])]) {
    const chip = el("button", "ed-format", label);
    chip.type = "button";
    chip.dataset.format = value;
    chip.title = value ? `${nameOf(`format-${value}`, getFormat(value).label)} · ${getFormat(value).width}×${getFormat(value).height}` : t("menu.original");
    chip.setAttribute("aria-pressed", String((ui.format || "") === value));
    row.append(chip);
  }
  return row;
}

// ── Actions ───────────────────────────────────────────────────────────────
function selectOnly(ids) {
  ui.selection = new Set(ids);
  ui.edge = null;
}
function removeSelection() {
  if (ui.edge !== null) {
    const index = ui.edge;
    ui.edge = null;
    return commit(M.removeEdge(pageNow(), index));
  }
  if (!ui.selection.size) return;
  const ids = [...ui.selection];
  ui.selection.clear();
  commit(M.removeNodes(pageNow(), ids));
}
function duplicateSelection() {
  if (!ui.selection.size) return;
  const result = M.duplicateNodes(pageNow(), [...ui.selection]);
  selectOnly(result.ids);
  commit(result.spec);
}
function useConnector(key) {
  const entry = CONNECTORS.find(([name]) => name === key);
  if (!entry) return;
  const style = entry[1];
  const spec = pageNow();
  if (ui.edge !== null) {
    const patch = Object.fromEntries(STYLE_KEYS.map((name) => [name, undefined]));
    const next = M.updateEdge(spec, ui.edge, patch);
    Object.assign(next.edges[ui.edge], clone(style));
    toast(t("connectors.applied"));
    return commit(next);
  }
  if (ui.selection.size > 1) {
    const ids = [...ui.selection];
    let next = spec;
    for (let index = 0; index < ids.length - 1; index += 1) next = M.connect(next, ids[index], ids[index + 1], clone(style));
    const added = (next.edges || []).length - (spec.edges || []).length;
    toast(t("connectors.linked", { n: added }));
    return commit(next);
  }
  ui.connector = entry;
  for (const button of $$("[data-connector]")) button.setAttribute("aria-pressed", String(button.dataset.connector === key));
  toast(t("connectors.default", { name: nameOf(key) }));
}
function addAtCentre(type, extra = {}) {
  const size = stageSize();
  const centre = toDiagram(size.left + size.w / 2, size.top + size.h / 2);
  const offset = (ui.added % 6) * 24;
  ui.added += 1;
  const result = M.addNode(pageNow(), type, { x: centre.x + offset, y: centre.y + offset }, { grid: grid(), ...extra });
  selectOnly([result.id]);
  commit(result.spec);
}
function addItem(item) {
  if (item.startsWith("art:")) return addAtCentre("illustration", { patch: M.illustrationPatch(item.slice(4)), label: itemName(item) });
  if (item.startsWith("preset:")) {
    const key = item.slice(7);
    const entry = M.presets[key];
    return addAtCentre(entry.type, { patch: entry.patch, label: labelOf(key) || (entry.label ?? null) || labelOf(entry.type) });
  }
  addAtCentre(item, { label: labelOf(item) || (getLang() === "es" && !["metric"].includes(item) ? nameOf(item) : null) });
}
function addIcon(name) {
  if (ui.selection.size === 1) {
    const id = [...ui.selection][0];
    const node = nodeById(id);
    if (node && !["text", "line-arrow", "chart", "data-table", "matrix", "raci", "roster"].includes(node.type)) {
      toast(t("icons.set"));
      return commit(M.updateNode(pageNow(), id, { icon: name }));
    }
  }
  addAtCentre("icon", { patch: { icon: name }, label: name.replace(/-/g, " ") });
}
const actions = {
  image: () => pickImage("add"),
  "image-replace": () => pickImage("replace"),
  async "image-palette"() {
    const node = nodeById([...ui.selection][0]);
    if (!node || !node.src) return toast(t("toast.image"));
    try {
      applyExtracted(coloursOf(await loadImage(node.src)));
    } catch (error) {
      toast(t("toast.image"));
    }
  },
  undo() {
    history.undo();
    commitDoc(docNow());
  },
  redo() {
    history.redo();
    commitDoc(docNow());
  },
  "zoom-in": () => zoomAt(1.25),
  "zoom-out": () => zoomAt(0.8),
  fit,
  play,
  snap() {
    ui.snap = !ui.snap;
    renderStatus();
  },
  tidy() {
    const next = layoutTree(pageNow());
    if (JSON.stringify(next) === JSON.stringify(pageNow())) return toast(t("toast.tidy"));
    commit(next);
    fit();
  },
  open: (button) => openMenu(button, (target) => {
    target.append(item("FILE", t("menu.openFile"), { open: "file" }), item("NEW", t("menu.empty"), { open: "new" }), el("p", "ed-menu__label", t("menu.examples")));
    for (const file of EXAMPLES) target.append(item("JSON", t(`ex.${file}`), { open: file }));
  }),
  export: (button) => openMenu(button, (target) => {
    target.append(
      el("p", "ed-menu__label", t("menu.format")),
      formatChips(),
      ...(M.isPaged(docNow()) ? [el("p", "ed-hint ed-hint--small", t("menu.sheetNote", { name: sheetLabel(ui.page) }))] : []),
      item("HTML", t("menu.html"), { export: "html" }),
      item("SVG", t("menu.svg"), { export: "svg" }),
      item("PNG", t("menu.png"), { export: "png" }),
      item("ZIP", t("menu.zip"), { export: "zip" }),
      item("JSON", t("menu.jsonSpec"), { export: "json" }),
    );
  }),
  problems: (button) => openMenu(button, (target) => {
    const errors = JSON.parse(button.dataset.errors || "[]");
    if (!errors.length) return target.append(el("p", "ed-problem", t("status.none")));
    for (const error of errors) target.append(el("p", "ed-problem", error));
  }, "status"),
  preview,
  delete: removeSelection,
  duplicate: duplicateSelection,
  report() {
    const result = M.addReport(pageNow(), [...ui.selection][0]);
    if (!result.id) return;
    selectOnly([result.id]);
    commit(result.spec);
  },
  slide() {
    const focus = [...ui.selection];
    const count = (pageNow().slides || []).length;
    const next = M.addSlide(pageNow(), { focus, title: focus.length === 1 ? nodeById(focus[0]).label : t("slides.default", { n: count + 1 }) });
    ui.slide = next.slides.length - 1;
    setTab("slides");
    commit(next);
  },
  "slide-focus": () => commit(M.updateSlide(pageNow(), ui.slide, { focus: [...ui.selection] })),
  "slide-select"() {
    selectOnly(((pageNow().slides || [])[ui.slide] || {}).focus || []);
    renderAll();
  },
  "slide-up"() {
    if (ui.slide === 0) return;
    const next = M.moveSlide(pageNow(), ui.slide, -1);
    ui.slide -= 1;
    commit(next);
  },
  "slide-down"() {
    if (ui.slide >= (pageNow().slides || []).length - 1) return;
    const next = M.moveSlide(pageNow(), ui.slide, 1);
    ui.slide += 1;
    commit(next);
  },
  "slide-delete"() {
    const next = M.removeSlide(pageNow(), ui.slide);
    ui.slide = null;
    commit(next);
  },
  sheet: (button) => openPage(Number(button.dataset.sheet)),
  "sheet-add"() {
    const doc = docNow();
    const result = M.addPage(doc, { after: ui.page, name: t("sheets.default", { n: M.pageCount(doc) + 1 }), firstName: t("sheets.default", { n: 1 }) });
    commitDoc(result.spec);
    openPage(result.index);
    toast(t("toast.sheetAdded", { name: sheetLabel(result.index) }));
  },
  "sheet-duplicate"() {
    const doc = docNow();
    const result = M.duplicatePage(doc, ui.page, { name: t("sheets.copy", { name: sheetLabel(ui.page) }), firstName: t("sheets.default", { n: 1 }) });
    commitDoc(result.spec);
    openPage(result.index);
  },
  "sheet-left"() {
    if (ui.page === 0) return;
    commitDoc(M.movePage(docNow(), ui.page, -1));
    openPage(ui.page - 1);
  },
  "sheet-right"() {
    if (ui.page >= M.pageCount(docNow()) - 1) return;
    commitDoc(M.movePage(docNow(), ui.page, 1));
    openPage(ui.page + 1);
  },
  "sheet-delete"() {
    if (M.pageCount(docNow()) < 2) return;
    const name = sheetLabel(ui.page);
    const index = ui.page;
    commitDoc(M.removePage(docNow(), index));
    openPage(Math.max(0, index - 1));
    toast(t("toast.sheetDeleted", { name }));
  },
};

// ── Sheets: tabs under the canvas ─────────────────────────────────────────
function renderSheets() {
  const bar = $(".ed-sheets");
  if (!bar) return;
  const count = M.pageCount(docNow());
  bar.replaceChildren();
  for (let index = 0; index < count; index += 1) {
    const tab = el("button", "ed-sheet", sheetLabel(index));
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(index === ui.page));
    tab.dataset.act = "sheet";
    tab.dataset.sheet = String(index);
    tab.title = t("sheets.open", { name: sheetLabel(index) });
    tab.addEventListener("dblclick", () => {
      const field = $('[data-key="sheetName"]', inspector);
      if (field) {
        field.focus();
        field.select();
      }
    });
    bar.append(tab);
  }
  const add = el("button", "ed-sheet ed-sheet--add");
  add.type = "button";
  add.dataset.act = "sheet-add";
  add.setAttribute("aria-label", t("sheets.add"));
  add.title = t("sheets.add");
  add.innerHTML = icon("plus", 14);
  bar.append(add);
}

function setTab(name) {
  for (const tab of $$(".ed-tab")) tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
  for (const pane of $$(".ed-pane")) pane.hidden = pane.dataset.pane !== name;
  if (name !== "slides" && ui.slide !== null) {
    ui.slide = null;
    drawOverlay();
  }
}

function setLanguage(lang) {
  setLang(lang);
  applyLanguage();
}
function applyLanguage() {
  translatePage();
  for (const button of $$("[data-lang]")) button.setAttribute("aria-pressed", String(button.dataset.lang === getLang()));
  inspector.dataset.signature = "";
  renderShapes();
  renderIcons();
  $('[data-pane="slides"]').dataset.count = "";
  renderAll();
}

async function openExample(file) {
  try {
    const response = await fetch(`../examples/${file}`);
    if (!response.ok) throw new Error(String(response.status));
    const spec = await response.json();
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast(t("toast.example"));
  }
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-act],[data-add],[data-add-icon],[data-connector],[data-tab],[data-slide],[data-open],[data-export],[data-format],[data-lang]");
  if (!target) {
    if (!event.target.closest(".ed-menu")) closeMenu();
    return;
  }
  if (target.dataset.act) return actions[target.dataset.act](target);
  if (target.dataset.format !== undefined) {
    ui.format = target.dataset.format || null;
    try {
      if (ui.format) window.localStorage.setItem(FORMAT_STORE, ui.format);
      else window.localStorage.removeItem(FORMAT_STORE);
    } catch (error) {
      // The choice still applies to this visit.
    }
    for (const chip of $$("[data-format]", menu)) chip.setAttribute("aria-pressed", String((ui.format || "") === chip.dataset.format));
    return;
  }
  if (target.dataset.lang) return setLanguage(target.dataset.lang);
  closeMenu();
  if (target.dataset.tab) return setTab(target.dataset.tab);
  if (target.dataset.export) return exporters[target.dataset.export]();
  if (target.dataset.open) {
    if (target.dataset.open === "file") return $("[data-file]").click();
    if (target.dataset.open === "new") return replace({ ...M.emptySpec(), title: t("doc.untitled") });
    return openExample(target.dataset.open);
  }
  if (target.dataset.slide) {
    const index = Number(target.dataset.slide);
    ui.slide = ui.slide === index ? null : index;
    $('[data-pane="slides"]').dataset.count = "";
    renderSlides();
    return drawOverlay();
  }
  if (target.dataset.connector) return useConnector(target.dataset.connector);
  if (target.dataset.addIcon) return addIcon(target.dataset.addIcon);
  if (target.dataset.add) return target.dataset.add === "image" ? pickImage("add") : addItem(target.dataset.add);
});

// Image files dropped on the canvas or pasted become image nodes.
host.addEventListener("dragover", (event) => {
  if (![...((event.dataTransfer && event.dataTransfer.items) || [])].some((item) => item.kind === "file")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});
host.addEventListener("drop", async (event) => {
  const files = [...((event.dataTransfer && event.dataTransfer.files) || [])].filter((file) => IMAGE_TYPES.includes(file.type));
  if (!files.length) return;
  event.preventDefault();
  const at = toDiagram(event.clientX, event.clientY);
  for (const [index, file] of files.entries()) await useImage(file, "add", { x: at.x + index * 24, y: at.y + index * 24 });
});
document.addEventListener("paste", (event) => {
  if (event.target && event.target.closest && event.target.closest("input,textarea,select,[contenteditable]")) return;
  const file = [...((event.clipboardData && event.clipboardData.files) || [])].find((item) => IMAGE_TYPES.includes(item.type));
  if (!file) return;
  event.preventDefault();
  useImage(file, "add");
});

$("[data-file]").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    const spec = JSON.parse(await file.text());
    if (!spec || !(Array.isArray(spec.nodes) || Array.isArray(spec.pages))) throw new Error("nodes");
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast(t("toast.file"));
  }
});
$("[data-field=title]").addEventListener("change", (event) => {
  commit({ ...clone(pageNow()), title: event.target.value.trim() || t("doc.untitled") });
});

// ── Pointer on the canvas ─────────────────────────────────────────────────
host.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  closeMenu();
  if (document.activeElement && document.activeElement !== host && document.activeElement.blur) document.activeElement.blur();
  const point = toDiagram(event.clientX, event.clientY);
  const handle = event.target.closest("[data-handle]");
  const nodeEl = event.target.closest("[data-node]");
  const edgeEl = event.target.closest("[data-edge]");
  host.setPointerCapture(event.pointerId);
  if (handle) {
    const id = [...ui.selection][0];
    ui.gesture = { kind: handle.dataset.handle, id, start: point, box: boxOf(nodeById(id)) };
    return;
  }
  if (nodeEl) {
    const id = nodeEl.getAttribute("data-node");
    if (event.shiftKey) {
      if (ui.selection.has(id)) ui.selection.delete(id);
      else ui.selection.add(id);
      ui.edge = null;
    } else if (!ui.selection.has(id)) {
      selectOnly([id]);
    }
    ui.gesture = { kind: "move", start: point, moved: false };
    renderAll();
    return;
  }
  if (edgeEl) {
    ui.selection.clear();
    ui.edge = Number(edgeEl.getAttribute("data-edge"));
    ui.gesture = null;
    renderAll();
    return;
  }
  ui.gesture = { kind: "pan", x: event.clientX, y: event.clientY, view: ui.view, moved: false };
});
host.addEventListener("pointermove", (event) => {
  const point = toDiagram(event.clientX, event.clientY);
  $("[data-cursor]").textContent = t("status.cursor", { x: Math.round(point.x), y: Math.round(point.y), g: grid() });
  const gesture = ui.gesture;
  if (!gesture) return;
  const dx = point.x - (gesture.start ? gesture.start.x : 0);
  const dy = point.y - (gesture.start ? gesture.start.y : 0);
  if (gesture.kind === "pan") {
    const px = event.clientX - gesture.x;
    const py = event.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(px, py) < 4) return;
    gesture.moved = true;
    host.classList.add("is-panning");
    const k = stageSize().w / gesture.view.w;
    applyView({ x: gesture.view.x - px / k, y: gesture.view.y - py / k, w: gesture.view.w, h: gesture.view.h });
  } else if (gesture.kind === "move") {
    if (!gesture.moved && Math.hypot(dx, dy) * scale() < 4) return;
    gesture.moved = true;
    ui.draft = M.moveNodes(pageNow(), [...ui.selection], dx, dy, { grid: grid() });
    renderCanvas();
  } else if (gesture.kind === "resize") {
    ui.draft = M.resizeNode(pageNow(), gesture.id, gesture.box.w + dx, gesture.box.h + dy, { grid: grid() });
    renderCanvas();
  } else if (gesture.kind === "connect") {
    ui.wire = { from: { x: gesture.box.x + gesture.box.w / 2, y: gesture.box.y + gesture.box.h / 2 }, to: point };
    drawOverlay();
  }
});
function endGesture(event) {
  const gesture = ui.gesture;
  ui.gesture = null;
  host.classList.remove("is-panning");
  if (host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId);
  if (!gesture) return;
  if (gesture.kind === "pan") {
    if (!gesture.moved && (ui.selection.size || ui.edge !== null)) {
      ui.selection.clear();
      ui.edge = null;
      renderAll();
    }
  } else if (gesture.kind === "connect") {
    ui.wire = null;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const targetEl = under && under.closest("[data-node]");
    const target = targetEl && stage.contains(targetEl) ? targetEl.getAttribute("data-node") : null;
    if (target && target !== gesture.id) {
      const next = M.connect(pageNow(), gesture.id, target, clone(ui.connector[1]));
      ui.selection.clear();
      ui.edge = next.edges.findIndex((edge) => edge.from === gesture.id && edge.to === target);
      commit(next);
    } else {
      drawOverlay();
    }
  } else if (ui.draft) {
    commit(ui.draft);
  }
}
host.addEventListener("pointerup", endGesture);
host.addEventListener("pointercancel", endGesture);
host.addEventListener("wheel", (event) => {
  event.preventDefault();
  zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0018)), event.clientX, event.clientY);
}, { passive: false });
host.addEventListener("dblclick", (event) => {
  if (!event.target.closest("[data-node]")) return;
  const label = $('[data-key="label"]', inspector);
  if (label) {
    label.focus();
    label.select();
  }
});

// ── Keyboard ──────────────────────────────────────────────────────────────
document.addEventListener("keydown", (event) => {
  const typing = event.target.matches && event.target.matches("input,textarea,select");
  const key = event.key;
  if (key === "Escape") {
    if (!menu.hidden) return closeMenu();
    if (typing) return event.target.blur();
    ui.selection.clear();
    ui.edge = null;
    return renderAll();
  }
  if (event.ctrlKey || event.metaKey) {
    const letter = key.toLowerCase();
    if (letter === "s") {
      event.preventDefault();
      return exporters.json();
    }
    if (typing) return;
    if (letter === "z") {
      event.preventDefault();
      return event.shiftKey ? actions.redo() : actions.undo();
    }
    if (letter === "y") {
      event.preventDefault();
      return actions.redo();
    }
    if (letter === "d") {
      event.preventDefault();
      return duplicateSelection();
    }
    if (letter === "a") {
      event.preventDefault();
      selectOnly((pageNow().nodes || []).map((node) => node.id));
      return renderAll();
    }
    return;
  }
  if (typing || event.altKey) return;
  if (key === "Delete" || key === "Backspace") {
    event.preventDefault();
    return removeSelection();
  }
  if (key.startsWith("Arrow") && ui.selection.size) {
    event.preventDefault();
    const stepSize = (event.shiftKey ? 5 : 1) * M.GRID;
    const dx = key === "ArrowLeft" ? -stepSize : key === "ArrowRight" ? stepSize : 0;
    const dy = key === "ArrowUp" ? -stepSize : key === "ArrowDown" ? stepSize : 0;
    return commit(M.moveNodes(pageNow(), [...ui.selection], dx, dy, { grid: 1 }));
  }
  if (key === "+" || key === "=") return zoomAt(1.25);
  if (key === "-") return zoomAt(0.8);
  if (key === "0") return fit();
  if (key === "p" || key === "P") return play();
  if (key === "i" || key === "I") return pickImage("add");
});

// ── Start ─────────────────────────────────────────────────────────────────
for (const slot of $$("[data-icon]")) slot.innerHTML = icon(slot.dataset.icon);
const iconList = el("datalist");
iconList.id = "ed-icons";
for (const name of iconNames) {
  const option = el("option");
  option.value = name;
  iconList.append(option);
}
document.body.append(iconList);
const switcher = $("[data-languages]");
for (const [code, short, long] of languages) {
  const button = el("button", "ed-lang__btn", short);
  button.type = "button";
  button.dataset.lang = code;
  button.title = long;
  button.setAttribute("aria-label", long);
  switcher.append(button);
}
applyLanguage();
fit();
let resizeTimer = 0;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const k = ui.k || scale();
    const size = stageSize();
    applyView({ x: ui.view.x, y: ui.view.y, w: size.w / k, h: size.h / k });
  }, 80);
});
if (!load()) openExample(EXAMPLES[0]);
document.documentElement.setAttribute("data-editor", "ready");
