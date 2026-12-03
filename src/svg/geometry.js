// Basic geometric shapes for free composition: ellipse, circle, square,
// triangles, diamond, pentagon, star, cross, ring, semicircle and a free arrow.
// Same contract as shapes.js: (x, y, width, height, label, options).
import { connector, text, textBlock, theme } from "./components.js";
import { attrs, toNumber, wrapText } from "./utils.js";

export const geometryCatalog = [
  { id: "ellipse", label: "Ellipse", meaning: "Area or state", usage: "Soft groupings, states and Venn-style areas." },
  { id: "circle", label: "Circle", meaning: "Point or unit", usage: "Steps, counters and markers. Drawn in the shorter side of the box." },
  { id: "square", label: "Square", meaning: "Unit block", usage: "Equal tiles and grids. Drawn in the shorter side of the box." },
  { id: "triangle", label: "Triangle", meaning: "Level or warning", usage: "Pyramids, hierarchies and attention marks." },
  { id: "right-triangle", label: "Right triangle", meaning: "Slope", usage: "Growth, ramps and gradients." },
  { id: "diamond", label: "Diamond", meaning: "Neutral rhombus", usage: "Markers and milestones that are not decisions." },
  { id: "pentagon", label: "Pentagon", meaning: "Badge", usage: "Labels, badges and five-part models." },
  { id: "star", label: "Star", meaning: "Highlight", usage: "Favourites, ratings and key results." },
  { id: "cross", label: "Cross", meaning: "Plus / addition", usage: "Additions, intersections and medical markers." },
  { id: "ring", label: "Ring", meaning: "Cycle or scope", usage: "Loops, boundaries and focus areas." },
  { id: "semicircle", label: "Semicircle", meaning: "Dome or gauge", usage: "Gauges, arcs and half states." },
  { id: "line-arrow", label: "Arrow", meaning: "Free direction", usage: "A standalone arrow or line that is not tied to two nodes." },
];

export const geometryIds = geometryCatalog.map((item) => item.id);

const round = (value) => Number(toNumber(value).toFixed(2));
const point = (px, py) => `${round(px)},${round(py)}`;

function paint({ accent = false, fill = theme.surface, stroke = theme.line, dash = null } = {}) {
  return attrs({ fill, stroke: accent ? theme.accent : stroke, "stroke-width": 1.5, "stroke-linejoin": "round", "stroke-dasharray": dash });
}

function label(cx, cy, available, value, { subtitle = null, size = 13 } = {}) {
  if (!value && !subtitle) return "";
  const lines = value ? wrapText(value, { maxChars: Math.max(3, Math.floor(available / (size * 0.56))), maxLines: subtitle ? 2 : 3 }) : [];
  const lineHeight = size + 3;
  const height = lines.length * lineHeight + (subtitle ? 14 : 0);
  const start = cy - height / 2 + size * 0.82;
  return (lines.length ? textBlock(round(cx), round(start), lines, { size, weight: 600, anchor: "middle", lineHeight }) : "")
    + (subtitle ? text(round(cx), round(start + lines.length * lineHeight + 9), subtitle, { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "middle" }) : "");
}

const polygon = (points, options) => `<polygon points="${points.map(([px, py]) => point(px, py)).join(" ")}" ${paint(options)}/>`;

function regular(cx, cy, rx, ry, sides, rotation = -Math.PI / 2) {
  return Array.from({ length: sides }, (_, index) => {
    const angle = rotation + (index * 2 * Math.PI) / sides;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  });
}

const renderers = {
  ellipse: (x, y, w, h, value, options) => `<ellipse cx="${round(x + w / 2)}" cy="${round(y + h / 2)}" rx="${round(w / 2)}" ry="${round(h / 2)}" ${paint(options)}/>${label(x + w / 2, y + h / 2, w * 0.72, value, options)}`,
  circle: (x, y, w, h, value, options) => {
    const r = Math.min(w, h) / 2;
    return `<circle cx="${round(x + w / 2)}" cy="${round(y + h / 2)}" r="${round(r)}" ${paint(options)}/>${label(x + w / 2, y + h / 2, r * 1.45, value, options)}`;
  },
  square: (x, y, w, h, value, options) => {
    const side = Math.min(w, h);
    return `<rect x="${round(x + (w - side) / 2)}" y="${round(y + (h - side) / 2)}" width="${round(side)}" height="${round(side)}" rx="6" ${paint(options)}/>${label(x + w / 2, y + h / 2, side - 16, value, options)}`;
  },
  triangle: (x, y, w, h, value, options) => polygon([[x + w / 2, y], [x + w, y + h], [x, y + h]], options) + label(x + w / 2, y + h * 0.66, w * 0.5, value, options),
  "right-triangle": (x, y, w, h, value, options) => polygon([[x, y], [x + w, y + h], [x, y + h]], options) + label(x + w * 0.33, y + h * 0.68, w * 0.42, value, options),
  diamond: (x, y, w, h, value, options) => polygon([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]], options) + label(x + w / 2, y + h / 2, w * 0.5, value, options),
  pentagon: (x, y, w, h, value, options) => {
    // Fit the five points to the box: top vertex at y, base at y + h.
    const raw = regular(0, 0, 1, 1, 5);
    const minY = Math.min(...raw.map(([, py]) => py));
    const maxY = Math.max(...raw.map(([, py]) => py));
    const pts = raw.map(([px, py]) => [x + w / 2 + (px * w) / 2, y + ((py - minY) / (maxY - minY)) * h]);
    return polygon(pts, options) + label(x + w / 2, y + h * 0.56, w * 0.62, value, options);
  },
  star: (x, y, w, h, value, options) => {
    const outer = regular(0, 0, 1, 1, 5);
    const inner = regular(0, 0, 0.42, 0.42, 5, -Math.PI / 2 + Math.PI / 5);
    const raw = outer.flatMap((vertex, index) => [vertex, inner[index]]);
    const minY = Math.min(...raw.map(([, py]) => py));
    const maxY = Math.max(...raw.map(([, py]) => py));
    const pts = raw.map(([px, py]) => [x + w / 2 + (px * w) / 2, y + ((py - minY) / (maxY - minY)) * h]);
    return polygon(pts, options) + label(x + w / 2, y + h * 0.56, w * 0.34, value, { ...options, subtitle: null, size: 11 });
  },
  cross: (x, y, w, h, value, options) => {
    const t = Math.min(w, h) / 3;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const pts = [
      [cx - t / 2, y], [cx + t / 2, y], [cx + t / 2, cy - t / 2], [x + w, cy - t / 2], [x + w, cy + t / 2], [cx + t / 2, cy + t / 2],
      [cx + t / 2, y + h], [cx - t / 2, y + h], [cx - t / 2, cy + t / 2], [x, cy + t / 2], [x, cy - t / 2], [cx - t / 2, cy - t / 2],
    ];
    return polygon(pts, options) + label(cx, cy, t * 1.6, value, { ...options, subtitle: null, size: 11 });
  },
  ring: (x, y, w, h, value, options) => {
    const r = Math.min(w, h) / 2;
    const thickness = Math.max(6, r * 0.28);
    const color = options.accent ? theme.accent : theme.lineStrong;
    return `<circle cx="${round(x + w / 2)}" cy="${round(y + h / 2)}" r="${round(r - thickness / 2)}" fill="none" stroke="${theme.surfaceRaised}" stroke-width="${round(thickness)}"/><circle cx="${round(x + w / 2)}" cy="${round(y + h / 2)}" r="${round(r - thickness / 2)}" fill="none" stroke="${color}" stroke-width="1.5"/>${label(x + w / 2, y + h / 2, (r - thickness) * 1.6, value, options)}`;
  },
  semicircle: (x, y, w, h, value, options) => {
    const rx = w / 2;
    return `<path d="M${point(x, y + h)} A${round(rx)} ${round(h)} 0 0 1 ${point(x + w, y + h)} Z" ${paint(options)}/>${label(x + w / 2, y + h * 0.64, w * 0.6, value, options)}`;
  },
  "line-arrow": (x, y, w, h, value, { direction = "right", accent = false, dash = null } = {}) => {
    const vertical = direction === "up" || direction === "down";
    const cx = x + w / 2;
    const cy = y + h / 2;
    const points = vertical ? [[cx, y], [cx, y + h]] : [[x, cy], [x + w, cy]];
    const reversed = direction === "left" || direction === "up";
    return connector(reversed ? points.reverse() : points, {
      label: value || null,
      color: accent ? theme.accent : theme.lineStrong,
      width: accent ? 2 : 1.6,
      dash,
      arrow: direction === "both" ? "both" : true,
    });
  },
};

/** Render a geometric shape by id. Unknown ids return an empty string. */
export function geometry(id, x, y, w, h, value = "", options = {}) {
  const render = renderers[id];
  return render ? render(toNumber(x), toNumber(y), toNumber(w), toNumber(h), value, options) : "";
}

/** How far each side of a shape sits inside its box at the port. */
export function geometryInsets(id, w, h) {
  const none = { top: 0, right: 0, bottom: 0, left: 0 };
  const side = Math.min(w, h);
  switch (id) {
    case "circle":
    case "square":
    case "ring":
      return { top: (h - side) / 2, bottom: (h - side) / 2, left: (w - side) / 2, right: (w - side) / 2 };
    case "triangle":
      return { ...none, left: w / 4, right: w / 4 };
    case "right-triangle":
      return { ...none, top: h / 2, right: w / 2 };
    case "star":
      return { ...none, left: w * 0.2, right: w * 0.2, bottom: h * 0.18 };
    case "semicircle":
      return { ...none, left: w * 0.07, right: w * 0.07 };
    default:
      return none;
  }
}
