// Editing operations for diagram specifications.
//
// Every function takes a specification and returns a new one; nothing is
// mutated, so an editor can keep each result in an undo history. The module
// has no DOM and no dependencies: it runs in Node for tests and in the browser
// for the editor.
import { nodeTypes } from "../generator/validate.js";
import { shapeIds } from "../svg/shapes.js";
import { geometryIds } from "../svg/geometry.js";
import { illustrationRegistry } from "../svg/illustrations.js";
import { flattenSingle, isPaged, pageCount, pageName, pageSpec, setPageSpec, toPaged } from "../generator/pages.js";

export const GRID = 8;
export const snap = (value, grid = GRID) => (grid > 0 ? Math.round(value / grid) * grid : Math.round(value));

const clone = (value) => JSON.parse(JSON.stringify(value));
const list = (value) => (Array.isArray(value) ? value : []);

/** Default size and starter content for each node type. */
export const nodeDefaults = {
  rect: { width: 184, height: 64 },
  decision: { width: 152, height: 96 },
  event: { width: 72, height: 72 },
  database: { width: 184, height: 96 },
  hexagon: { width: 176, height: 88 },
  service: { width: 224, height: 80, technology: "Technology", icon: "box" },
  person: { width: 240, height: 88, subtitle: "Role" },
  metric: { width: 200, height: 96, subtitle: "Metric" },
  entity: { width: 264, height: 152, fields: [{ name: "id", type: "uuid", key: "PK" }, { name: "name", type: "text" }] },
  table: { width: 280, height: 118, rows: [["Key", "Value"], ["Key", "Value"], ["Key", "Value"]] },
  window: { width: 424, height: 264, os: "macos" },
  terminal: { width: 480, height: 216, os: "macos", lines: [{ command: "command" }, "output"] },
  actor: { width: 80, height: 112 },
  bracket: { width: 24, height: 120 },
  note: { width: 184, height: 88 },
  callout: { width: 184, height: 80 },
  cloud: { width: 200, height: 112 },
  "multi-document": { width: 184, height: 80 },
  document: { width: 184, height: 72 },
  merge: { width: 120, height: 80 },
  octagon: { width: 120, height: 88 },
  "block-arrow": { width: 168, height: 64 },
  text: { width: 480, height: 48, size: 28, weight: 600, font: "display" },
  icon: { width: 64, height: 64, icon: "sparkles" },
  image: { width: 240, height: 160 },
  illustration: { width: 200, height: 152, art: "monitor" },
  chart: { width: 320, height: 200, chart: "bar", values: [4, 7, 5, 9, 12], labels: ["1", "2", "3", "4", "5"] },
  "data-table": { width: 360, height: 136, columns: ["Item", "Value", "Owner"], data: [["Item", "42", "Team"], ["Item", "18", "Team"], ["Item", "7", "Team"]] },
  matrix: { width: 400, height: 136, columns: ["Capability", "Option A", "Option B"], data: [["Capability", "yes", "partial"], ["Capability", "no", "yes"], ["Capability", "yes", "yes"]], highlight: 1 },
  raci: { width: 440, height: 136, columns: ["Activity", "Lead", "Team", "Sponsor"], data: [["Plan", "A", "R", "C"], ["Build", "I", "A", "I"], ["Review", "C", "R", "A"]] },
  roster: { width: 440, height: 106, people: [{ name: "First Last", role: "Role", team: "Team", status: "active", lead: true }, { name: "First Last", role: "Role", team: "Team" }] },
  ellipse: { width: 184, height: 104 },
  circle: { width: 104, height: 104 },
  square: { width: 104, height: 104 },
  triangle: { width: 136, height: 112 },
  "right-triangle": { width: 136, height: 112 },
  diamond: { width: 136, height: 104 },
  pentagon: { width: 120, height: 112 },
  star: { width: 120, height: 112 },
  cross: { width: 104, height: 104 },
  ring: { width: 112, height: 112 },
  semicircle: { width: 160, height: 88 },
  "line-arrow": { width: 200, height: 40, direction: "right" },
};
for (const id of [...shapeIds, ...geometryIds]) if (!nodeDefaults[id]) nodeDefaults[id] = { width: 184, height: 72 };

/**
 * Library presets: a node type with starting values. The editor shows each as
 * one button; `addNode(spec, preset.type, at, { patch: preset.patch })` adds it.
 */
export const presets = {
  "text-heading": { type: "text", label: "Headline", patch: { size: 44, weight: 700, font: "display", width: 720, height: 56 } },
  "text-subheading": { type: "text", label: "Subheading", patch: { size: 22, weight: 600, font: "sans", width: 480, height: 32, color: "lineStrong" } },
  "text-paragraph": { type: "text", label: "A short paragraph explains the idea in one or two sentences. Select words to colour them.", patch: { size: 15, weight: 400, font: "body", width: 400, height: 64, lineHeight: 1.5 } },
  "text-eyebrow": { type: "text", label: "Section label", patch: { size: 11, weight: 500, font: "mono", uppercase: true, tracking: 0.16, color: "accent", width: 240, height: 24 } },
  "text-animated": { type: "text", label: "Words appear one by one", patch: { size: 36, weight: 700, font: "display", width: 680, height: 48, marks: [{ unit: "word", index: 1, color: "accent" }], textMotion: { by: "word", effect: "rise" } } },
  "text-typewriter": { type: "text", label: "Typed letter by letter", patch: { size: 20, weight: 500, font: "mono", width: 420, height: 28, color: "lineStrong", textMotion: { by: "letter", effect: "type" } } },
  "chart-bar": { type: "chart", patch: { chart: "bar" } },
  "chart-line": { type: "chart", patch: { chart: "line", values: [[3, 5, 4, 7, 8], [2, 3, 3, 4, 6]] } },
  "chart-area": { type: "chart", patch: { chart: "area", values: [[2, 4, 3, 6, 7]] } },
  "chart-donut": { type: "chart", patch: { chart: "donut", values: [50, 30, 20], labels: ["A", "B", "C"], center: "100%" } },
  "chart-progress": { type: "chart", patch: { chart: "progress", values: [72, 45], labels: ["Done", "Review"], height: 152 } },
};

const labels = {
  rect: "Step", decision: "Decision?", event: "Start", database: "Database", hexagon: "External",
  service: "Service", person: "Name", metric: "42", entity: "ENTITY", table: "Sheet",
  window: "Window", terminal: "Terminal", text: "Write your message", icon: "Icon", image: "Image", illustration: "Illustration", chart: "Chart",
  "data-table": "Data", matrix: "Comparison", raci: "Responsibilities", roster: "Team", "line-arrow": "Flow",
};
const labelFor = (type) => labels[type] || type.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase());

/** Starting values of an illustration: its art, sized to its proportions (longest side 200 px). */
export function illustrationPatch(name) {
  const entry = illustrationRegistry[name] || illustrationRegistry.monitor;
  const art = illustrationRegistry[name] ? name : "monitor";
  const long = 200;
  const short = (value) => Math.max(48, Math.round((long * value) / GRID) * GRID);
  return entry.w >= entry.h
    ? { art, width: long, height: short(entry.h / entry.w) }
    : { art, width: short(entry.w / entry.h), height: long };
}

export function emptySpec() {
  return { title: "Untitled diagram", description: "", width: 1280, height: 720, nodes: [], edges: [] };
}

/** An id that no node of the specification uses yet. */
export function uniqueId(spec, base = "node") {
  const stem = String(base).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "node";
  const used = new Set(list(spec.nodes).map((node) => node.id));
  if (!used.has(stem)) return stem;
  let index = 2;
  while (used.has(`${stem}-${index}`)) index += 1;
  return `${stem}-${index}`;
}

/**
 * A new node of `type`, centred on `at`, not yet part of any specification.
 * `label` replaces the default label (for a translated interface); `patch`
 * adds or overrides values, as library presets do.
 */
export function createNode(spec, type = "rect", at = { x: 0, y: 0 }, { grid = GRID, label = null, patch = null } = {}) {
  const kind = nodeTypes.includes(type) ? type : "rect";
  const defaults = clone(nodeDefaults[kind] || nodeDefaults.rect);
  const node = { id: uniqueId(spec, kind), label: label || labelFor(kind) || kind };
  if (kind !== "rect") node.type = kind;
  Object.assign(node, defaults, patch ? clone(patch) : {});
  node.x = snap(at.x - node.width / 2, grid);
  node.y = snap(at.y - node.height / 2, grid);
  return node;
}

export function addNode(spec, type, at, options) {
  const next = clone(spec);
  const node = createNode(next, type, at, options);
  next.nodes = [...list(next.nodes), node];
  return { spec: next, id: node.id };
}

/** Patch a node. Renaming its id also updates edges and slides. */
export function updateNode(spec, id, patch) {
  const next = clone(spec);
  const node = list(next.nodes).find((item) => item.id === id);
  if (!node) return next;
  const renamed = patch.id !== undefined && patch.id !== id;
  if (renamed && (!String(patch.id).trim() || next.nodes.some((item) => item.id === patch.id))) {
    patch = { ...patch };
    delete patch.id;
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length)) delete node[key];
    else node[key] = value;
  }
  if (!node.label) node.label = id;
  if (patch.id && patch.id !== id) {
    for (const edge of list(next.edges)) {
      if (edge.from === id) edge.from = patch.id;
      if (edge.to === id) edge.to = patch.id;
    }
    for (const slide of list(next.slides)) {
      if (Array.isArray(slide.focus)) slide.focus = slide.focus.map((item) => (item === id ? patch.id : item));
    }
  }
  return next;
}

/**
 * Change a node's type: take the new type's size, and its starting content
 * where the node has none (rows, lines, values…). Other fields are kept.
 */
export function retype(spec, id, type) {
  const kind = nodeTypes.includes(type) ? type : "rect";
  const node = list(spec.nodes).find((item) => item.id === id);
  if (!node) return clone(spec);
  const defaults = nodeDefaults[kind] || nodeDefaults.rect;
  const patch = { type: kind === "rect" ? undefined : kind, width: defaults.width, height: defaults.height };
  for (const [key, value] of Object.entries(defaults)) {
    if (key !== "width" && key !== "height" && node[key] === undefined) patch[key] = clone(value);
  }
  return updateNode(spec, id, patch);
}

// ── Rich text: colour and weight per word or sentence ────────────────────
const unitRank = { sentence: 0, match: 1, word: 2 };

/**
 * Set or clear the colour and weight of words or sentences of a text node.
 * `indexes` are word or sentence numbers (from 0). In `style`, a value of
 * null removes that property; a mark left with nothing is removed. Word marks
 * are kept after sentence marks, so a word always wins over its sentence.
 */
export function markText(spec, id, { unit = "word", indexes = [], style = {} } = {}) {
  const next = clone(spec);
  const node = list(next.nodes).find((item) => item.id === id);
  if (!node) return next;
  let marks = list(node.marks).slice();
  for (const index of indexes) {
    const at = marks.findIndex((mark) => mark.match === undefined && (mark.unit || "word") === unit && mark.index === index);
    const mark = at >= 0 ? { ...marks[at] } : { unit, index };
    for (const [key, value] of Object.entries(style)) {
      if (value === null || value === undefined || value === "") delete mark[key];
      else mark[key] = value;
    }
    const keep = mark.color !== undefined || mark.weight !== undefined;
    if (at >= 0) {
      if (keep) marks[at] = mark;
      else marks.splice(at, 1);
    } else if (keep) {
      marks.push(mark);
    }
  }
  marks = marks
    .map((mark, order) => ({ mark, order }))
    .sort((a, b) => unitRank[a.mark.match !== undefined ? "match" : a.mark.unit || "word"] - unitRank[b.mark.match !== undefined ? "match" : b.mark.unit || "word"] || a.order - b.order)
    .map(({ mark }) => mark);
  if (marks.length) node.marks = marks;
  else delete node.marks;
  return next;
}

// ── Text forms for table, people and chart data ──────────────────────────
const cells = (line) => line.split(/\t|\|/).map((part) => part.trim());

/** "Header | Header" then one row per line → { columns, data }. */
export function parseGrid(text) {
  const lines = String(text || "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return { columns: [], data: [] };
  return { columns: cells(lines[0]), data: lines.slice(1).map(cells) };
}

export function formatGrid(columns, data) {
  return [list(columns), ...list(data)].filter((row) => row.length).map((row) => list(row).map((value) => (value === true ? "yes" : value === false ? "no" : String(value ?? ""))).join(" | ")).join("\n");
}

const flags = { active: ["active", "activo", "activa"], away: ["away", "ausente"], lead: ["lead", "líder", "lider"] };

/** "Name | Role | Team | Location | active | lead", one person per line. */
export function parsePeople(text) {
  return String(text || "").split(/\r?\n/).filter((line) => line.trim()).map((line) => {
    const parts = cells(line);
    const person = { name: parts[0] || "?" };
    const fields = parts.slice(1);
    // Flags are read from the end of the line only, so a role called "Lead" stays a role.
    while (fields.length > 1) {
      const word = fields[fields.length - 1].toLowerCase();
      if (flags.active.includes(word)) person.status = "active";
      else if (flags.away.includes(word)) person.status = "away";
      else if (flags.lead.includes(word)) person.lead = true;
      else break;
      fields.pop();
    }
    ["role", "team", "location"].forEach((key, index) => {
      if (fields[index]) person[key] = fields[index];
    });
    return person;
  });
}

export function formatPeople(people) {
  return list(people).map((person) => [person.name, person.role, person.team, person.location, person.status, person.lead ? "lead" : ""]
    .filter((value) => value).join(" | ")).join("\n");
}

/**
 * Chart values typed as text: numbers separated by commas, semicolons or
 * spaces, one line per series. A single line gives a flat list.
 */
export function parseValues(text) {
  const rows = String(text || "").split(/\r?\n/)
    .map((line) => line.split(/[;,\s]+/).filter(Boolean).map(Number).filter(Number.isFinite))
    .filter((row) => row.length);
  return rows.length === 1 ? rows[0] : rows;
}

export function formatValues(values) {
  const items = list(values);
  return items.some(Array.isArray) ? items.map((row) => list(row).join(", ")).join("\n") : items.join(", ");
}

export const parseList = (text) => String(text || "").split(/[,\n]/).map((part) => part.trim()).filter(Boolean);
export const formatList = (items) => list(items).join(", ");

/** Remove nodes, their edges, and their mentions in slides. */
export function removeNodes(spec, ids) {
  const gone = new Set(ids);
  const next = clone(spec);
  next.nodes = list(next.nodes).filter((node) => !gone.has(node.id));
  next.edges = list(next.edges).filter((edge) => !gone.has(edge.from) && !gone.has(edge.to));
  for (const slide of list(next.slides)) {
    if (Array.isArray(slide.focus)) slide.focus = slide.focus.filter((id) => !gone.has(id));
  }
  return next;
}

export function moveNodes(spec, ids, dx, dy, { grid = GRID } = {}) {
  const moving = new Set(ids);
  const next = clone(spec);
  const stepX = snap(dx, grid);
  const stepY = snap(dy, grid);
  for (const node of list(next.nodes)) {
    if (!moving.has(node.id)) continue;
    node.x = (Number(node.x) || 0) + stepX;
    node.y = (Number(node.y) || 0) + stepY;
  }
  for (const edge of list(next.edges)) {
    const from = moving.has(edge.from);
    const to = moving.has(edge.to);
    if (from && to) {
      // The whole link moves: its hand-drawn route moves with it.
      if (edge.points) edge.points = edge.points.map(([x, y]) => [x + stepX, y + stepY]);
    } else if (from || to) {
      // One end moved: a hand-drawn route no longer fits, so route it again.
      delete edge.points;
      delete edge.labelPosition;
    }
  }
  return next;
}

export function resizeNode(spec, id, width, height, { grid = GRID } = {}) {
  return updateNode(spec, id, { width: Math.max(24, snap(width, grid)), height: Math.max(24, snap(height, grid)) });
}

/** Copy nodes, and the edges that run between them, with an offset. */
export function duplicateNodes(spec, ids, offset = 24) {
  let next = clone(spec);
  const map = new Map();
  for (const id of ids) {
    const source = list(spec.nodes).find((node) => node.id === id);
    if (!source) continue;
    const copy = clone(source);
    copy.id = uniqueId(next, source.id);
    copy.x = (Number(source.x) || 0) + offset;
    copy.y = (Number(source.y) || 0) + offset;
    next.nodes.push(copy);
    map.set(id, copy.id);
  }
  for (const edge of list(spec.edges)) {
    if (!map.has(edge.from) || !map.has(edge.to)) continue;
    const copy = clone(edge);
    copy.from = map.get(edge.from);
    copy.to = map.get(edge.to);
    delete copy.points;
    delete copy.labelPosition;
    next.edges = [...list(next.edges), copy];
  }
  return { spec: next, ids: [...map.values()] };
}

/** Connect two nodes. A self-link or a repeated link changes nothing. */
export function connect(spec, from, to, options = {}) {
  const next = clone(spec);
  const ids = new Set(list(next.nodes).map((node) => node.id));
  if (from === to || !ids.has(from) || !ids.has(to)) return next;
  if (list(next.edges).some((edge) => edge.from === from && edge.to === to)) return next;
  next.edges = [...list(next.edges), { from, to, ...options }];
  return next;
}

export function updateEdge(spec, index, patch) {
  const next = clone(spec);
  const edge = list(next.edges)[index];
  if (!edge) return next;
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null || value === "") delete edge[key];
    else edge[key] = value;
  }
  return next;
}

export function removeEdge(spec, index) {
  const next = clone(spec);
  next.edges = list(next.edges).filter((_, edgeIndex) => edgeIndex !== index);
  return next;
}

/**
 * Add a direct report under a node: a card of the same kind below the parent
 * and a reporting line without arrowheads, as org charts use.
 */
export function addReport(spec, parentId, { gapY = 96, gapX = 32 } = {}) {
  const parent = list(spec.nodes).find((node) => node.id === parentId);
  if (!parent) return { spec: clone(spec), id: null };
  const siblings = list(spec.edges).filter((edge) => edge.from === parentId).map((edge) => list(spec.nodes).find((node) => node.id === edge.to)).filter(Boolean);
  const width = Number(parent.width) || 184;
  const height = Number(parent.height) || 64;
  const right = siblings.length ? Math.max(...siblings.map((node) => (Number(node.x) || 0) + (Number(node.width) || 184))) + gapX : Number(parent.x) || 0;
  let next = clone(spec);
  const child = { id: uniqueId(next, "report"), label: "New role", width, height, x: snap(right), y: snap((Number(parent.y) || 0) + height + gapY) };
  if (parent.type && ["person", "service", "rect"].includes(parent.type)) child.type = parent.type;
  if (child.type === "person") child.subtitle = "Role";
  next.nodes.push(child);
  next = connect(next, parentId, child.id, { fromPort: "bottom", toPort: "top", arrow: false });
  return { spec: next, id: child.id };
}

// ── Slides ────────────────────────────────────────────────────────────────
export function addSlide(spec, slide = {}) {
  const next = clone(spec);
  const slides = list(next.slides);
  next.slides = [...slides, { title: slide.title || `Slide ${slides.length + 1}`, notes: slide.notes || "", focus: list(slide.focus) }];
  return next;
}

export function updateSlide(spec, index, patch) {
  const next = clone(spec);
  const slide = list(next.slides)[index];
  if (slide) Object.assign(slide, patch);
  return next;
}

export function removeSlide(spec, index) {
  const next = clone(spec);
  next.slides = list(next.slides).filter((_, slideIndex) => slideIndex !== index);
  if (!next.slides.length) delete next.slides;
  return next;
}

export function moveSlide(spec, index, delta) {
  const next = clone(spec);
  const slides = list(next.slides);
  const target = index + delta;
  if (!slides[index] || target < 0 || target >= slides.length) return next;
  [slides[index], slides[target]] = [slides[target], slides[index]];
  return next;
}

// ── Details: "Key: value" text ↔ [key, value] pairs ───────────────────────
export function parseDetails(text) {
  return String(text || "").split(/\r?\n/).map((line) => {
    const at = line.indexOf(":");
    if (at < 0) return null;
    const key = line.slice(0, at).trim();
    return key ? [key, line.slice(at + 1).trim()] : null;
  }).filter(Boolean);
}

export function formatDetails(details) {
  return list(details).map((item) => (Array.isArray(item) ? `${item[0]}: ${item[1] ?? ""}` : `${item.key}: ${item.value ?? ""}`)).join("\n");
}

/** A copy without motion, for a canvas that is re-rendered while editing. */
export function staticSpec(spec) {
  const next = clone(spec);
  delete next.motion;
  for (const node of list(next.nodes)) {
    delete node.animate;
    delete node.delay;
    delete node.typing;
    delete node.textMotion;
    delete node.draw;
    delete node.live;
  }
  for (const edge of list(next.edges)) {
    delete edge.animate;
    delete edge.delay;
    delete edge.duration;
  }
  return next;
}

/** Linear undo history of specifications. */
export function createHistory(initial, limit = 100) {
  let past = [];
  let present = clone(initial);
  let future = [];
  return {
    current: () => present,
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
    push(spec) {
      if (JSON.stringify(spec) === JSON.stringify(present)) return present;
      past = [...past, present].slice(-limit);
      present = clone(spec);
      future = [];
      return present;
    },
    undo() {
      if (!past.length) return present;
      future = [present, ...future];
      present = past[past.length - 1];
      past = past.slice(0, -1);
      return present;
    },
    redo() {
      if (!future.length) return present;
      past = [...past, present];
      [present, ...future] = future;
      return present;
    },
    reset(spec) {
      past = [];
      future = [];
      present = clone(spec);
      return present;
    },
  };
}

// ── Sheets: several independent pages in one document ────────────────────
// A document without `pages` is one sheet. Adding a sheet moves its content
// into `pages`; deleting down to one sheet makes it a plain specification
// again, so simple files stay simple. See src/generator/pages.js.
export { isPaged, pageCount, pageName };

/** Sheet `index` as a standalone specification the editor can work on. */
export const pageAt = (doc, index) => pageSpec(doc, index);

/** Write the edited specification of sheet `index` back into the document. */
export const setPage = (doc, index, spec) => setPageSpec(clone(doc), index, clone(spec));

const sheetIndex = (doc, index) => Math.max(0, Math.min(pageCount(doc) - 1, Number.isInteger(index) ? index : 0));

/**
 * Add an empty sheet after sheet `after`, the size of that sheet.
 * `name` names the new sheet; `firstName` names the first one when the
 * document had no sheets yet. Returns `{ spec, index }`.
 */
export function addPage(doc, { after = pageCount(doc) - 1, name = null, firstName = null } = {}) {
  const paged = clone(toPaged(doc, firstName));
  const at = sheetIndex(paged, after);
  const source = paged.pages[at] || {};
  const page = { width: source.width ?? 1280, height: source.height ?? 720, nodes: [], edges: [] };
  if (name) page.name = name;
  paged.pages.splice(at + 1, 0, page);
  return { spec: paged, index: at + 1 };
}

/** Copy sheet `index` right after it. Returns `{ spec, index }`. */
export function duplicatePage(doc, index, { name = null, firstName = null } = {}) {
  const paged = clone(toPaged(doc, firstName));
  const at = sheetIndex(paged, index);
  const copy = clone(paged.pages[at]);
  if (name) copy.name = name;
  else delete copy.name;
  paged.pages.splice(at + 1, 0, copy);
  return { spec: paged, index: at + 1 };
}

/** Remove sheet `index`; the last sheet cannot be removed. */
export function removePage(doc, index) {
  if (!isPaged(doc) || doc.pages.length < 2) return clone(doc);
  const next = clone(doc);
  next.pages.splice(sheetIndex(next, index), 1);
  return flattenSingle(next);
}

/** Move sheet `index` by `delta` places. */
export function movePage(doc, index, delta) {
  if (!isPaged(doc)) return clone(doc);
  const next = clone(doc);
  const from = sheetIndex(next, index);
  const to = from + delta;
  if (to < 0 || to >= next.pages.length) return next;
  const [page] = next.pages.splice(from, 1);
  next.pages.splice(to, 0, page);
  return next;
}

/** Rename sheet `index`; an empty name removes it. Naming a one-sheet specification makes it a document with one sheet. */
export function renamePage(doc, index, name) {
  const value = String(name ?? "").trim();
  if (!isPaged(doc)) return value ? clone(toPaged(doc, value)) : clone(doc);
  const next = clone(doc);
  const page = next.pages[sheetIndex(next, index)];
  if (value) page.name = value;
  else delete page.name;
  return next;
}

// ── Terminal lines as text ───────────────────────────────────────────────
// One line per row: "$ " a command, "# " a banner, and for output a prefix
// that keeps its colour: "+ " accent, "* " strong, "~ " muted. Plain text is
// ordinary output.
export const terminalPrefixes = { accent: "+ ", strong: "* ", muted: "~ " };
export const terminalLineTones = ["output", "accent", "strong", "muted"];

export function formatTerminal(lines) {
  return list(lines).map((line) => {
    if (typeof line === "string") return line;
    if (!line || typeof line !== "object") return "";
    if (line.command !== undefined) return `$ ${line.command}`;
    if (line.banner !== undefined) return `# ${line.banner}`;
    return `${terminalPrefixes[line.tone] || ""}${line.text || ""}`;
  }).join("\n");
}

export function parseTerminal(text) {
  return String(text || "").split(/\r?\n/).filter((line) => line.length).map((line) => {
    if (line.startsWith("$ ")) return { command: line.slice(2) };
    if (line.startsWith("# ")) return { banner: line.slice(2) };
    for (const [tone, prefix] of Object.entries(terminalPrefixes)) {
      if (line.startsWith(prefix)) return { text: line.slice(prefix.length), tone };
    }
    return line;
  });
}

/** Set the colour of output line `index` of a terminal node. */
export function setLineTone(spec, id, index, tone) {
  const next = clone(spec);
  const node = list(next.nodes).find((item) => item.id === id);
  if (!node || !Array.isArray(node.lines)) return next;
  const line = node.lines[index];
  if (line === undefined || (line && typeof line === "object" && (line.command !== undefined || line.banner !== undefined))) return next;
  const text = typeof line === "string" ? line : (line && line.text) || "";
  node.lines[index] = tone && tone !== "output" && terminalLineTones.includes(tone) ? { text, tone } : text;
  return next;
}

// ── Text styles ───────────────────────────────────────────────────────────
// The text presets of the library, applied to a text that already exists:
// its words, position and width stay; its look changes.
export const textStyleKeys = Object.keys(presets).filter((key) => presets[key].type === "text");
const textStyleFields = ["size", "weight", "font", "color", "uppercase", "tracking", "lineHeight", "textMotion"];

export function applyTextStyle(spec, id, key) {
  const next = clone(spec);
  const preset = presets[key];
  const node = list(next.nodes).find((item) => item.id === id);
  if (!preset || preset.type !== "text" || !node || node.type !== "text") return next;
  for (const field of textStyleFields) delete node[field];
  const patch = clone(preset.patch);
  for (const field of textStyleFields) if (patch[field] !== undefined) node[field] = patch[field];
  // A styled word comes with the preset only when the text has none of its own.
  if (patch.marks && !(Array.isArray(node.marks) && node.marks.length)) node.marks = patch.marks;
  const lineHeight = Math.ceil((node.size || 18) * (node.lineHeight || 1.3));
  if (!(node.height >= lineHeight)) node.height = lineHeight;
  return next;
}

/** The text style a text node has, or null when it was changed by hand. */
export function textStyleOf(node) {
  if (!node || node.type !== "text") return null;
  const motion = (value) => JSON.stringify(typeof value === "string" ? { by: value } : value || null);
  return textStyleKeys.find((key) => {
    const patch = presets[key].patch;
    return textStyleFields.every((field) => (field === "textMotion" ? motion(node[field]) === motion(patch[field]) : node[field] === patch[field]));
  }) || null;
}

/**
 * Give a sheet a new size (a format such as 9:16 or 1:1) and, with `fit`,
 * bring its content inside: everything is centred on the new sheet and, when
 * it does not fit, shrunk as one block (boxes, text sizes, routes and groups)
 * so nothing falls off the page. Content that already fits keeps its size.
 */
export function resizePage(spec, width, height, { fit = true, margin = 0.06 } = {}) {
  const next = clone(spec);
  next.width = Math.max(200, Math.round(Number(width) || 0));
  next.height = Math.max(200, Math.round(Number(height) || 0));
  const nodes = list(next.nodes);
  const groups = list(next.groups);
  if (!fit || !nodes.length) return next;
  const boxes = [
    ...nodes.map((node) => [Number(node.x) || 0, Number(node.y) || 0, Math.max(24, Number(node.width) || 180), Math.max(24, Number(node.height) || 64)]),
    ...groups.map((group) => [Number(group.x) || 0, Number(group.y) || 0, Number(group.width) || 0, Number(group.height) || 0]),
  ];
  const left = Math.min(...boxes.map((box) => box[0]));
  const top = Math.min(...boxes.map((box) => box[1]));
  const right = Math.max(...boxes.map((box) => box[0] + box[2]));
  const bottom = Math.max(...boxes.map((box) => box[1] + box[3]));
  const pad = Math.round(Math.min(next.width, next.height) * margin);
  const scale = Math.min(1, (next.width - pad * 2) / Math.max(1, right - left), (next.height - pad * 2) / Math.max(1, bottom - top));
  const ox = (next.width - (right - left) * scale) / 2;
  const oy = (next.height - (bottom - top) * scale) / 2;
  const px = (x) => Math.round(ox + (x - left) * scale);
  const py = (y) => Math.round(oy + (y - top) * scale);
  const size = (value) => Math.max(1, Math.round(value * scale));
  for (const node of nodes) {
    node.x = px(Number(node.x) || 0);
    node.y = py(Number(node.y) || 0);
    if (scale < 1) {
      node.width = Math.max(24, size(Math.max(24, Number(node.width) || 180)));
      node.height = Math.max(24, size(Math.max(24, Number(node.height) || 64)));
      if (Number(node.size) > 0) node.size = Math.max(8, size(Number(node.size)));
    }
  }
  for (const group of groups) {
    const gx = Number(group.x) || 0;
    const gy = Number(group.y) || 0;
    group.x = px(gx);
    group.y = py(gy);
    if (scale < 1 && Number(group.width) > 0) group.width = size(Number(group.width));
    if (scale < 1 && Number(group.height) > 0) group.height = size(Number(group.height));
  }
  for (const edge of list(next.edges)) {
    if (Array.isArray(edge.points)) edge.points = edge.points.map((point) => (Array.isArray(point) ? [px(Number(point[0]) || 0), py(Number(point[1]) || 0)] : point));
    if (edge.labelPosition && typeof edge.labelPosition === "object") {
      if (edge.labelPosition.x !== undefined) edge.labelPosition.x = px(Number(edge.labelPosition.x) || 0);
      if (edge.labelPosition.y !== undefined) edge.labelPosition.y = py(Number(edge.labelPosition.y) || 0);
    }
  }
  return next;
}
