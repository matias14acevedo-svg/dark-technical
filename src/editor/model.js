// Editing operations for diagram specifications.
//
// Every function takes a specification and returns a new one; nothing is
// mutated, so an editor can keep each result in an undo history. The module
// has no DOM and no dependencies: it runs in Node for tests and in the browser
// for the editor.
import { nodeTypes } from "../generator/validate.js";
import { shapeIds } from "../svg/shapes.js";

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
  bracket: { width: 12, height: 120 },
  note: { width: 184, height: 88 },
  callout: { width: 184, height: 80 },
  cloud: { width: 200, height: 112 },
  "multi-document": { width: 184, height: 80 },
  document: { width: 184, height: 72 },
  merge: { width: 120, height: 80 },
  octagon: { width: 120, height: 88 },
  "block-arrow": { width: 168, height: 64 },
};
for (const id of shapeIds) if (!nodeDefaults[id]) nodeDefaults[id] = { width: 184, height: 72 };

const labels = {
  rect: "Step", decision: "Decision?", event: "Start", database: "Database", hexagon: "External",
  service: "Service", person: "Name", metric: "42", entity: "ENTITY", table: "Sheet",
  window: "Window", terminal: "Terminal",
};
const labelFor = (type) => labels[type] || type.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase());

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

/** A new node of `type`, centred on `at`, not yet part of any specification. */
export function createNode(spec, type = "rect", at = { x: 0, y: 0 }, { grid = GRID } = {}) {
  const kind = nodeTypes.includes(type) ? type : "rect";
  const defaults = clone(nodeDefaults[kind] || nodeDefaults.rect);
  const node = { id: uniqueId(spec, kind), label: labelFor(kind) };
  if (kind !== "rect") node.type = kind;
  Object.assign(node, defaults);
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
