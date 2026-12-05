// Reusable, dependency-free SVG component primitives.
import { attrs, clamp, escapeXml, toNumber, uniquePrefix, wrapText, estimateTextWidth } from "./utils.js";
import { icon, iconTile, getIcon } from "./icons.js";
import { fontVariables } from "./fonts.js";
import { cleanTheme, themeVariables } from "./theme.js";

export { escapeXml as escapeXml } from "./utils.js";

const theme = {
  canvas: "var(--dt-canvas)",
  surface: "var(--dt-surface)",
  surfaceRaised: "var(--dt-surface-raised)",
  line: "var(--dt-line)",
  lineStrong: "var(--dt-line-strong)",
  text: "var(--dt-text)",
  textMuted: "var(--dt-text-muted)",
  accent: "var(--dt-accent)",
  accentSecondary: "var(--dt-accent-secondary)",
  danger: "var(--dt-danger)",
  warning: "var(--dt-warning)",
  info: "var(--dt-info)",
};

export { theme };

/**
 * The main palette: eight colours and the share of a composition each one
 * should take. Background 65 %, white and grey 20 %, dark grey 8 %, lime 7 %.
 * New components draw only from this list.
 */
export const palette = [
  { id: "canvas", token: "--dt-canvas", name: "Carbon Black", hex: "#101214", role: "Main background", group: "background" },
  { id: "surface", token: "--dt-surface", name: "Graphite", hex: "#171A1C", role: "Surfaces and panels", group: "background" },
  { id: "surfaceRaised", token: "--dt-surface-raised", name: "Dark Steel", hex: "#252A2D", role: "Grids and dividers", group: "dark-grey" },
  { id: "line", token: "--dt-line", name: "Technical Grey", hex: "#62696D", role: "Secondary lines", group: "neutral" },
  { id: "lineStrong", token: "--dt-line-strong", name: "Silver", hex: "#C7CCCE", role: "Main outlines", group: "neutral" },
  { id: "text", token: "--dt-text", name: "Technical White", hex: "#F3F5F5", role: "Main text", group: "neutral" },
  { id: "accent", token: "--dt-accent", name: "Electric Lime", hex: "#B9F21D", role: "Main accent", group: "accent" },
  { id: "accentSecondary", token: "--dt-accent-secondary", name: "Lime Dark", hex: "#8DBB18", role: "Secondary accent", group: "accent" },
];

/** Target share of a composition for each palette group, in percent. */
export const paletteDistribution = { background: 65, neutral: 20, "dark-grey": 8, accent: 7 };

/** Arrowhead shapes supported by `connector()` and `legendItem()`. */
export const arrowheadShapes = [
  "triangle", "open", "chevron", "bar", "circle", "diamond", "crowfoot",
  "triangle-open", "circle-open", "diamond-open", "square", "double", "harpoon", "cross",
  "one-only", "zero-one", "one-many", "zero-many",
];

/** Human-readable semantics for the arrowhead catalogue. */
export const arrowheadCatalog = [
  { id: "triangle", family: "direction", label: "Triangle", meaning: "Directed flow", usage: "Default for process, request and dependency paths." },
  { id: "open", family: "direction", label: "Open", meaning: "Light direction", usage: "Secondary movement or an inferred relationship." },
  { id: "chevron", family: "direction", label: "Chevron", meaning: "Accelerated flow", usage: "Fast, high-priority or time-critical paths." },
  { id: "bar", family: "cardinality", label: "Bar", meaning: "One / terminator", usage: "ER cardinality and explicit stop points." },
  { id: "circle", family: "cardinality", label: "Circle", meaning: "Zero / optional", usage: "ER cardinality and optional endpoints." },
  { id: "diamond", family: "structure", label: "Diamond", meaning: "Composition", usage: "Ownership: the part cannot exist without the whole." },
  { id: "crowfoot", family: "cardinality", label: "Crow's foot", meaning: "Many", usage: "ER cardinality and one-to-many fan-out." },
  { id: "triangle-open", family: "structure", label: "Hollow triangle", meaning: "Inheritance", usage: "Generalisation: a role or class that extends another." },
  { id: "circle-open", family: "structure", label: "Hollow circle", meaning: "Interface / socket", usage: "A provided interface or an optional attachment." },
  { id: "diamond-open", family: "structure", label: "Hollow diamond", meaning: "Aggregation", usage: "Membership: the part also exists on its own." },
  { id: "square", family: "structure", label: "Square", meaning: "Fixed endpoint", usage: "Ports, pins and hard-wired terminations." },
  { id: "double", family: "direction", label: "Double", meaning: "Bulk or fast-forward", usage: "Batch transfers, replication and skips." },
  { id: "harpoon", family: "direction", label: "Harpoon", meaning: "One-way message", usage: "Asynchronous signals and half of a paired exchange." },
  { id: "cross", family: "direction", label: "Cross", meaning: "Blocked", usage: "Denied, removed or terminated paths." },
  { id: "one-only", family: "cardinality", label: "One and only one", meaning: "Exactly one", usage: "ER cardinality: mandatory single." },
  { id: "zero-one", family: "cardinality", label: "Zero or one", meaning: "Optional single", usage: "ER cardinality: at most one." },
  { id: "one-many", family: "cardinality", label: "One or many", meaning: "Mandatory many", usage: "ER cardinality: at least one." },
  { id: "zero-many", family: "cardinality", label: "Zero or many", meaning: "Optional many", usage: "ER cardinality: any number." },
];

/** Motion variants supported by `connector()`. */
export const connectorMotions = [
  { id: "flow", label: "Flow", meaning: "Directional hand-off", usage: "Processes and request paths." },
  { id: "draw", label: "Draw", meaning: "Permanent structure", usage: "Hierarchy and ownership." },
  { id: "dash", label: "Dash", meaning: "Optional or async", usage: "Indirect dependencies." },
  { id: "node", label: "Node", meaning: "Events and checkpoints", usage: "Transfers and stages." },
  { id: "pulse", label: "Pulse", meaning: "Active or attention", usage: "Live paths and alerts." },
  { id: "travel", label: "Travel", meaning: "Packet or signal", usage: "Request/response and telemetry." },
];

/** Entrance motions for nodes, cards and groups. */
export const nodeMotions = [
  { id: "reveal", label: "Reveal", meaning: "Structure appearing", usage: "Cards and nodes entering in reading order." },
];

/**
 * Inline animation timing shared by every motion helper.
 * Returns a `style` value, or null when no timing is requested.
 */
export function motionTiming({ duration = null, delay = null, offset = 0 } = {}) {
  const parts = [];
  const seconds = (value) => `${Number(toNumber(value).toFixed(2))}s`;
  if (duration !== null && duration !== undefined && toNumber(duration) > 0) parts.push(`animation-duration:${seconds(duration)}`);
  const start = toNumber(delay) + toNumber(offset);
  if (start > 0) parts.push(`animation-delay:${seconds(start)}`);
  return parts.length ? parts.join(";") : null;
}

/**
 * Class and timing for one part of a chart or table that builds in.
 * `motion` is `{ delay, step }` (or null for a still drawing); `at` is the
 * part's start after `delay`. Returns ` class="dt-anim-NAME" style="…"` or "".
 */
export function buildMotion(motion, name, { at = 0, duration = null } = {}) {
  if (!motion) return "";
  const style = motionTiming({ duration, delay: motion.delay ?? 0, offset: at });
  return ` class="dt-anim-${name}"${style ? ` style="${style}"` : ""}`;
}

/** Gap between parts that build in one after another, so a long list still ends in time. */
export function buildStep(motion, count, { span = 1.6 } = {}) {
  if (!motion) return 0;
  return Math.min(toNumber(motion.step, 0.12), span / Math.max(1, toNumber(count, 1)));
}

/**
 * Entrance motion for a node, card or group. It plays once and holds.
 * `order` multiplies `step` so siblings can enter in sequence.
 */
export function reveal(content, { delay = 0, order = 0, step = 0.12, duration = null } = {}) {
  const style = motionTiming({ duration, delay, offset: toNumber(order) * toNumber(step, 0.12) });
  return `<g class="dt-anim-reveal"${style ? ` style="${style}"` : ""}>${content}</g>`;
}

const arrowheadGeometry = {
  triangle: { d: "M1 1 L9 5 L1 9 Z", refX: 9, refY: 5, fill: true },
  open: { d: "M1 1 L9 5 L1 9", refX: 9, refY: 5, fill: false, strokeWidth: 1.8 },
  chevron: { d: "M1 1 L9 5 L1 9 L4 5 Z", refX: 9, refY: 5, fill: true },
  // Bar and circle sit just outside the endpoint so a node drawn over the
  // connector end cannot hide the cardinality mark.
  bar: { d: "M4 1 V9", refX: 9, refY: 5, fill: false, strokeWidth: 2 },
  circle: { d: "M5 1.5 A3.5 3.5 0 1 1 5 8.5 A3.5 3.5 0 1 1 5 1.5 Z", refX: 9, refY: 5, fill: true },
  diamond: { d: "M1 5 L5 1 L9 5 L5 9 Z", refX: 9, refY: 5, fill: true },
  crowfoot: { d: "M1 5 L9 1 M1 5 L9 5 M1 5 L9 9", refX: 9, refY: 5, fill: false, strokeWidth: 1.6 },
  // Hollow heads are filled with the canvas colour so the line does not show through.
  "triangle-open": { d: "M1.5 1.5 L8.5 5 L1.5 8.5 Z", refX: 9, refY: 5, hollow: true, strokeWidth: 1.5 },
  "circle-open": { d: "M5 1.5 A3.5 3.5 0 1 1 5 8.5 A3.5 3.5 0 1 1 5 1.5 Z", refX: 9, refY: 5, hollow: true, strokeWidth: 1.5 },
  "diamond-open": { d: "M1.2 5 L5 1.5 L8.8 5 L5 8.5 Z", refX: 9, refY: 5, hollow: true, strokeWidth: 1.4 },
  square: { d: "M1.5 1.5 H8.5 V8.5 H1.5 Z", refX: 9, refY: 5, fill: true },
  double: { d: "M1 1 L8 5 L1 9 Z M8 1 L15 5 L8 9 Z", width: 16, refX: 15, refY: 5, fill: true },
  harpoon: { d: "M1 1 L9 5 L1 5 Z", refX: 9, refY: 5, fill: true },
  cross: { d: "M2.5 2 L8.5 8 M8.5 2 L2.5 8", width: 12, refX: 11, refY: 5, fill: false, strokeWidth: 1.8 },
  // Compound ER heads: the mark nearest the entity is drawn last, at the tip.
  "one-only": { d: "M4 1 V9 M8.5 1 V9", width: 14, refX: 13, refY: 5, fill: false, strokeWidth: 2 },
  "zero-one": {
    d: "M5.5 1.5 A3.5 3.5 0 1 1 5.5 8.5 A3.5 3.5 0 1 1 5.5 1.5 Z", width: 20, refX: 19, refY: 5, hollow: true, strokeWidth: 1.5,
    extra: [{ d: "M14 1 V9", fill: false, strokeWidth: 2 }],
  },
  "one-many": {
    d: "M5 1 V9", width: 20, refX: 19, refY: 5, fill: false, strokeWidth: 2,
    extra: [{ d: "M10 5 L19 1 M10 5 L19 5 M10 5 L19 9", fill: false, strokeWidth: 1.6 }],
  },
  "zero-many": {
    d: "M5 1.5 A3.5 3.5 0 1 1 5 8.5 A3.5 3.5 0 1 1 5 1.5 Z", width: 20, refX: 19, refY: 5, hollow: true, strokeWidth: 1.5,
    extra: [{ d: "M10 5 L19 1 M10 5 L19 5 M10 5 L19 9", fill: false, strokeWidth: 1.6 }],
  },
};

const hollowFill = "#101214";

function headPaint(part, color, hollow = hollowFill) {
  if (part.hollow) return `fill="${hollow}" stroke="${color}" stroke-width="${part.strokeWidth || 1.5}" stroke-linejoin="round"`;
  if (part.fill) return `fill="${color}" stroke="none"`;
  return `fill="none" stroke="${color}" stroke-width="${part.strokeWidth || 1.8}" stroke-linecap="round" stroke-linejoin="round"`;
}

/** Every path of a head. Compound heads carry `extra` parts. */
function headParts(geometry) {
  return [geometry, ...(geometry.extra || [])];
}

const markerColors = {
  base: "#C7CCCE",
  accent: "#B9F21D",
  muted: "#62696D",
  danger: "#FF6B6B",
  warning: "#F4C95D",
  info: "#75B9E7",
  secondary: "#8DBB18",
  text: "#F3F5F5",
};

function markerTone(color) {
  const value = String(color);
  if (value.includes("accent-secondary") || value.includes("accentSecondary")) return "secondary";
  if (value.includes("accent")) return "accent";
  if (value === theme.text || value === "var(--dt-text)") return "text";
  if (value.includes("danger")) return "danger";
  if (value.includes("warning")) return "warning";
  if (value.includes("info")) return "info";
  if (value.includes("muted") || value === theme.line) return "muted";
  return "base";
}

function markerId(shape, tone) {
  if (shape === "triangle") return tone === "base" ? "dt-arrow" : `dt-arrow-${tone}`;
  return tone === "base" ? `dt-head-${shape}` : `dt-head-${shape}-${tone}`;
}

function normalizeArrowhead(value) {
  if (value === false || value === null || value === undefined || value === "none") return null;
  if (value === true) return "triangle";
  return arrowheadShapes.includes(value) ? value : "triangle";
}

function resolveArrowheads(arrow) {
  if (arrow === false || arrow === null) return { start: null, end: null };
  if (arrow === true) return { start: null, end: "triangle" };
  if (typeof arrow === "string") {
    if (arrow === "none") return { start: null, end: null };
    if (arrow === "both") return { start: "triangle", end: "triangle" };
    if (arrow === "start") return { start: "triangle", end: null };
    if (arrow === "end") return { start: null, end: "triangle" };
    if (["accent", "muted", "danger", "warning", "info"].includes(arrow)) {
      return { start: null, end: "triangle", tone: arrow };
    }
    return { start: null, end: normalizeArrowhead(arrow) };
  }
  if (typeof arrow === "object") {
    if ("start" in arrow || "end" in arrow) {
      return { start: normalizeArrowhead(arrow.start), end: normalizeArrowhead(arrow.end) };
    }
    const shape = normalizeArrowhead(arrow.shape ?? "triangle");
    const at = arrow.at || "end";
    if (at === "none") return { start: null, end: null };
    if (at === "start") return { start: shape, end: null };
    if (at === "both") return { start: shape, end: shape };
    return { start: null, end: shape };
  }
  return { start: null, end: "triangle" };
}

/**
 * How much an arrowhead grows for a line of this width: 1 up to the usual
 * 2 px, then in proportion (6 px: 3 times), in quarter steps so similar lines share a marker.
 */
/**
 * Head units a thick line stops short of its endpoint, so its round end stays
 * inside the head instead of showing past the tip.
 */
const HEAD_INSET = 2.5;

/** Pulls the first and last points of a line back along their segments. */
function trimEnds(points, start, end) {
  const out = points.map((point) => [toNumber(point[0]), toNumber(point[1])]);
  const pull = (from, toward, by) => {
    const dx = toward[0] - from[0];
    const dy = toward[1] - from[1];
    const length = Math.hypot(dx, dy);
    if (!by || length <= by * 1.5) return from;
    return [Number((from[0] + (dx / length) * by).toFixed(2)), Number((from[1] + (dy / length) * by).toFixed(2))];
  };
  const last = out.length - 1;
  out[0] = pull(out[0], out[1], start);
  out[last] = pull(out[last], out[last - 1], end);
  return out;
}

export function headScale(width) {
  const value = toNumber(width, 1.6);
  return value > 2 ? Math.min(6, Math.round((value / 2) * 4) / 4) : 1;
}

function markerFor(color, shape = "triangle", tone = null, scale = 1) {
  if (shape === false || shape === null) return null;
  const normalized = arrowheadShapes.includes(shape) ? shape : "triangle";
  const id = markerId(normalized, tone || markerTone(color));
  // A larger head for a thicker line: "-x250" is 2.5 times the usual size.
  return scale > 1 ? `${id}-x${Math.round(scale * 100)}` : id;
}

function parseMarkerId(full) {
  const sized = /-x(\d+)$/.exec(full);
  const scale = sized ? Math.min(6, Math.max(1, Number(sized[1]) / 100)) : 1;
  const parsed = parseMarkerName(sized ? full.slice(0, sized.index) : full);
  return parsed ? { ...parsed, scale } : null;
}

function parseMarkerName(id) {
  if (id === "dt-arrow") return { shape: "triangle", tone: "base" };
  if (id.startsWith("dt-arrow-")) {
    const tone = id.slice("dt-arrow-".length);
    return markerColors[tone] ? { shape: "triangle", tone } : null;
  }
  if (!id.startsWith("dt-head-")) return null;
  const rest = id.slice("dt-head-".length);
  for (const tone of ["accent", "muted", "danger", "warning", "info", "secondary", "text"]) {
    if (rest.endsWith(`-${tone}`)) {
      const shape = rest.slice(0, -tone.length - 1);
      return arrowheadShapes.includes(shape) ? { shape, tone } : null;
    }
  }
  return arrowheadShapes.includes(rest) ? { shape: rest, tone: "base" } : null;
}

function markerDef(id, prefix, colors = markerColors) {
  const parsed = parseMarkerId(id);
  if (!parsed) return "";
  const geometry = arrowheadGeometry[parsed.shape];
  const color = colors[parsed.tone] || markerColors[parsed.tone];
  const paths = headParts(geometry).map((part) => `<path d="${part.d}" ${headPaint(part, color, colors.hollow || hollowFill)}/>`).join("");
  const width = geometry.width || 10;
  // A sized head keeps its drawing and scales through the viewBox.
  const box = parsed.scale > 1
    ? ` viewBox="0 0 ${width} 10" markerWidth="${Number((width * parsed.scale).toFixed(2))}" markerHeight="${Number((10 * parsed.scale).toFixed(2))}"`
    : ` markerWidth="${width}" markerHeight="10"`;
  return `<marker id="${prefix}-${id.replace(/^dt-/, "")}"${box} refX="${parsed.scale > 1 ? geometry.refX - HEAD_INSET : geometry.refX}" refY="${geometry.refY}" orient="auto-start-reverse" markerUnits="userSpaceOnUse">${paths}</marker>`;
}

function headMarkup(shape, point, angle, color, timing = null, scale = 1) {
  const geometry = arrowheadGeometry[shape] || arrowheadGeometry.triangle;
  const sized = scale > 1 ? ` scale(${scale})` : "";
  const transform = `translate(${toNumber(point[0])} ${toNumber(point[1])}) rotate(${angle.toFixed(2)})${sized} translate(${-geometry.refX} ${-geometry.refY})`;
  const style = timing ? ` style="${timing}"` : "";
  const parts = headParts(geometry);
  if (parts.length === 1) {
    return `<path class="dt-anim-draw-head"${style} d="${geometry.d}" transform="${transform}" ${headPaint(geometry, color)}/>`;
  }
  return `<g class="dt-anim-draw-head"${style} transform="${transform}">${parts.map((part) => `<path d="${part.d}" ${headPaint(part, color)}/>`).join("")}</g>`;
}

export function text(x, y, label, {
  size = 14,
  fill = theme.text,
  weight = 500,
  family = "var(--dt-font-body)",
  anchor = "start",
  halo = false,
  ...rest
} = {}) {
  const haloAttrs = halo
    ? { stroke: theme.canvas, "stroke-width": 4, "stroke-linejoin": "round", "paint-order": "stroke" }
    : {};
  return `<text ${attrs({ x, y, fill, "font-size": size, "font-weight": weight, "font-family": family, "text-anchor": anchor, ...haloAttrs, ...rest })}>${escapeXml(label)}</text>`;
}

export function textBlock(x, y, lines, {
  size = 14,
  fill = theme.text,
  weight = 500,
  family = "var(--dt-font-body)",
  anchor = "middle",
  lineHeight = size + 3,
} = {}) {
  return lines.map((line, index) => text(x, y + index * lineHeight, line, {
    size,
    fill,
    weight,
    family,
    anchor,
  })).join("");
}

export function rect(x, y, w, h, label = "", {
  radius = 8,
  fill = theme.surface,
  stroke = theme.line,
  accent = false,
  subtitle = null,
  icon: iconName = null,
  iconSize = null,
  labelSize = 14,
  subtitleSize = 11,
  dash = null,
  tag = null,
} = {}) {
  const color = accent ? theme.accent : stroke;
  const hasIcon = Boolean(iconName && getIcon(iconName));
  const dashAttrs = dash ? { "stroke-dasharray": dash } : {};
  const parts = [
    `<rect ${attrs({ x, y, width: w, height: h, rx: radius, fill, stroke: color, "stroke-width": 1.5, ...dashAttrs })}/>`,
  ];

  if (accent) {
    parts.push(`<rect x="${x}" y="${y + radius}" width="4" height="${Math.max(8, h - radius * 2)}" rx="2" fill="${theme.accent}"/>`);
  }

  if (hasIcon) {
    const tileSize = iconSize || clamp(h * 0.44, 24, 34);
    const inset = clamp(h * 0.18, 10, 16);
    const tileX = x + inset;
    const tileY = y + (h - tileSize) / 2;
    const textX = tileX + tileSize + 11;
    const available = w - (textX - x) - inset;
    const maxChars = Math.max(6, Math.floor(available / (labelSize * 0.56)));
    const lines = wrapText(label, { maxChars, maxLines: subtitle ? 2 : 3 });
    const lineHeight = labelSize + 3;
    const blockHeight = lines.length * lineHeight + (subtitle ? subtitleSize + 5 : 0);
    const startY = y + h / 2 - blockHeight / 2 + labelSize * 0.82;
    parts.push(iconTile(tileX, tileY, { name: iconName, size: tileSize, iconSize: tileSize * 0.56, accent }));
    parts.push(textBlock(textX, startY, lines, {
      size: labelSize,
      fill: theme.text,
      weight: 600,
      anchor: "start",
      lineHeight,
    }));
    if (subtitle) {
      parts.push(text(textX, startY + lines.length * lineHeight + subtitleSize + 1, subtitle, {
        size: subtitleSize,
        fill: theme.textMuted,
        anchor: "start",
      }));
    }
  } else {
    const maxChars = Math.max(6, Math.floor((w - 24) / (labelSize * 0.56)));
    const lines = wrapText(label, { maxChars, maxLines: subtitle ? 2 : 3 });
    const lineHeight = labelSize + 3;
    const blockHeight = lines.length * lineHeight + (subtitle ? subtitleSize + 5 : 0);
    const startY = y + h / 2 - blockHeight / 2 + labelSize * 0.82;
    parts.push(textBlock(x + w / 2, startY, lines, {
      size: labelSize,
      fill: theme.text,
      weight: 600,
      anchor: "middle",
      lineHeight,
    }));
    if (subtitle) {
      parts.push(text(x + w / 2, startY + lines.length * lineHeight + subtitleSize + 1, subtitle, {
        size: subtitleSize,
        fill: theme.textMuted,
        anchor: "middle",
      }));
    }
  }

  if (tag) {
    parts.push(text(x + w - 10, y + 15, tag, {
      size: 9,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      anchor: "end",
    }));
  }

  return `<g>${parts.join("")}</g>`;
}

export function entity(x, y, w, h, label = "", {
  fields = [],
  accent = false,
  fill = theme.surface,
  stroke = theme.line,
  headerHeight = 34,
} = {}) {
  const color = accent ? theme.accent : stroke;
  const header = clamp(headerHeight, 26, Math.max(26, h - 24));
  const rows = Array.isArray(fields) ? fields : [];
  const maxRows = Math.max(0, Math.floor((h - header - 12) / 18));
  let visible = rows.slice(0, maxRows);
  let hidden = rows.length - visible.length;
  if (hidden > 0 && visible.length > 0) {
    visible = rows.slice(0, maxRows - 1);
    hidden = rows.length - visible.length;
  }
  const parts = [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}"/>`,
    `<path d="M${x + 8} ${y} H${x + w - 8} Q${x + w} ${y} ${x + w} ${y + 8} V${y + header} H${x} V${y + 8} Q${x} ${y} ${x + 8} ${y} Z" fill="${theme.surfaceRaised}"/>`,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="none" stroke="${color}" stroke-width="1.5"/>`,
    `<line x1="${x}" y1="${y + header}" x2="${x + w}" y2="${y + header}" stroke="${color}" stroke-width="1"/>`,
    `<circle cx="${x + 14}" cy="${y + header / 2}" r="3" fill="${accent ? theme.accent : theme.lineStrong}"/>`,
  ];
  parts.push(text(x + 24, y + header / 2 + 4, label, {
    size: 11,
    fill: theme.text,
    weight: 600,
    family: "var(--dt-font-mono)",
    "letter-spacing": "0.08em",
  }));
  visible.forEach((field, index) => {
    const item = typeof field === "string" ? { name: field } : field || {};
    const name = String(item.name ?? "");
    const key = item.key ? String(item.key) : null;
    const rowY = y + header + 20 + index * 18;
    let nameX = x + 14;
    if (key) {
      const badgeWidth = key.length > 2 ? 32 : 24;
      parts.push(`<rect x="${x + 12}" y="${rowY - 9}" width="${badgeWidth}" height="12" rx="3" fill="${theme.canvas}" stroke="${theme.line}" stroke-width="0.8"/>`);
      parts.push(text(x + 12 + badgeWidth / 2, rowY, key, {
        size: 7,
        fill: theme.accent,
        family: "var(--dt-font-mono)",
        anchor: "middle",
        "letter-spacing": "0.06em",
      }));
      nameX = x + 12 + badgeWidth + 8;
    }
    parts.push(text(nameX, rowY, name, {
      size: 9.5,
      fill: theme.text,
      family: "var(--dt-font-mono)",
    }));
    if (item.type) {
      parts.push(text(x + w - 14, rowY, String(item.type), {
        size: 8.5,
        fill: theme.textMuted,
        family: "var(--dt-font-mono)",
        anchor: "end",
      }));
    }
  });
  if (hidden > 0) {
    parts.push(text(x + 14, y + header + 20 + visible.length * 18, `+${hidden} more`, {
      size: 8,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
    }));
  }
  return `<g>${parts.join("")}</g>`;
}

export function decision(cx, cy, w, h, label, {
  fill = theme.surface,
  stroke = theme.accent,
  size = 13,
  subtitle = null,
} = {}) {
  const points = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  const maxChars = Math.max(6, Math.floor((w * 0.62) / (size * 0.56)));
  const lines = wrapText(label, { maxChars, maxLines: 3 });
  return `<g><polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>${textBlock(cx, cy - (lines.length - 1) * (size + 2) / 2 + 4, lines, {
    size,
    fill: theme.text,
    weight: 600,
    anchor: "middle",
    lineHeight: size + 2,
  })}${subtitle ? text(cx, cy + h / 2 - 10, subtitle, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "middle" }) : ""}</g>`;
}

export function event(cx, cy, r, label, {
  fill = theme.surface,
  stroke = theme.lineStrong,
  size = 12,
  accent = false,
} = {}) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${accent ? theme.accent : stroke}" stroke-width="1.5"/>${text(cx, cy + 4, label, {
    size,
    fill: theme.text,
    weight: 600,
    anchor: "middle",
  })}</g>`;
}

export function database(x, y, w, h, label, {
  subtitle = null,
  fill = theme.surface,
  stroke = theme.line,
} = {}) {
  const ry = Math.min(12, h * 0.14);
  return `<g><path d="M${x} ${y + ry} C${x} ${y - ry / 2} ${x + w} ${y - ry / 2} ${x + w} ${y + ry} V${y + h - ry} C${x + w} ${y + h + ry / 2} ${x} ${y + h + ry / 2} ${x} ${y + h - ry} Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><path d="M${x} ${y + ry} C${x} ${y + ry * 2.7} ${x + w} ${y + ry * 2.7} ${x + w} ${y + ry}" fill="none" stroke="${theme.accent}" stroke-width="1.4"/>${text(x + w / 2, y + h / 2 + (subtitle ? -2 : 5), label, { anchor: "middle", weight: 600 })}${subtitle ? text(x + w / 2, y + h / 2 + 16, subtitle, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "middle" }) : ""}</g>`;
}

export function hexagon(cx, cy, w, h, label, {
  fill = theme.surface,
  stroke = theme.line,
  size = 14,
} = {}) {
  const cut = Math.min(18, w * 0.18);
  const points = `${cx - w / 2 + cut},${cy - h / 2} ${cx + w / 2 - cut},${cy - h / 2} ${cx + w / 2},${cy} ${cx + w / 2 - cut},${cy + h / 2} ${cx - w / 2 + cut},${cy + h / 2} ${cx - w / 2},${cy}`;
  const maxChars = Math.max(6, Math.floor((w * 0.55) / (size * 0.56)));
  const lines = wrapText(label, { maxChars, maxLines: 2 });
  return `<g><polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>${textBlock(cx, cy - (lines.length - 1) * (size + 2) / 2 + 5, lines, {
    size,
    fill: theme.text,
    weight: 600,
    anchor: "middle",
    lineHeight: size + 2,
  })}</g>`;
}

export function connector(points, {
  label = null,
  color = theme.lineStrong,
  dash = null,
  arrow = true,
  width = 1.6,
  labelPosition = null,
  animate = null,
  nodes = false,
  nodeRadius = 5,
  duration = null,
  delay = null,
  labelScale = 1,
  neon = false,
} = {}) {
  if (!Array.isArray(points) || points.length < 2) return "";
  const labelSize = Number((10 * (Number(labelScale) > 0 ? Number(labelScale) : 1)).toFixed(2));
  const heads = resolveArrowheads(arrow);
  const headSize = headScale(width);
  // A thick line ends inside its larger head; the head keeps the endpoint.
  const inset = headSize > 1 ? HEAD_INSET * headSize : 0;
  const drawn = inset ? trimEnds(points, heads.start ? inset : 0, heads.end ? inset : 0) : points;
  const polyline = drawn.map((point) => `${toNumber(point[0])},${toNumber(point[1])}`).join(" ");
  const motion = animate === true ? "flow" : connectorMotions.some((item) => item.id === animate) ? animate : null;
  const timing = motion ? motionTiming({ duration, delay }) : null;
  const timingAttr = timing ? ` style="${timing}"` : "";
  const markerAttrs = {};
  if (motion !== "draw") {
    if (heads.start) markerAttrs["marker-start"] = `url(#${markerFor(color, heads.start, heads.tone, headSize)})`;
    if (heads.end) markerAttrs["marker-end"] = `url(#${markerFor(color, heads.end, heads.tone, headSize)})`;
  }
  const motionDash = motion === "dash" && !dash ? "9 9" : dash;
  const dashAttrs = motionDash ? { "stroke-dasharray": motionDash } : {};
  const baseAttrs = { ...dashAttrs, ...markerAttrs };
  if (motion === "draw") {
    Object.assign(baseAttrs, {
      class: "dt-anim-draw",
      pathLength: 100,
      "stroke-dasharray": "100",
      "stroke-dashoffset": "100",
    });
  } else if (motion === "dash") {
    baseAttrs.class = "dt-anim-dash";
  } else if (motion === "pulse") {
    baseAttrs.class = "dt-anim-pulse";
  }
  if (timing && baseAttrs.class) baseAttrs.style = timing;
  let motionMarkup = "";
  if (motion === "flow") {
    motionMarkup = `<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="${toNumber(width) + 4}" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="10 90" opacity="0.24" class="dt-anim-flow"${timingAttr}/>`;
  } else if (motion === "travel") {
    motionMarkup = `<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="${toNumber(width) + 6}" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="1 99" opacity="0.18" class="dt-anim-travel"${timingAttr}/><polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="${toNumber(width) + 2}" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="1 99" class="dt-anim-travel"${timingAttr}/>`;
  } else if (motion === "draw") {
    const first = points[0];
    const second = points[1];
    const last = points[points.length - 1];
    const previous = points[points.length - 2];
    const startAngle = (Math.atan2(first[1] - second[1], first[0] - second[0]) * 180) / Math.PI;
    const endAngle = (Math.atan2(last[1] - previous[1], last[0] - previous[0]) * 180) / Math.PI;
    motionMarkup = [
      heads.start ? headMarkup(heads.start, first, startAngle, color, timing, headSize) : "",
      heads.end ? headMarkup(heads.end, last, endAngle, color, timing, headSize) : "",
    ].join("");
  }
  const nodeMarkup = (nodes || motion === "node")
    ? points.map((point, index) => `<circle cx="${toNumber(point[0])}" cy="${toNumber(point[1])}" r="${toNumber(nodeRadius)}" fill="${color}"${motion === "node" ? ` class="dt-anim-node" style="${[duration !== null && toNumber(duration) > 0 ? `animation-duration:${Number(toNumber(duration).toFixed(2))}s` : "", `animation-delay:${(toNumber(delay) + index * 0.35).toFixed(2)}s`].filter(Boolean).join(";")}"` : ""}/>`).join("")
    : "";
  let labelMarkup = "";
  if (label) {
    const offset = labelPosition || {};
    let position = [offset.x, offset.y];
    if (offset.x === undefined || offset.y === undefined) {
      let best = [points[0], points[1]];
      let bestLength = -1;
      for (let index = 0; index < points.length - 1; index += 1) {
        const [x1, y1] = points[index];
        const [x2, y2] = points[index + 1];
        const length = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        if (length > bestLength) {
          bestLength = length;
          best = [points[index], points[index + 1]];
        }
      }
      position = [(best[0][0] + best[1][0]) / 2, (best[0][1] + best[1][1]) / 2];
    }
    labelMarkup = text(position[0] + (offset.dx ?? 0), position[1] + (offset.dy ?? -(Math.max(8, labelSize * 0.8) + Math.max(0, toNumber(width) - 2) / 2)), label, {
      size: labelSize,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      anchor: offset.anchor || "middle",
      halo: true,
    });
    // A drawn line reveals its label when the stroke arrives, like its heads.
    if (motion === "draw") labelMarkup = `<g class="dt-anim-draw-head"${timingAttr}>${labelMarkup}</g>`;
  }
  const line = `<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${attrs(baseAttrs)}/>`;
  if (neon) {
    // A neon tube: the line, its heads and motion glow through the shared
    // filter, over a thin light core that follows the same animation. The
    // label stays outside the glow so it keeps sharp.
    const { "marker-start": _start, "marker-end": _end, ...coreAttrs } = baseAttrs;
    const core = `<polyline points="${polyline}" fill="none" stroke="${theme.text}" stroke-width="${Number(Math.max(0.6, toNumber(width) * 0.35).toFixed(2))}" stroke-linejoin="round" stroke-linecap="round" opacity="0.9" ${attrs(coreAttrs)}/>`;
    return `<g><g filter="url(#dt-neon)">${line}${motionMarkup}${core}${nodeMarkup}</g>${labelMarkup}</g>`;
  }
  return `<g>${line}${motionMarkup}${nodeMarkup}${labelMarkup}</g>`;
}

export function group(x, y, w, h, label, {
  stroke = theme.line,
  fill = "none",
  dash = "5 5",
  radius = 12,
} = {}) {
  const labelWidth = Math.max(72, estimateTextWidth(label, 11) + 20);
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-dasharray="${dash}"/><rect x="${x + 14}" y="${y - 10}" width="${labelWidth}" height="20" rx="4" fill="${theme.canvas}"/>${text(x + 22, y + 5, label, { size: 11, fill: theme.textMuted, family: "var(--dt-font-mono)" })}</g>`;
}

export function panel(x, y, w, h, title = "", {
  icon: iconName = null,
  subtitle = null,
  fill = theme.surface,
  stroke = theme.line,
  radius = 12,
} = {}) {
  const parts = [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
  ];
  if (iconName && getIcon(iconName)) {
    parts.push(icon(iconName, { x: x + 16, y: y + 14, size: 18 }));
    parts.push(text(x + 42, y + 27, title, { size: 13, weight: 600 }));
  } else if (title) {
    parts.push(text(x + 16, y + 27, title, { size: 13, weight: 600 }));
  }
  if (subtitle) {
    parts.push(text(x + 16, y + 44, subtitle, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)" }));
  }
  parts.push(`<path d="M${x + 14} ${y + (subtitle ? 54 : 38)} H${x + w - 14}" stroke="${stroke}" stroke-width="1"/>`);
  return `<g>${parts.join("")}</g>`;
}

export function eyebrow(x, y, label, {
  fill = theme.accent,
  anchor = "start",
  size = 10,
} = {}) {
  return text(x, y, String(label).toUpperCase(), {
    size,
    fill,
    family: "var(--dt-font-mono)",
    weight: 500,
    anchor,
    "letter-spacing": "0.16em",
  });
}

export function heading(x, y, label, {
  size = 32,
  fill = theme.text,
  anchor = "start",
  face = "sans",
  weight = 600,
  family = null,
} = {}) {
  const tech = face === "tech";
  const display = face === "display" || face === "neurona" || tech;
  const fontFamily = family || (tech ? "var(--dt-font-tech)" : display ? "var(--dt-font-display)" : "var(--dt-font-sans)");
  return text(x, y, label, {
    size,
    fill,
    weight,
    family: fontFamily,
    anchor,
    "letter-spacing": display ? "0.04em" : "-0.01em",
  });
}

export function tag(x, y, label, {
  color = theme.textMuted,
  fill = "none",
  stroke = theme.line,
  height = 22,
  radius = 11,
} = {}) {
  const width = Math.max(52, estimateTextWidth(label, 10) + 20);
  return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1"/><circle cx="${x + 10}" cy="${y + height / 2}" r="2.5" fill="${color}"/>${text(x + 18, y + height / 2 + 3.5, label, { size: 10, fill: color, family: "var(--dt-font-mono)" })}</g>`;
}

export function legendItem(x, y, {
  color = theme.lineStrong,
  label = "Relationship",
  dash = null,
  arrow = false,
  width = 30,
} = {}) {
  const heads = resolveArrowheads(arrow);
  const markerAttrs = {};
  if (heads.start) markerAttrs["marker-start"] = `url(#${markerFor(color, heads.start, heads.tone)})`;
  if (heads.end) markerAttrs["marker-end"] = `url(#${markerFor(color, heads.end, heads.tone)})`;
  return `<g><line x1="${x}" y1="${y}" x2="${x + width}" y2="${y}" stroke="${color}" stroke-width="1.6" ${dash ? `stroke-dasharray="${dash}"` : ""} ${attrs(markerAttrs)}/>${text(x + width + 9, y + 4, label, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)" })}</g>`;
}

export const motionStyles = `
  @keyframes dt-flow { to { stroke-dashoffset: -100; } }
  @keyframes dt-draw {
    0% { stroke-dashoffset: 100; opacity: 0; }
    7% { opacity: 1; }
    99.9% { stroke-dasharray: 100; stroke-dashoffset: 0; }
    100% { stroke-dasharray: none; stroke-dashoffset: 0; opacity: 1; }
  }
  @keyframes dt-dash { to { stroke-dashoffset: -18; } }
  @keyframes dt-draw-head {
    0%, 92% { opacity: 0; }
    100% { opacity: 1; }
  }
  @keyframes dt-node {
    0%, 100% { transform: scale(1); opacity: 0.72; }
    40% { transform: scale(1.3); opacity: 1; }
  }
  @keyframes dt-pulse {
    0%, 100% { stroke-opacity: 0.55; }
    50% { stroke-opacity: 1; }
  }
  @keyframes dt-travel { to { stroke-dashoffset: -100; } }
  @keyframes dt-reveal {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
  }
  @keyframes dt-appear { from { opacity: 0; } to { opacity: 1; } }
  @keyframes dt-grow { from { transform: scaleY(0); } to { transform: none; } }
  @keyframes dt-stretch { from { transform: scaleX(0); } to { transform: none; } }
  @keyframes dt-arc { from { stroke-dasharray: 0 100; } }
  @keyframes dt-fade { from { opacity: 0; } }
  @keyframes dt-type {
    from { opacity: 1; transform: scaleX(1); }
    to { opacity: 1; transform: scaleX(0); }
  }
  @keyframes dt-caret {
    from { opacity: 1; transform: translateX(0); }
    to { opacity: 1; transform: translateX(var(--dt-caret-x, 0px)); }
  }
  @keyframes dt-caret-rest { from { opacity: 1; } to { opacity: 1; } }
  @keyframes dt-caret-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  .dt-anim-reveal { animation: dt-reveal 0.6s cubic-bezier(0.2, 0, 0, 1) both; }
  .dt-anim-appear { animation: dt-appear 0.01s linear both; }
  .dt-anim-grow { transform-box: fill-box; transform-origin: 50% 100%; animation: dt-grow 0.7s cubic-bezier(0.2, 0, 0, 1) both; }
  .dt-anim-stretch { transform-box: fill-box; transform-origin: 0 50%; animation: dt-stretch 0.9s cubic-bezier(0.2, 0, 0, 1) both; }
  .dt-anim-arc { animation: dt-arc 1s linear both; }
  .dt-anim-fade { animation: dt-fade 0.6s ease-out both; }
  .dt-anim-row { animation: dt-reveal 0.45s cubic-bezier(0.2, 0, 0, 1) both; }
  .dt-anim-type {
    transform-box: fill-box;
    transform-origin: right center;
    animation: dt-type 1s steps(1, end) backwards;
  }
  .dt-anim-caret { animation: dt-caret 1s steps(1, end); }
  .dt-anim-caret-rest { animation: dt-caret-rest 1s linear; }
  .dt-anim-caret-blink { animation: dt-caret-blink 1.1s linear infinite; }
  .dt-anim-flow { animation: dt-flow 3.2s linear infinite; }
  .dt-anim-draw {
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
    animation: dt-draw 4.6s cubic-bezier(0.4, 0, 0.2, 1) 1 both;
  }
  .dt-anim-draw-head {
    opacity: 0;
    animation: dt-draw-head 4.6s cubic-bezier(0.4, 0, 0.2, 1) 1 both;
  }
  .dt-anim-dash { animation: dt-dash 1.8s linear infinite; }
  .dt-anim-node {
    transform-box: fill-box;
    transform-origin: center;
    animation: dt-node 3s ease-in-out infinite;
  }
  .dt-anim-pulse { animation: dt-pulse 2.8s ease-in-out infinite; }
  .dt-anim-travel { animation: dt-travel 3.4s linear infinite; }
  @media (prefers-reduced-motion: reduce) {
    .dt-anim-flow, .dt-anim-travel, .dt-anim-type, .dt-anim-caret, .dt-anim-caret-rest { display: none; }
    .dt-anim-draw, .dt-anim-draw-head, .dt-anim-dash, .dt-anim-node, .dt-anim-pulse, .dt-anim-grow, .dt-anim-stretch, .dt-anim-arc, .dt-anim-fade, .dt-anim-row, .dt-anim-reveal, .dt-anim-appear, .dt-anim-caret-blink { animation: none !important; }
    .dt-anim-draw { stroke-dasharray: none; stroke-dashoffset: 0; opacity: 1; }
    .dt-anim-draw-head { opacity: 1; }
    .dt-anim-pulse { stroke-opacity: 1; }
  }
`.replace(/\s+/g, " ").trim();

/**
 * Loops for the moving parts of `live` illustrations. Added to a document only
 * when it uses them. A turning part turns around the centre of its invisible
 * pivot square. Reduced motion and a still presentation stop them all.
 */
export const artMotionStyles = `
  @keyframes dt-art-spin { to { transform: rotate(360deg); } }
  @keyframes dt-art-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.12; } }
  @keyframes dt-art-pulse { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
  @keyframes dt-art-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes dt-art-sweep { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-16deg); } }
  @keyframes dt-art-charge { 0%, 12% { opacity: 0.12; } 28%, 100% { opacity: 1; } }
  @keyframes dt-art-wink { 0%, 88%, 100% { transform: scaleY(1); } 93% { transform: scaleY(0.1); } }
  @keyframes dt-art-wiggle { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
  @keyframes dt-art-scan { 0%, 100% { transform: translateY(-26px); } 50% { transform: translateY(26px); } }
  .dt-anim-art-spin, .dt-anim-art-slow, .dt-anim-art-turn, .dt-anim-art-sweep, .dt-anim-art-wink, .dt-anim-art-wiggle { transform-box: fill-box; transform-origin: center; }
  .dt-anim-art-spin { animation: dt-art-spin 2.4s linear infinite; }
  .dt-anim-art-slow { animation: dt-art-spin 36s linear infinite; }
  .dt-anim-art-turn { animation: dt-art-spin 12s linear infinite; }
  .dt-anim-art-blink { animation: dt-art-blink 1.8s ease-in-out infinite; }
  .dt-anim-art-pulse { animation: dt-art-pulse 2.4s ease-in-out infinite; }
  .dt-anim-art-float { animation: dt-art-float 4s ease-in-out infinite; }
  .dt-anim-art-sweep { animation: dt-art-sweep 3.2s ease-in-out infinite; }
  .dt-anim-art-charge { animation: dt-art-charge 3s ease-out infinite; }
  .dt-anim-art-wink { animation: dt-art-wink 4.2s ease-in-out infinite; }
  .dt-anim-art-wiggle { animation: dt-art-wiggle 0.9s ease-in-out infinite; }
  .dt-anim-art-scan { animation: dt-art-scan 2.6s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { [class*="dt-anim-art-"] { animation: none !important; } }
`.replace(/\s+/g, " ").trim();

/**
 * Appear animations for rich text (see `richText` in text.js). Added to a
 * document only when it uses them, so other outputs are unchanged.
 * Word, sentence and letter units animate `fill-opacity` and `fill`, which
 * SVG applies to `<tspan>`; the rise effect lifts the whole line.
 */
export const textMotionStyles = `
  @keyframes dt-text-fade { from { fill-opacity: 0; } }
  @keyframes dt-text-ink { from { fill: var(--dt-line); fill-opacity: 0.25; } }
  @keyframes dt-text-type { from { fill-opacity: 0; } to { fill-opacity: 0; } }
  @keyframes dt-text-rise { from { opacity: 0; transform: translateY(10px); } }
  .dt-anim-text-fade { animation: dt-text-fade 0.5s ease-out both; }
  .dt-anim-text-ink { animation: dt-text-ink 0.8s ease-out both; }
  .dt-anim-text-type { animation: dt-text-type 0.01s steps(1, end) backwards; }
  .dt-anim-text-rise { animation: dt-text-rise 0.6s cubic-bezier(0.2, 0, 0, 1) both; }
  @keyframes dt-text-flash { from, to { fill-opacity: 1; } }
  @keyframes dt-text-shift { to { transform: translateX(var(--dt-shift)); } }
  @keyframes dt-text-split { from { opacity: 0; transform: translate(var(--dt-dx), var(--dt-dy)); } }
  @keyframes dt-text-weight { 0% { fill-opacity: 0; stroke-opacity: 0; stroke-width: 0; } 35% { fill-opacity: 1; stroke-opacity: 1; } 55% { stroke-width: 0.075em; } 100% { stroke-width: 0; } }
  .dt-anim-text-flash { animation: dt-text-flash 0.2s steps(1, end) none; }
  .dt-anim-text-marquee, .dt-anim-text-flow { animation: dt-text-shift 4s linear infinite both; }
  .dt-anim-text-split { animation: dt-text-split 0.7s cubic-bezier(0.2, 0, 0, 1) both; }
  .dt-anim-text-weight { animation: dt-text-weight 0.9s ease-out backwards; }
  .dt-rich-text-weight tspan { transition: stroke-width 0.25s ease; }
  .dt-rich-text-weight tspan:hover { stroke-width: 0.07em; }
  @media (prefers-reduced-motion: reduce) {
    .dt-anim-text, .dt-anim-text-rise { animation: none !important; }
  }
`.replace(/\s+/g, " ").trim();

// ── Sheet backgrounds ─────────────────────────────────────────────────────
// A sheet is plain canvas colour by default. `background` on a sheet picks
// "none" (transparent), "dots", "grid" or "coordinates" (the grid with its
// axes numbered in sheet units), and `size` the spacing in px.
export const backgroundPatterns = [
  { id: "solid", label: "Solid", meaning: "The palette's canvas colour", usage: "The default." },
  { id: "none", label: "Transparent", meaning: "No background", usage: "PNG and SVG to place over other designs; video, GIF and PDF fill the canvas colour." },
  { id: "dots", label: "Dots", meaning: "A dot every step", usage: "A quiet technical texture behind cards." },
  { id: "grid", label: "Grid", meaning: "Fine lines every step, stronger every five", usage: "Blueprints and layouts." },
  { id: "coordinates", label: "Coordinates", meaning: "The grid with axes numbered in sheet units", usage: "Plans, maps and positioning by x and y." },
];
export const backgroundPatternIds = backgroundPatterns.map((item) => item.id);
const BACKGROUND_SIZE = { dots: 24, grid: 16, coordinates: 16 };

/** A sheet's `background` (a pattern id, or `{ pattern, size }`) as `{ pattern, size }`. */
export function backgroundOf(value) {
  const pattern = typeof value === "string" ? value : value && typeof value === "object" ? value.pattern : null;
  const id = backgroundPatternIds.includes(pattern) ? pattern : "solid";
  const size = BACKGROUND_SIZE[id] ? Math.round(clamp(toNumber(value && value.size, BACKGROUND_SIZE[id]), 8, 200)) : null;
  return { pattern: id, size };
}

const BACKDROP_REF = /url\(#dt-(bg-(?:dots|grid)-\d+-n?\d+-n?\d+)\)/g;
const signed = (value) => (value < 0 ? `n${-value}` : String(value));
const unsigned = (value) => (value.startsWith("n") ? -Number(value.slice(1)) : Number(value));

/** Patterns for the backdrops a drawing uses, keyed to the drawing's prefix. */
function backdropDefs(source, prefix) {
  const ids = [...new Set([...source.matchAll(BACKDROP_REF)].map((match) => match[1]))];
  return ids.map((id) => {
    const [, kind, size, ox, oy] = id.split("-");
    const s = Number(size);
    const at = `x="${unsigned(ox)}" y="${unsigned(oy)}"`;
    if (kind === "dots") {
      const r = Number(clamp(s / 16, 1, 3).toFixed(1));
      return `<pattern id="${prefix}-${id}" ${at} width="${s}" height="${s}" patternUnits="userSpaceOnUse"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="${theme.line}" fill-opacity="0.6"/></pattern>`;
    }
    // Grid: fine lines every step, a stronger line every five steps.
    const big = s * 5;
    const fine = Array.from({ length: 4 }, (_, index) => (index + 1) * s).map((d) => `M${d} 0V${big}M0 ${d}H${big}`).join("");
    return `<pattern id="${prefix}-${id}" ${at} width="${big}" height="${big}" patternUnits="userSpaceOnUse"><path d="${fine}" fill="none" stroke="${theme.line}" stroke-opacity="0.22" stroke-width="1"/><path d="M0 0V${big}M0 0H${big}" fill="none" stroke="${theme.line}" stroke-opacity="0.5" stroke-width="1"/></pattern>`;
  }).join("");
}

/**
 * The background pattern of a sheet at (x, y), `width` × `height`: empty for
 * "solid" and "none". "coordinates" also numbers every fifth line from the
 * sheet's corner, in sheet units, along the top and left edges.
 */
export function backdrop(x, y, width, height, value) {
  const { pattern, size } = backgroundOf(value);
  if (!size) return "";
  const kind = pattern === "dots" ? "dots" : "grid";
  const ox = Math.round(toNumber(x));
  const oy = Math.round(toNumber(y));
  const w = toNumber(width);
  const h = toNumber(height);
  const fill = `url(#dt-bg-${kind}-${size}-${signed(ox)}-${signed(oy)})`;
  let marks = "";
  if (pattern === "coordinates") {
    const step = size * 5;
    const label = (value, at) => `<text ${at} fill="${theme.line}" font-size="10" font-family="var(--dt-font-mono)" letter-spacing="0.04em">${value}</text>`;
    const parts = [`<path d="M${ox} ${oy}H${ox + w}M${ox} ${oy}V${oy + h}" fill="none" stroke="${theme.lineStrong}" stroke-opacity="0.6" stroke-width="1.5"/>`];
    for (let d = step; d < w - 12; d += step) parts.push(label(d, `x="${ox + d + 3}" y="${oy + 11}"`));
    for (let d = step; d < h - 6; d += step) parts.push(label(d, `x="${ox + 3}" y="${oy + d - 3}"`));
    parts.push(label(0, `x="${ox + 3}" y="${oy + 11}"`));
    marks = parts.join("");
  }
  return `<g class="dt-backdrop" data-background="${pattern}" pointer-events="none"><rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="${fill}"/>${marks}</g>`;
}

export function svg(content, {
  width = 960,
  height = 540,
  title = "GreenSystems diagram",
  description = "Technical diagram rendered with the GreenSystems design system",
  background = theme.canvas,
  idPrefix = "dt",
  className = null,
  fontFace = "",
  fonts = null,
  palette: custom = null,
} = {}) {
  const prefix = uniquePrefix(idPrefix);
  // A custom palette applies to this drawing only: its rule is keyed to this
  // SVG, so inline copies on the same page keep their own colours.
  const own = cleanTheme(custom);
  const markerPaint = own ? { ...markerColors, base: own.lineStrong || markerColors.base, accent: own.accent || markerColors.accent, muted: own.line || markerColors.muted, secondary: own.accentSecondary || markerColors.secondary, text: own.text || markerColors.text, hollow: own.canvas || hollowFill } : markerColors;
  const source = String(content);
  const markerPattern = /url\(#(dt-(?:arrow|head)[a-z0-9-]*)\)/g;
  const markerIds = [...new Set([...source.matchAll(markerPattern)].map((match) => match[1]))];
  const scoped = source.replace(markerPattern, (_, id) => `url(#${prefix}-${id.replace(/^dt-/, "")})`).replaceAll("url(#dt-neon)", `url(#${prefix}-neon)`).replace(BACKDROP_REF, (_, id) => `url(#${prefix}-${id})`);
  // The neon glow reaches past the drawing's edges, so a line along the
  // border keeps its full halo.
  const neonDef = source.includes("url(#dt-neon)")
    ? `<filter id="${prefix}-neon" filterUnits="userSpaceOnUse" x="-200" y="-200" width="${toNumber(width) + 400}" height="${toNumber(height) + 400}" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="wide"/><feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="near"/><feMerge><feMergeNode in="wide"/><feMergeNode in="wide"/><feMergeNode in="near"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    : "";
  const markerDefs = markerIds.map((id) => markerDef(id, prefix, markerPaint)).join("") + neonDef + backdropDefs(source, prefix);
  const style = `
    svg{
      --dt-canvas:#101214;--dt-surface:#171A1C;--dt-surface-raised:#252A2D;
      --dt-line:#62696D;--dt-line-strong:#C7CCCE;--dt-text:#F3F5F5;--dt-text-muted:#92999D;
      --dt-accent:#B9F21D;--dt-accent-secondary:#8DBB18;--dt-danger:#FF6B6B;
      --dt-warning:#F4C95D;--dt-info:#75B9E7;
      --dt-font-display:"Chakra Petch","Space Grotesk",Arial,sans-serif;
      --dt-font-tech:"Lazenby Computer Smooth","Chakra Petch","Space Grotesk",Arial,sans-serif;
      --dt-font-sans:"Space Grotesk",Inter,Arial,sans-serif;
      --dt-font-body:Inter,Arial,sans-serif;--dt-font-mono:"IBM Plex Mono",Consolas,monospace;
      --dt-font-brand:"GreenSystems","Chakra Petch","Space Grotesk",Arial,sans-serif;
      --dt-font-brand-outline:"GreenSystems Outline","GreenSystems","Chakra Petch",Arial,sans-serif;
      ${fontVariables(fonts)}
    }
    @font-face{font-family:"Chakra Petch";src:local("Chakra Petch"),local("Chakra Petch SemiBold");font-display:swap}
    ${fontFace}
    ${own ? `svg[data-dt-palette="${prefix}"]{${themeVariables(own)}}` : ""}
    text{font-kerning:normal}
  `.replace(/\s+/g, " ").trim();
  const motion = source.includes("dt-anim-") ? motionStyles + (source.includes("dt-anim-text") ? textMotionStyles : "") + (source.includes("dt-anim-art-") ? artMotionStyles : "") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${prefix}-title ${prefix}-desc"${own ? ` data-dt-palette="${prefix}"` : ""}${className ? ` class="${escapeXml(className)}"` : ""}><title id="${prefix}-title">${escapeXml(title)}</title><desc id="${prefix}-desc">${escapeXml(description)}</desc><defs>${markerDefs}</defs><style>${style}${motion}</style><rect width="100%" height="100%" fill="${background || "none"}"/>${scoped}</svg>`;
}
