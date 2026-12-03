// Extended shape catalogue for flowcharts, architecture diagrams and org charts.
// Every shape takes its bounding box as (x, y, width, height) and a label.
import { text, textBlock, theme } from "./components.js";
import { attrs, clamp, toNumber, wrapText } from "./utils.js";

/** Semantics for the extended shapes. `shape(id, …)` renders any of them. */
export const shapeCatalog = [
  { id: "parallelogram", family: "flow", label: "Parallelogram", meaning: "Data in / out", usage: "Inputs, outputs and data handed to a step." },
  { id: "trapezoid", family: "flow", label: "Trapezoid", meaning: "Manual operation", usage: "A step a person performs by hand." },
  { id: "manual-input", family: "flow", label: "Manual input", meaning: "Typed or keyed data", usage: "Forms, prompts and operator entry." },
  { id: "document", family: "flow", label: "Document", meaning: "Document", usage: "Reports, contracts and exported files." },
  { id: "multi-document", family: "flow", label: "Documents", meaning: "Document set", usage: "Batches, packets and attachments." },
  { id: "subprocess", family: "flow", label: "Subprocess", meaning: "Predefined process", usage: "A step detailed in another diagram." },
  { id: "stadium", family: "flow", label: "Stadium", meaning: "Start / end", usage: "Terminators with a readable label." },
  { id: "delay", family: "flow", label: "Delay", meaning: "Wait", usage: "Timers, queues for approval and cooling-off periods." },
  { id: "off-page", family: "flow", label: "Off-page", meaning: "Continues elsewhere", usage: "Links to another page or diagram." },
  { id: "merge", family: "flow", label: "Merge", meaning: "Merge / extract", usage: "Several paths joining into one." },
  { id: "octagon", family: "flow", label: "Octagon", meaning: "Stop / hard gate", usage: "Blocking controls and mandatory reviews." },
  { id: "step", family: "flow", label: "Step", meaning: "Phase", usage: "Chevron chains for stages and roadmaps." },
  { id: "block-arrow", family: "flow", label: "Block arrow", meaning: "Major direction", usage: "Emphasised movement between zones." },
  { id: "cloud", family: "system", label: "Cloud", meaning: "External network", usage: "Internet, SaaS and third-party platforms." },
  { id: "queue", family: "system", label: "Queue", meaning: "Queue / stream", usage: "Message buses, topics and buffers." },
  { id: "card", family: "system", label: "Card", meaning: "Record", usage: "Tickets, cases and single records." },
  { id: "note", family: "annotation", label: "Note", meaning: "Annotation", usage: "Assumptions, caveats and explanations." },
  { id: "callout", family: "annotation", label: "Callout", meaning: "Comment", usage: "A remark that points at one element." },
  { id: "bracket", family: "annotation", label: "Bracket", meaning: "Span", usage: "Groups rows or nodes under one label." },
  { id: "actor", family: "people", label: "Actor", meaning: "Person or role", usage: "External users and roles outside the hierarchy." },
];

export const shapeIds = shapeCatalog.map((item) => item.id);

export const shapeDirections = ["right", "left", "up", "down", "both"];

const round = (value) => Number(toNumber(value).toFixed(2));
const point = (px, py) => `${round(px)},${round(py)}`;

function paint({ accent = false, fill = theme.surface, stroke = theme.line, dash = null } = {}) {
  return attrs({
    fill,
    stroke: accent ? theme.accent : stroke,
    "stroke-width": 1.5,
    "stroke-linejoin": "round",
    "stroke-dasharray": dash,
  });
}

/** Centred, wrapped label with an optional mono subtitle. */
function labelBlock(cx, cy, available, label, { subtitle = null, size = 13, maxLines = 3 } = {}) {
  if (!label && !subtitle) return "";
  const maxChars = Math.max(4, Math.floor(available / (size * 0.56)));
  const lines = label ? wrapText(label, { maxChars, maxLines: subtitle ? Math.min(2, maxLines) : maxLines }) : [];
  const lineHeight = size + 3;
  const blockHeight = lines.length * lineHeight + (subtitle ? 14 : 0);
  const startY = cy - blockHeight / 2 + size * 0.82;
  const parts = [];
  if (lines.length) {
    parts.push(textBlock(round(cx), round(startY), lines, { size, weight: 600, anchor: "middle", lineHeight }));
  }
  if (subtitle) {
    parts.push(text(round(cx), round(startY + lines.length * lineHeight + 9), subtitle, {
      size: 10,
      fill: theme.lineStrong,
      family: "var(--dt-font-mono)",
      anchor: "middle",
    }));
  }
  return parts.join("");
}

const polygon = (points, options) => `<polygon points="${points.map(([px, py]) => point(px, py)).join(" ")}" ${paint(options)}/>`;

export function parallelogram(x, y, w, h, label = "", options = {}) {
  const skew = Math.min(h * 0.35, w * 0.18);
  return `<g>${polygon([[x + skew, y], [x + w, y], [x + w - skew, y + h], [x, y + h]], options)}${labelBlock(x + w / 2, y + h / 2, w - skew * 2 - 16, label, options)}</g>`;
}

export function trapezoid(x, y, w, h, label = "", options = {}) {
  const inset = Math.min(h * 0.35, w * 0.18);
  return `<g>${polygon([[x, y], [x + w, y], [x + w - inset, y + h], [x + inset, y + h]], options)}${labelBlock(x + w / 2, y + h / 2, w - inset * 2 - 16, label, options)}</g>`;
}

export function manualInput(x, y, w, h, label = "", options = {}) {
  const slope = Math.min(h * 0.3, 18);
  return `<g>${polygon([[x, y + slope], [x + w, y], [x + w, y + h], [x, y + h]], options)}${labelBlock(x + w / 2, y + h / 2 + slope / 3, w - 24, label, options)}</g>`;
}

function documentPath(x, y, w, h) {
  const wave = Math.min(10, h * 0.16);
  return `M${point(x, y)} H${round(x + w)} V${round(y + h - wave)} Q${point(x + w * 0.75, y + h - wave * 3)} ${point(x + w / 2, y + h - wave)} T${point(x, y + h - wave)} Z`;
}

export function documentShape(x, y, w, h, label = "", options = {}) {
  const wave = Math.min(10, h * 0.16);
  return `<g><path d="${documentPath(x, y, w, h)}" ${paint(options)}/>${labelBlock(x + w / 2, y + (h - wave) / 2, w - 24, label, options)}</g>`;
}

export function multiDocument(x, y, w, h, label = "", options = {}) {
  const offset = clamp(Math.min(w, h) * 0.08, 4, 8);
  const sheetW = w - offset * 2;
  const sheetH = h - offset * 2;
  const wave = Math.min(10, sheetH * 0.16);
  const back = { ...options, accent: false };
  return `<g><path d="${documentPath(x + offset * 2, y, sheetW, sheetH)}" ${paint(back)}/><path d="${documentPath(x + offset, y + offset, sheetW, sheetH)}" ${paint(back)}/><path d="${documentPath(x, y + offset * 2, sheetW, sheetH)}" ${paint(options)}/>${labelBlock(x + sheetW / 2, y + offset * 2 + (sheetH - wave) / 2, sheetW - 24, label, options)}</g>`;
}

export function subprocess(x, y, w, h, label = "", options = {}) {
  const color = options.accent ? theme.accent : options.stroke || theme.line;
  const bar = clamp(w * 0.07, 8, 14);
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" ${paint(options)}/><path d="M${round(x + bar)} ${y} V${round(y + h)} M${round(x + w - bar)} ${y} V${round(y + h)}" fill="none" stroke="${color}" stroke-width="1.2"/>${labelBlock(x + w / 2, y + h / 2, w - bar * 2 - 16, label, options)}</g>`;
}

export function stadium(x, y, w, h, label = "", options = {}) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round(h / 2)}" ${paint(options)}/>${labelBlock(x + w / 2, y + h / 2, w - h * 0.6 - 12, label, options)}</g>`;
}

export function delay(x, y, w, h, label = "", options = {}) {
  const radius = h / 2;
  return `<g><path d="M${point(x, y)} H${round(x + w - radius)} A${round(radius)} ${round(radius)} 0 0 1 ${point(x + w - radius, y + h)} H${round(x)} Z" ${paint(options)}/>${labelBlock(x + (w - radius * 0.4) / 2, y + h / 2, w - radius - 20, label, options)}</g>`;
}

export function offPage(x, y, w, h, label = "", options = {}) {
  const tip = Math.min(h * 0.35, w / 2);
  return `<g>${polygon([[x, y], [x + w, y], [x + w, y + h - tip], [x + w / 2, y + h], [x, y + h - tip]], options)}${labelBlock(x + w / 2, y + (h - tip * 0.6) / 2, w - 20, label, options)}</g>`;
}

export function merge(x, y, w, h, label = "", options = {}) {
  return `<g>${polygon([[x, y], [x + w, y], [x + w / 2, y + h]], options)}${labelBlock(x + w / 2, y + h * 0.3, w * 0.5, label, { ...options, maxLines: 1 })}</g>`;
}

export function octagon(x, y, w, h, label = "", options = {}) {
  const cut = Math.min(w, h) * 0.29;
  return `<g>${polygon([[x + cut, y], [x + w - cut, y], [x + w, y + cut], [x + w, y + h - cut], [x + w - cut, y + h], [x + cut, y + h], [x, y + h - cut], [x, y + cut]], options)}${labelBlock(x + w / 2, y + h / 2, w - cut - 16, label, options)}</g>`;
}

/** Chevron phase. `first: true` gives the opening step a flat left edge. */
export function step(x, y, w, h, label = "", { first = false, ...options } = {}) {
  const notch = Math.min(h / 2, w * 0.2);
  const points = [[x, y], [x + w - notch, y], [x + w, y + h / 2], [x + w - notch, y + h], [x, y + h]];
  if (!first) points.push([x + notch, y + h / 2]);
  return `<g>${polygon(points, options)}${labelBlock(x + w / 2 + (first ? -notch / 4 : notch / 4), y + h / 2, w - notch * 2 - 12, label, options)}</g>`;
}

/** Thick arrow. `direction` is right, left, up, down or both (horizontal). */
export function blockArrow(x, y, w, h, label = "", { direction = "right", ...options } = {}) {
  const vertical = direction === "up" || direction === "down";
  const length = vertical ? h : w;
  const breadth = vertical ? w : h;
  const head = Math.min(length * 0.4, breadth * 0.7);
  const shaft = breadth * 0.5;
  const top = (breadth - shaft) / 2;
  // Points in a frame where the arrow runs along +u and v is across it.
  const outline = direction === "both"
    ? [[0, breadth / 2], [head, 0], [head, top], [length - head, top], [length - head, 0], [length, breadth / 2], [length - head, breadth], [length - head, top + shaft], [head, top + shaft], [head, breadth]]
    : [[0, top], [length - head, top], [length - head, 0], [length, breadth / 2], [length - head, breadth], [length - head, top + shaft], [0, top + shaft]];
  const place = ([u, v]) => {
    if (direction === "left") return [x + w - u, y + v];
    if (direction === "down") return [x + v, y + u];
    if (direction === "up") return [x + v, y + h - u];
    return [x + u, y + v];
  };
  const shift = direction === "both" ? 0 : head / 2;
  const labelX = vertical ? x + w / 2 : x + w / 2 + (direction === "left" ? shift / 2 : -shift / 2);
  const labelY = vertical ? y + h / 2 + (direction === "up" ? shift / 2 : -shift / 2) : y + h / 2;
  const available = vertical ? shaft - 8 : length - head - 16;
  return `<g>${polygon(outline.map(place), options)}${labelBlock(labelX, labelY, available, label, { ...options, size: options.size || 11, maxLines: vertical ? 3 : 1 })}</g>`;
}

const cloudTemplate = "M25 52 C11 52 4 44 4 35 C4 26 11 20 19 20 C20 10 29 4 40 4 C49 4 57 9 61 16 C64 14 68 13 72 13 C83 13 92 21 92 32 C92 43 84 52 72 52 Z";

export function cloud(x, y, w, h, label = "", options = {}) {
  // The template spans 4…92 by 4…52; scale it to the box without distorting the stroke.
  const sx = w / 88;
  const sy = h / 48;
  const d = cloudTemplate.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, px, py) => `${round(x + (Number(px) - 4) * sx)} ${round(y + (Number(py) - 4) * sy)}`);
  return `<g><path d="${d}" ${paint(options)}/>${labelBlock(x + w * 0.5, y + h * 0.62, w * 0.62, label, { ...options, maxLines: 2 })}</g>`;
}

/** Horizontal cylinder for queues, topics and streams. */
export function queue(x, y, w, h, label = "", options = {}) {
  const cap = Math.min(12, w * 0.1);
  const bulge = (cap * 4) / 3;
  const d = `M${point(x + cap, y)} H${round(x + w - cap)} C${point(x + w - cap + bulge, y)} ${point(x + w - cap + bulge, y + h)} ${point(x + w - cap, y + h)} H${round(x + cap)} C${point(x + cap - bulge, y + h)} ${point(x + cap - bulge, y)} ${point(x + cap, y)} Z`;
  const rim = `M${point(x + w - cap, y)} C${point(x + w - cap - bulge, y)} ${point(x + w - cap - bulge, y + h)} ${point(x + w - cap, y + h)}`;
  return `<g><path d="${d}" ${paint(options)}/><path d="${rim}" fill="none" stroke="${theme.accent}" stroke-width="1.4"/>${labelBlock(x + (w - cap * 2) / 2 + cap / 2, y + h / 2, w - cap * 4 - 12, label, options)}</g>`;
}

export function card(x, y, w, h, label = "", options = {}) {
  const cut = Math.min(14, h * 0.3);
  return `<g>${polygon([[x + cut, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y + cut]], options)}${labelBlock(x + w / 2, y + h / 2, w - 24, label, options)}</g>`;
}

export function note(x, y, w, h, label = "", options = {}) {
  const fold = Math.min(16, w * 0.2, h * 0.3);
  const color = options.accent ? theme.accent : theme.lineStrong;
  return `<g><path d="M${point(x, y)} H${round(x + w - fold)} L${point(x + w, y + fold)} V${round(y + h)} H${round(x)} Z" ${paint(options)}/><path d="M${point(x + w - fold, y)} V${round(y + fold)} H${round(x + w)}" fill="none" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/>${labelBlock(x + w / 2, y + h / 2, w - 24, label, { ...options, size: options.size || 12 })}</g>`;
}

export function callout(x, y, w, h, label = "", options = {}) {
  const tail = Math.min(12, h * 0.25);
  const body = h - tail;
  const r = Math.min(8, body / 2);
  const px = x + Math.min(28, w * 0.25);
  const d = `M${point(x + r, y)} H${round(x + w - r)} Q${point(x + w, y)} ${point(x + w, y + r)} V${round(y + body - r)} Q${point(x + w, y + body)} ${point(x + w - r, y + body)} H${round(px + 14)} L${point(px + 2, y + h)} L${point(px, y + body)} H${round(x + r)} Q${point(x, y + body)} ${point(x, y + body - r)} V${round(y + r)} Q${point(x, y)} ${point(x + r, y)} Z`;
  return `<g><path d="${d}" ${paint(options)}/>${labelBlock(x + w / 2, y + body / 2, w - 24, label, { ...options, size: options.size || 12 })}</g>`;
}

/**
 * Square bracket spanning `h`. `w` is the bracket depth.
 * `side: "left"` opens to the right and puts the label on the right.
 */
export function bracket(x, y, w, h, label = "", { side = "left", accent = false, stroke = theme.lineStrong } = {}) {
  const color = accent ? theme.accent : stroke;
  const left = side !== "right";
  const d = left
    ? `M${point(x + w, y)} H${round(x)} V${round(y + h)} H${round(x + w)}`
    : `M${point(x, y)} H${round(x + w)} V${round(y + h)} H${round(x)}`;
  const labelMarkup = label
    ? text(left ? round(x + w + 10) : round(x - 10), round(y + h / 2 + 4), label, {
      size: 10,
      fill: theme.lineStrong,
      family: "var(--dt-font-mono)",
      anchor: left ? "start" : "end",
      "letter-spacing": "0.08em",
    })
    : "";
  return `<g><path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>${labelMarkup}</g>`;
}

/** Stick figure for a person or role outside the hierarchy. */
export function actor(x, y, w, h, label = "", { accent = false, stroke = theme.lineStrong, subtitle = null } = {}) {
  const color = accent ? theme.accent : stroke;
  const captionHeight = label ? (subtitle ? 30 : 18) : 0;
  const figure = h - captionHeight;
  const cx = x + w / 2;
  const head = Math.min(figure * 0.17, w * 0.22);
  const neck = y + head * 2;
  const hip = y + figure * 0.66;
  const reach = Math.min(w * 0.36, figure * 0.3);
  const d = `M${point(cx, neck)} V${round(hip)} M${point(cx - reach, neck + figure * 0.14)} H${round(cx + reach)} M${point(cx, hip)} L${point(cx - reach * 0.8, y + figure)} M${point(cx, hip)} L${point(cx + reach * 0.8, y + figure)}`;
  const caption = label
    ? text(round(cx), round(y + figure + 14), label, { size: 11, weight: 600, anchor: "middle" })
      + (subtitle ? text(round(cx), round(y + figure + 27), subtitle, { size: 9, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "middle" }) : "")
    : "";
  return `<g><circle cx="${round(cx)}" cy="${round(y + head)}" r="${round(head)}" fill="${theme.surface}" stroke="${color}" stroke-width="1.5"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>${caption}</g>`;
}

const renderers = {
  parallelogram,
  trapezoid,
  "manual-input": manualInput,
  document: documentShape,
  "multi-document": multiDocument,
  subprocess,
  stadium,
  delay,
  "off-page": offPage,
  merge,
  octagon,
  step,
  "block-arrow": blockArrow,
  cloud,
  queue,
  card,
  note,
  callout,
  bracket,
  actor,
};

/** Render any catalogue shape by id. Unknown ids return an empty string. */
export function shape(id, x, y, w, h, label = "", options = {}) {
  const render = renderers[id];
  return render ? render(toNumber(x), toNumber(y), toNumber(w), toNumber(h), label, options) : "";
}
