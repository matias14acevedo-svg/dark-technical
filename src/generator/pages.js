// Documents with several sheets.
//
// A specification is one sheet: `nodes`, `edges` and the rest at the top level.
// A document with sheets keeps its shared fields at the top level and puts each
// sheet in `pages`:
//
//   { "title": "Quarterly review", "lang": "es",
//     "pages": [ { "name": "Cover", "width": 1920, "height": 1080, "nodes": [...] }, ... ] }
//
// `pageSpec(doc, i)` gives one sheet as an ordinary specification, so every tool
// that renders a specification renders a sheet. `mergePages(doc)` lays all the
// sheets out on one canvas for overviews and the interactive presentation.
import { toNumber } from "../svg/utils.js";

/** Fields shared by every sheet; they live on the document, never on a sheet. */
export const documentKeys = ["title", "description", "lang", "fonts", "theme", "presentation", "sound", "music"];
/** Fields that belong to one sheet. */
export const pageKeys = ["name", "width", "height", "background", "motion", "videoDuration", "nodes", "edges", "groups", "annotations", "legend", "slides"];

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const clone = (value) => JSON.parse(JSON.stringify(value));

export const isPaged = (doc) => isObject(doc) && Array.isArray(doc.pages);
export const pageCount = (doc) => (isPaged(doc) ? doc.pages.length : 1);

/** The shared fields of a document (also for a one-sheet specification). */
export function documentMeta(doc) {
  const meta = {};
  if (!isObject(doc)) return meta;
  for (const key of documentKeys) if (doc[key] !== undefined) meta[key] = doc[key];
  if (doc.$schema !== undefined) meta.$schema = doc.$schema;
  return meta;
}

/** The fields of one sheet, without the shared ones. */
function sheetFields(page) {
  const out = {};
  if (!isObject(page)) return out;
  for (const [key, value] of Object.entries(page)) if (!documentKeys.includes(key) && key !== "$schema") out[key] = value;
  return out;
}

/**
 * Sheet `index` as a standalone specification: the document's shared fields
 * plus the sheet's own. A one-sheet specification is returned as it is.
 */
export function pageSpec(doc, index = 0) {
  if (!isPaged(doc)) return doc;
  const pages = doc.pages;
  const page = pages[Math.max(0, Math.min(pages.length - 1, index))];
  return { ...documentMeta(doc), ...sheetFields(page) };
}

/** Every sheet as a standalone specification. */
export const pageSpecs = (doc) => (isPaged(doc) ? doc.pages.map((_, index) => pageSpec(doc, index)) : [doc]);

/** The display name of sheet `index`, or null when it has none. */
export function pageName(doc, index = 0) {
  if (!isPaged(doc)) return null;
  const page = doc.pages[index];
  return isObject(page) && typeof page.name === "string" && page.name.trim() ? page.name.trim() : null;
}

/**
 * Write a sheet back into a document. `spec` is a full specification for that
 * sheet (as `pageSpec` returns it); its shared fields go to the document.
 */
export function setPageSpec(doc, index, spec) {
  if (!isPaged(doc)) return spec;
  const next = { ...doc, ...documentMeta(spec), pages: doc.pages.slice() };
  for (const key of documentKeys) if (spec[key] === undefined) delete next[key];
  next.pages[index] = sheetFields(spec);
  return next;
}

/** Turn a one-sheet specification into a document with one sheet. */
export function toPaged(doc, name = null) {
  if (isPaged(doc)) return doc;
  const page = sheetFields(doc);
  if (name && !page.name) page.name = name;
  return { ...documentMeta(doc), pages: [page] };
}

/** A document with one sheet left becomes a plain specification again. */
export function flattenSingle(doc) {
  if (!isPaged(doc) || doc.pages.length !== 1) return doc;
  const { name, ...page } = sheetFields(doc.pages[0]);
  return { ...documentMeta(doc), ...page };
}

const GAP = 120;
const MARGIN = 64;
const LABEL = 40;

/**
 * All sheets on one canvas, one under another and centred, for an overview and
 * for the interactive presentation. Node ids become `p<n>-<id>` so sheets never
 * clash. Returns `{ spec, sheets }`: `sheets` are the frames, in canvas units,
 * with the name of each sheet; the renderer draws them behind the content.
 * A build animation is resolved per sheet, so each sheet builds on its own.
 */
export function mergePages(doc, { buildSequence = null } = {}) {
  const specs = pageSpecs(doc);
  const sizes = specs.map((spec) => ({ w: toNumber(spec.width, 1100), h: toNumber(spec.height, 680) }));
  const width = Math.max(...sizes.map((size) => size.w)) + MARGIN * 2;
  const sheets = [];
  let y = MARGIN + LABEL;
  specs.forEach((spec, index) => {
    const { w, h } = sizes[index];
    sheets.push({ index, name: pageName(doc, index), x: Math.round((width - w) / 2), y, width: w, height: h, background: spec.background });
    y += h + GAP + LABEL;
  });
  const height = y - GAP - LABEL + MARGIN;

  const merged = { ...documentMeta(doc), width, height, nodes: [], edges: [], groups: [], annotations: [], legend: [], slides: [] };
  specs.forEach((spec, index) => {
    const { x: dx, y: dy } = sheets[index];
    const prefix = `p${index + 1}-`;
    const id = (value) => `${prefix}${value}`;
    const nodes = Array.isArray(spec.nodes) ? spec.nodes.filter(isObject) : [];
    const edges = Array.isArray(spec.edges) ? spec.edges.filter(isObject) : [];
    const sequence = spec.motion && buildSequence ? buildSequence(nodes.map((node) => ({ ...node, id: String(node.id) })), edges, spec.motion) : null;

    for (const node of nodes) {
      const copy = { ...clone(node), id: id(node.id), x: toNumber(node.x, 0) + dx, y: toNumber(node.y, 0) + dy };
      if (sequence && node.animate === undefined) {
        copy.animate = "reveal";
        if (node.delay === undefined) copy.delay = sequence.nodeDelay(String(node.id));
      }
      merged.nodes.push(copy);
    }
    for (const edge of edges) {
      const copy = { ...clone(edge), from: id(edge.from), to: id(edge.to) };
      if (Array.isArray(edge.points)) copy.points = edge.points.map((point) => (Array.isArray(point) ? [toNumber(point[0], 0) + dx, toNumber(point[1], 0) + dy] : point));
      if (isObject(edge.labelPosition)) {
        const position = { ...edge.labelPosition };
        if (position.x !== undefined) position.x = toNumber(position.x, 0) + dx;
        if (position.y !== undefined) position.y = toNumber(position.y, 0) + dy;
        copy.labelPosition = position;
      }
      if (sequence && edge.animate === undefined) {
        copy.animate = "draw";
        if (edge.delay === undefined) copy.delay = sequence.edgeDelay(edge);
        if (edge.duration === undefined) copy.duration = sequence.edgeDuration;
      }
      merged.edges.push(copy);
    }
    for (const group of Array.isArray(spec.groups) ? spec.groups.filter(isObject) : []) {
      merged.groups.push({ ...clone(group), x: toNumber(group.x, 0) + dx, y: toNumber(group.y, 0) + dy });
    }
    for (const note of Array.isArray(spec.annotations) ? spec.annotations.filter(isObject) : []) {
      merged.annotations.push({ ...clone(note), x: toNumber(note.x, 0) + dx, y: toNumber(note.y, 0) + dy });
    }
    if (isObject(spec.legend)) {
      merged.legend.push({ ...clone(spec.legend), x: toNumber(spec.legend.x, 40) + dx, y: toNumber(spec.legend.y, sizes[index].h - 32) + dy });
    }

    // Slides: the sheet's own, or one slide that frames the whole sheet.
    const sheet = sheets[index];
    const box = { x: sheet.x, y: sheet.y, w: sheet.width, h: sheet.height };
    const all = nodes.map((node) => id(node.id));
    const title = pageName(doc, index) || `${index + 1}`;
    const own = Array.isArray(spec.slides) ? spec.slides.filter(isObject) : [];
    if (own.length) {
      for (const slide of own) {
        const focus = Array.isArray(slide.focus) ? slide.focus.map(id) : [];
        // `within` keeps the zoom of a focus slide relative to its own sheet.
        merged.slides.push({ ...clone(slide), focus: focus.length ? focus : all, ...(focus.length ? { within: box } : { box }) });
      }
    } else {
      merged.slides.push({ title, notes: "", focus: all, box });
    }
  });
  for (const key of ["groups", "annotations", "legend"]) if (!merged[key].length) delete merged[key];
  return { spec: merged, sheets };
}
