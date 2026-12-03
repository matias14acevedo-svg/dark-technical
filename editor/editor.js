// Dark Technical — reference editor.
//
// A thin interface over three pure modules: the renderer draws the canvas from
// the specification, `src/editor/model.js` changes the specification, and
// `validateSpec` reports on it. The editor itself only keeps view state:
// selection, camera, and the gesture in progress.
import { renderDiagram } from "../src/generator/render.js";
import { renderInteractive, slugify } from "../src/generator/interactive.js";
import { validateSpec, nodeTypes, edgePorts } from "../src/generator/validate.js";
import { layoutTree } from "../src/generator/layout.js";
import { iconInline, iconNames } from "../src/svg/icons.js";
import { arrowheadShapes, connectorMotions } from "../src/svg/components.js";
import { shapeCatalog } from "../src/svg/shapes.js";
import { fontFaceRule, getFont } from "../src/svg/fonts.js";
import * as M from "../src/editor/model.js";

const STORAGE = "dark-technical-editor:spec";
const SVG_NS = "http://www.w3.org/2000/svg";
const EXAMPLES = [
  ["org-chart-interactive.json", "Interactive organization"],
  ["org-chart-advanced.json", "Technology organization"],
  ["flowchart-shapes.json", "Access request flow"],
  ["architecture-advanced.json", "Platform architecture"],
  ["er-diagram.json", "Entity relationships"],
  ["terminal-windows.json", "Terminal windows"],
];
const PALETTE = [
  ["Basic", ["rect", "decision", "event", "database", "hexagon"]],
  ["Cards", ["person", "service", "metric", "entity", "table"]],
  ["Flow", shapeCatalog.filter((shape) => shape.family === "flow").map((shape) => shape.id)],
  ["System", shapeCatalog.filter((shape) => shape.family === "system").map((shape) => shape.id)],
  ["Notes and people", shapeCatalog.filter((shape) => ["annotation", "people"].includes(shape.family)).map((shape) => shape.id)],
  ["Windows", ["window", "terminal"]],
];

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

const host = $(".ed-canvas");
const stage = $(".ed-stage");
const inspector = $(".ed-inspector");
const menu = $(".ed-menu");

function load() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE));
    if (saved && Array.isArray(saved.nodes)) return saved;
  } catch (error) {
    // A broken or blocked store only means starting from the example.
  }
  return null;
}

const history = M.createHistory(load() || M.emptySpec());
const ui = {
  selection: new Set(),
  edge: null,
  view: null,
  snap: true,
  slide: null,
  draft: null,
  gesture: null,
  wire: null,
  added: 0,
};
const current = () => ui.draft || history.current();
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
  toast.timer = window.setTimeout(() => { note.hidden = true; }, 2000);
}

function commit(next) {
  ui.draft = null;
  history.push(next);
  try {
    window.localStorage.setItem(STORAGE, JSON.stringify(history.current()));
  } catch (error) {
    // Saving is a convenience; the editor works without it.
  }
  const ids = new Set((history.current().nodes || []).map((node) => node.id));
  for (const id of [...ui.selection]) if (!ids.has(id)) ui.selection.delete(id);
  if (ui.edge !== null && !(history.current().edges || [])[ui.edge]) ui.edge = null;
  renderAll();
}
function replace(spec) {
  history.reset(spec);
  ui.selection.clear();
  ui.edge = null;
  ui.slide = null;
  commit(spec);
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
  stage.innerHTML = renderDiagram(M.staticSpec(spec), { interactive: true });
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

// ── Inspector ─────────────────────────────────────────────────────────────
const terminalText = (lines) => (lines || []).map((line) => (typeof line === "string" ? line : line.command !== undefined ? `$ ${line.command}` : line.banner !== undefined ? `# ${line.banner}` : line.text || "")).join("\n");
function parseTerminal(text) {
  return String(text || "").split(/\r?\n/).filter((line) => line.length).map((line) => {
    if (line.startsWith("$ ")) return { command: line.slice(2) };
    if (line.startsWith("# ")) return { banner: line.slice(2) };
    return line;
  });
}

function inspectorModel() {
  const spec = current();
  if (ui.edge !== null && (spec.edges || [])[ui.edge]) {
    const edge = spec.edges[ui.edge];
    const arrow = edge.arrow === false ? "none" : typeof edge.arrow === "string" ? edge.arrow : "";
    return {
      scope: "edge",
      id: String(ui.edge),
      heading: "Connection",
      hint: `${(nodeById(edge.from) || {}).label || edge.from} → ${(nodeById(edge.to) || {}).label || edge.to}`,
      fields: [
        ["Label", "label", edge.label || ""],
        ["Details on hover", "info", edge.info || "", { type: "textarea" }],
        ["Arrowhead", "arrow", arrow, { type: "select", options: [["", "Triangle (default)"], ["none", "None"], ...arrowheadShapes.filter((shape) => shape !== "triangle").map((shape) => [shape, shape])] }],
        ["Motion", "animate", edge.animate || "", { type: "select", options: [["", "None"], ...connectorMotions.map((motion) => [motion.id, motion.label])] }],
        ["From side", "fromPort", edge.fromPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port]), half: true }],
        ["To side", "toPort", edge.toPort || "auto", { type: "select", options: edgePorts.map((port) => [port, port]), half: true }],
        ["Dashed line", "dashed", Boolean(edge.dashed), { type: "checkbox" }],
        ["Accent (active path)", "accent", Boolean(edge.accent), { type: "checkbox" }],
      ],
      actions: [["delete", "trash", "Delete connection"]],
    };
  }
  if (ui.selection.size === 1) {
    const node = nodeById([...ui.selection][0]);
    const type = node.type || "rect";
    const fields = [
      ["Label", "label", node.label || ""],
      ["Subtitle", "subtitle", node.subtitle || ""],
      ["Type", "type", type, { type: "select", options: nodeTypes.map((item) => [item, item]) }],
      ["Icon", "icon", node.icon || "", { list: "ed-icons" }],
      ["Accent", "accent", Boolean(node.accent), { type: "checkbox" }],
    ];
    if (type === "service") fields.splice(2, 0, ["Technology", "technology", node.technology || ""]);
    if (type === "window" || type === "terminal") fields.push(["System", "os", node.os || "macos", { type: "select", options: [["macos", "macOS"], ["windows", "Windows"]] }]);
    if (type === "terminal") {
      fields.push(["Lines — “$ ” command, “# ” banner", "lines", terminalText(node.lines), { type: "textarea", kind: "terminal" }]);
      fields.push(["Type the commands", "typing", Boolean(node.typing), { type: "checkbox" }]);
    }
    if (type === "table") fields.push(["Rows — Key: value", "rows", M.formatDetails(node.rows), { type: "textarea", kind: "details" }]);
    fields.push(
      ["rule"],
      ["Details on hover", "info", node.info || "", { type: "textarea" }],
      ["Facts — Key: value", "details", M.formatDetails(node.details), { type: "textarea", kind: "details" }],
      ["Link", "href", node.href || "", { placeholder: "https://" }],
      ["rule"],
      ["X", "x", number(node.x, 0), { type: "number", half: true }],
      ["Y", "y", number(node.y, 0), { type: "number", half: true }],
      ["Width", "width", boxOf(node).w, { type: "number", half: true, min: 24 }],
      ["Height", "height", boxOf(node).h, { type: "number", half: true, min: 24 }],
      ["Id", "id", node.id],
    );
    return {
      scope: "node",
      id: node.id,
      heading: "Node",
      hint: "",
      fields,
      actions: [["report", "org-chart", "Add a direct report"], ["duplicate", "copy", "Duplicate"], ["delete", "trash", "Delete"]],
    };
  }
  if (ui.selection.size > 1) {
    return {
      scope: "many",
      id: [...ui.selection].join(","),
      heading: `${ui.selection.size} nodes`,
      hint: "Drag to move them together. Arrow keys nudge by one grid step.",
      fields: [],
      actions: [["slide", "list", "New slide from selection"], ["duplicate", "copy", "Duplicate"], ["delete", "trash", "Delete"]],
    };
  }
  const presentation = spec.presentation || {};
  return {
    scope: "diagram",
    id: "diagram",
    heading: "Diagram",
    hint: "Select a node or a connection to edit it. Add shapes from the library on the left.",
    fields: [
      ["Title", "title", spec.title || ""],
      ["Description", "description", spec.description || "", { type: "textarea" }],
      ["Width", "width", number(spec.width, 1100), { type: "number", half: true, min: 200 }],
      ["Height", "height", number(spec.height, 680), { type: "number", half: true, min: 200 }],
      ["Interface language", "lang", spec.lang || "en", { type: "select", options: [["en", "English"], ["es", "Español"]] }],
      ["rule"],
      ["Build animation", "motion", Boolean(spec.motion), { type: "checkbox" }],
      ["Reveal nodes slide by slide", "progressive", Boolean(presentation.progressive), { type: "checkbox" }],
      ["Loop the presentation", "loop", Boolean(presentation.loop), { type: "checkbox" }],
      ["Autoplay, seconds per slide (0 = off)", "autoplay", number(presentation.autoplay, 0), { type: "number", min: 0 }],
    ],
    actions: [],
  };
}

function control(label, key, value, options = {}) {
  const type = options.type || "text";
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
    for (const [optionValue, optionLabel] of options.options) {
      const option = el("option", null, optionLabel);
      option.value = optionValue;
      input.append(option);
    }
  } else if (type === "textarea") {
    input = el("textarea", "ed-input");
    input.spellcheck = false;
  } else {
    input = el("input", "ed-input");
    input.type = type;
    input.spellcheck = false;
    if (options.list) input.setAttribute("list", options.list);
    if (options.placeholder) input.placeholder = options.placeholder;
    if (options.min !== undefined) input.min = String(options.min);
  }
  input.value = String(value ?? "");
  input.dataset.key = key;
  if (options.kind) input.dataset.kind = options.kind;
  wrap.append(input);
  return wrap;
}

function renderInspector() {
  const model = inspectorModel();
  const signature = `${model.scope}:${model.id}:${model.fields.map((field) => field[1] || "-").join(",")}`;
  if (inspector.dataset.signature === signature) {
    // Same subject: refresh the values without rebuilding, so focus survives.
    for (const [, key, value, options = {}] of model.fields) {
      const input = key && $(`[data-key="${key}"]`, inspector);
      if (!input || input === document.activeElement) continue;
      if (options.type === "checkbox") input.checked = Boolean(value);
      else input.value = String(value ?? "");
    }
    return;
  }
  inspector.dataset.signature = signature;
  inspector.dataset.scope = model.scope;
  inspector.replaceChildren(el("span", "ed-eyebrow", "Properties"), el("h2", "ed-heading", model.heading));
  if (model.hint) inspector.append(el("p", "ed-hint", model.hint));
  let row = null;
  for (const [label, key, value, options = {}] of model.fields) {
    if (label === "rule") {
      row = null;
      inspector.append(el("hr", "ed-rule"));
      continue;
    }
    const field = control(label, key, value, options);
    if (options.half) {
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
    const actions = el("div", "ed-actions");
    for (const [action, iconName, label] of model.actions) {
      const button = el("button", "ed-btn ed-btn--text ed-btn--wide");
      button.type = "button";
      button.dataset.act = action;
      button.innerHTML = icon(iconName, 14);
      button.append(el("span", null, label));
      actions.append(button);
    }
    inspector.append(actions);
  }
}

inspector.addEventListener("change", (event) => {
  const input = event.target;
  const key = input.dataset.key;
  if (!key) return;
  const spec = history.current();
  const scope = inspector.dataset.scope;
  let value = input.type === "checkbox" ? input.checked : input.value;
  if (input.type === "number") value = number(value, 0);
  if (input.dataset.kind === "details") value = M.parseDetails(value);
  if (input.dataset.kind === "terminal") value = parseTerminal(value);
  if (typeof value === "string") value = value.trim();

  if (scope === "node") {
    const id = [...ui.selection][0];
    if (key === "icon" && value && !iconNames.includes(value)) return toast(`Unknown icon: ${value}`);
    if (key === "href" && value && !/^(https?:|mailto:|#)/i.test(value)) return toast("Links must start with https://, mailto: or #");
    if (key === "id") {
      if (!value || (spec.nodes || []).some((node) => node.id === value && node.id !== id)) return toast("That id is empty or already in use");
      ui.selection = new Set([value]);
    }
    if (key === "type") {
      const defaults = M.nodeDefaults[value] || M.nodeDefaults.rect;
      return commit(M.updateNode(spec, id, { type: value === "rect" ? undefined : value, width: defaults.width, height: defaults.height, ...(defaults.lines ? { lines: defaults.lines } : {}), ...(defaults.rows ? { rows: defaults.rows } : {}), ...(defaults.fields ? { fields: defaults.fields } : {}) }));
    }
    if ((key === "accent" || key === "typing") && !value) value = undefined;
    return commit(M.updateNode(spec, id, { [key]: value }));
  }
  if (scope === "edge") {
    if (key === "arrow") value = value === "none" ? false : value || undefined;
    if (key === "fromPort" || key === "toPort") value = value === "auto" ? undefined : value;
    if ((key === "dashed" || key === "accent") && !value) value = undefined;
    const next = M.updateEdge(spec, ui.edge, { [key]: value });
    if (key === "arrow" && value === false) next.edges[ui.edge].arrow = false;
    return commit(next);
  }
  if (scope === "diagram") {
    const next = JSON.parse(JSON.stringify(spec));
    if (["progressive", "loop", "autoplay"].includes(key)) {
      const presentation = { ...(next.presentation || {}) };
      if (key === "autoplay") {
        if (value >= 2) presentation.autoplay = value;
        else delete presentation.autoplay;
      } else if (value) presentation[key] = true;
      else delete presentation[key];
      if (Object.keys(presentation).length) next.presentation = presentation;
      else delete next.presentation;
    } else if (key === "motion") {
      if (value) next.motion = "build";
      else delete next.motion;
    } else if (key === "width" || key === "height") {
      next[key] = Math.max(200, value);
    } else if (key === "title") {
      next.title = value || "Untitled diagram";
    } else if (value === "" || (key === "lang" && value === "en")) {
      delete next[key];
    } else {
      next[key] = value;
    }
    commit(next);
    if (key === "width" || key === "height") fit();
  }
});

// ── Library: shapes and slides ────────────────────────────────────────────
function thumbnail(type) {
  const node = M.createNode({ nodes: [] }, type, { x: 0, y: 0 }, { grid: 1 });
  node.x = 6;
  node.y = 6;
  return renderDiagram({ title: type, width: node.width + 12, height: node.height + 12, nodes: [node] }).replace(/<rect width="100%" height="100%"[^>]*\/>/, "");
}
function renderShapes() {
  const pane = $('[data-pane="shapes"]');
  pane.replaceChildren();
  for (const [title, types] of PALETTE) {
    const group = el("section", "ed-group");
    group.append(el("span", "ed-label", title));
    const grid = el("div", "ed-shapes");
    for (const type of types) {
      const button = el("button", "ed-shape");
      button.type = "button";
      button.dataset.add = type;
      button.title = `Add ${type}`;
      const art = el("span", "ed-shape__art");
      art.innerHTML = thumbnail(type);
      const svg = art.firstElementChild;
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      svg.setAttribute("aria-hidden", "true");
      button.append(art, el("span", "ed-shape__name", type.replace(/-/g, " ")));
      grid.append(button);
    }
    group.append(grid);
    pane.append(group);
  }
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
  add.append(el("span", null, ui.selection.size ? "New slide from selection" : "New slide"));
  pane.append(add);
  pane.append(el("p", "ed-hint", slides.length
    ? "Each slide frames its focus nodes and dims the rest. A slide without focus shows the whole diagram."
    : "Without slides, the interactive page builds a tour level by level. Select nodes and add a slide to write your own."));
  pane.firstElementChild.style.marginBottom = "12px";
  slides.forEach((slide, index) => {
    const card = el("div", "ed-slide");
    const open = ui.slide === index;
    card.classList.toggle("is-open", open);
    const head = el("button", "ed-slide__head");
    head.type = "button";
    head.dataset.slide = String(index);
    head.setAttribute("aria-expanded", String(open));
    head.append(el("span", "ed-slide__num", String(index + 1).padStart(2, "0")), el("span", "ed-slide__title", slide.title || "Untitled"), el("span", "ed-slide__count", `${(slide.focus || []).length}`));
    card.append(head);
    if (open) {
      const body = el("div", "ed-slide__body");
      const title = control("Title", "title", slide.title || "");
      const notes = control("Notes", "notes", slide.notes || "", { type: "textarea" });
      const tools = el("div", "ed-mini");
      for (const [action, iconName, label] of [["slide-focus", "target", "Use the selection as focus"], ["slide-select", "eye", "Select the focus nodes"], ["slide-up", "arrow-up", "Move up"], ["slide-down", "arrow-down", "Move down"], ["slide-delete", "trash", "Delete slide"]]) {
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
  if (key && ui.slide !== null) commit(M.updateSlide(history.current(), ui.slide, { [key]: event.target.value }));
});

// ── Status ────────────────────────────────────────────────────────────────
function renderStatus() {
  const spec = current();
  const result = validateSpec(spec);
  const state = $(".ed-status__state");
  state.classList.toggle("is-invalid", !result.ok);
  $("[data-status]").textContent = result.ok ? "Valid specification" : `${result.errors.length} problem${result.errors.length === 1 ? "" : "s"}`;
  state.dataset.errors = JSON.stringify(result.errors);
  const nodes = (spec.nodes || []).length;
  const edges = (spec.edges || []).length;
  $("[data-selection]").textContent = ui.edge !== null ? "1 connection selected" : ui.selection.size ? `${ui.selection.size} selected` : `${nodes} nodes · ${edges} connections`;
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
  const result = validateSpec(history.current());
  if (!result.ok) toast(`Fix ${result.errors.length} problem${result.errors.length === 1 ? "" : "s"} before exporting`);
  return result.ok;
}
const exporters = {
  json() {
    download(`${slugify(history.current().title)}.json`, `${JSON.stringify(history.current(), null, 2)}\n`, "application/json");
  },
  async svg() {
    if (!guard()) return;
    const spec = history.current();
    download(`${slugify(spec.title)}.svg`, renderDiagram(spec, { fontFace: await fontCss(renderDiagram(spec)) }), "image/svg+xml");
  },
  async png() {
    if (!guard()) return;
    const spec = M.staticSpec(history.current());
    const width = number(spec.width, 1100);
    const height = number(spec.height, 680);
    let factor = 3;
    while (factor > 1 && width * factor * height * factor > 16e6) factor -= 1;
    const markup = renderDiagram(spec, { fontFace: await fontCss(renderDiagram(spec)) })
      .replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${width * factor}" height="${height * factor}"`);
    const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = el("canvas");
      canvas.width = width * factor;
      canvas.height = height * factor;
      canvas.getContext("2d").drawImage(image, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => blob && download(`${slugify(spec.title)}.png`, blob));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      toast("The image could not be drawn");
    };
    image.src = url;
  },
  async html() {
    if (!guard()) return;
    const spec = history.current();
    download(`${slugify(spec.title)}.html`, renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)) }), "text/html");
  },
};
async function preview() {
  if (!guard()) return;
  const spec = history.current();
  const page = renderInteractive(spec, { fontFace: await fontCss(renderDiagram(spec)) });
  const url = URL.createObjectURL(new Blob([page], { type: "text/html" }));
  if (!window.open(url, "_blank")) toast("Allow pop-ups to open the preview");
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

// ── Actions ───────────────────────────────────────────────────────────────
function selectOnly(ids) {
  ui.selection = new Set(ids);
  ui.edge = null;
}
function removeSelection() {
  if (ui.edge !== null) {
    const index = ui.edge;
    ui.edge = null;
    return commit(M.removeEdge(history.current(), index));
  }
  if (!ui.selection.size) return;
  const ids = [...ui.selection];
  ui.selection.clear();
  commit(M.removeNodes(history.current(), ids));
}
function duplicateSelection() {
  if (!ui.selection.size) return;
  const result = M.duplicateNodes(history.current(), [...ui.selection]);
  selectOnly(result.ids);
  commit(result.spec);
}
const actions = {
  undo() {
    history.undo();
    commit(history.current());
  },
  redo() {
    history.redo();
    commit(history.current());
  },
  "zoom-in": () => zoomAt(1.25),
  "zoom-out": () => zoomAt(0.8),
  fit,
  snap() {
    ui.snap = !ui.snap;
    renderStatus();
  },
  tidy() {
    const next = layoutTree(history.current());
    if (JSON.stringify(next) === JSON.stringify(history.current())) return toast("Connect the nodes as a hierarchy first");
    commit(next);
    fit();
  },
  open: (button) => openMenu(button, (target) => {
    target.append(item("FILE", "Open a JSON file…", { open: "file" }), item("NEW", "Empty diagram", { open: "new" }), el("p", "ed-menu__label", "Examples"));
    for (const [file, label] of EXAMPLES) target.append(item("JSON", label, { open: file }));
  }),
  export: (button) => openMenu(button, (target) => {
    target.append(
      item("HTML", "Interactive page with slides", { export: "html" }),
      item("SVG", "Vector, with its animations", { export: "svg" }),
      item("PNG", "Still image, high resolution", { export: "png" }),
      item("JSON", "Editable specification", { export: "json" }),
    );
  }),
  problems: (button) => openMenu(button, (target) => {
    const errors = JSON.parse(button.dataset.errors || "[]");
    if (!errors.length) return target.append(el("p", "ed-problem", "No problems. The specification is valid."));
    for (const error of errors) target.append(el("p", "ed-problem", error));
  }, "status"),
  preview,
  delete: removeSelection,
  duplicate: duplicateSelection,
  report() {
    const result = M.addReport(history.current(), [...ui.selection][0]);
    if (!result.id) return;
    selectOnly([result.id]);
    commit(result.spec);
  },
  slide() {
    const focus = [...ui.selection];
    const next = M.addSlide(history.current(), { focus, title: focus.length === 1 ? nodeById(focus[0]).label : undefined });
    ui.slide = next.slides.length - 1;
    setTab("slides");
    commit(next);
  },
  "slide-focus": () => commit(M.updateSlide(history.current(), ui.slide, { focus: [...ui.selection] })),
  "slide-select"() {
    selectOnly(((history.current().slides || [])[ui.slide] || {}).focus || []);
    renderAll();
  },
  "slide-up"() {
    if (ui.slide === 0) return;
    const next = M.moveSlide(history.current(), ui.slide, -1);
    ui.slide -= 1;
    commit(next);
  },
  "slide-down"() {
    if (ui.slide >= (history.current().slides || []).length - 1) return;
    const next = M.moveSlide(history.current(), ui.slide, 1);
    ui.slide += 1;
    commit(next);
  },
  "slide-delete"() {
    const next = M.removeSlide(history.current(), ui.slide);
    ui.slide = null;
    commit(next);
  },
};

function setTab(name) {
  for (const tab of $$(".ed-tab")) tab.setAttribute("aria-selected", String(tab.dataset.tab === name));
  for (const pane of $$(".ed-pane")) pane.hidden = pane.dataset.pane !== name;
  if (name !== "slides" && ui.slide !== null) {
    ui.slide = null;
    drawOverlay();
  }
}

async function openExample(file) {
  try {
    const response = await fetch(`../examples/${file}`);
    if (!response.ok) throw new Error(String(response.status));
    const spec = await response.json();
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast("The example could not be loaded");
  }
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-act],[data-add],[data-tab],[data-slide],[data-open],[data-export]");
  if (!target) {
    if (!event.target.closest(".ed-menu")) closeMenu();
    return;
  }
  if (target.dataset.act) return actions[target.dataset.act](target);
  closeMenu();
  if (target.dataset.tab) return setTab(target.dataset.tab);
  if (target.dataset.export) return exporters[target.dataset.export]();
  if (target.dataset.open) {
    if (target.dataset.open === "file") return $("[data-file]").click();
    if (target.dataset.open === "new") return replace(M.emptySpec());
    return openExample(target.dataset.open);
  }
  if (target.dataset.slide) {
    const index = Number(target.dataset.slide);
    ui.slide = ui.slide === index ? null : index;
    $('[data-pane="slides"]').dataset.count = "";
    renderSlides();
    return drawOverlay();
  }
  if (target.dataset.add) {
    const size = stageSize();
    const centre = toDiagram(size.left + size.w / 2, size.top + size.h / 2);
    const offset = (ui.added % 6) * 24;
    ui.added += 1;
    const result = M.addNode(history.current(), target.dataset.add, { x: centre.x + offset, y: centre.y + offset }, { grid: grid() });
    selectOnly([result.id]);
    commit(result.spec);
  }
});

$("[data-file]").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    const spec = JSON.parse(await file.text());
    if (!spec || !Array.isArray(spec.nodes)) throw new Error("nodes");
    delete spec.$schema;
    replace(spec);
  } catch (error) {
    toast("That file is not a diagram specification");
  }
});
$("[data-field=title]").addEventListener("change", (event) => {
  commit({ ...JSON.parse(JSON.stringify(history.current())), title: event.target.value.trim() || "Untitled diagram" });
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
  $("[data-cursor]").textContent = `${Math.round(point.x)}, ${Math.round(point.y)} · grid ${grid()} px`;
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
    ui.draft = M.moveNodes(history.current(), [...ui.selection], dx, dy, { grid: grid() });
    renderCanvas();
  } else if (gesture.kind === "resize") {
    ui.draft = M.resizeNode(history.current(), gesture.id, gesture.box.w + dx, gesture.box.h + dy, { grid: grid() });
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
      const next = M.connect(history.current(), gesture.id, target);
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
      selectOnly((history.current().nodes || []).map((node) => node.id));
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
    return commit(M.moveNodes(history.current(), [...ui.selection], dx, dy, { grid: 1 }));
  }
  if (key === "+" || key === "=") return zoomAt(1.25);
  if (key === "-") return zoomAt(0.8);
  if (key === "0") return fit();
});

// ── Start ─────────────────────────────────────────────────────────────────
for (const slot of $$("[data-icon]")) slot.innerHTML = icon(slot.dataset.icon);
const icons = el("datalist");
icons.id = "ed-icons";
for (const name of iconNames) {
  const option = el("option");
  option.value = name;
  icons.append(option);
}
document.body.append(icons);
renderShapes();
renderAll();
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
if (!load()) openExample(EXAMPLES[0][0]);
document.documentElement.setAttribute("data-editor", "ready");
