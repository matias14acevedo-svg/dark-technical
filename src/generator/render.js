import * as C from "../svg/index.js";
import { getIcon } from "../svg/icons.js";
import { clamp, escapeXml, imageSourcePattern, scaleText, toNumber, uniquePrefix } from "../svg/utils.js";
import { geometry, geometryIds, geometryInsets } from "../svg/geometry.js";
import { caption, richText, textColors } from "../svg/text.js";
import { fitToFormat } from "./formats.js";
import { isPaged, mergePages } from "./pages.js";
import { pageColors } from "../svg/theme.js";
import { logoAccent, logoLight, logoSize } from "../svg/logo.js";

export const VERSION = "2.0.0";

const box = (node) => ({
  x: toNumber(node.x, 0),
  y: toNumber(node.y, 0),
  width: Math.max(24, toNumber(node.width, 180)),
  height: Math.max(24, toNumber(node.height, 64)),
});

/**
 * How far each side of a non-rectangular shape sits inside its bounding box
 * at the port, so connectors end on the outline instead of in the air.
 */
function portInsets(node) {
  const { width: w, height: h } = box(node);
  const none = { top: 0, right: 0, bottom: 0, left: 0 };
  if (geometryIds.includes(node.type)) return geometryInsets(node.type, w, h);
  switch (node.type) {
    case "parallelogram":
    case "trapezoid": {
      const skew = Math.min(h * 0.35, w * 0.18) / 2;
      return { ...none, left: skew, right: skew };
    }
    case "manual-input":
      return { ...none, top: Math.min(h * 0.3, 18) / 2 };
    case "document":
      return { ...none, bottom: Math.min(10, h * 0.16) };
    case "multi-document": {
      const offset = clamp(Math.min(w, h) * 0.08, 4, 8);
      return { ...none, bottom: Math.min(10, (h - offset * 2) * 0.16) };
    }
    case "step":
      return { ...none, left: Math.min(h / 2, w * 0.2) };
    case "merge":
      return { ...none, left: w / 4, right: w / 4 };
    case "callout":
      return { ...none, bottom: Math.min(12, h * 0.25) };
    default:
      return none;
  }
}

function port(node, side) {
  const { x, y, width, height } = box(node);
  const inset = portInsets(node);
  switch (side) {
    case "top": return [x + width / 2, y + inset.top];
    case "bottom": return [x + width / 2, y + height - inset.bottom];
    case "left": return [x + inset.left, y + height / 2];
    default: return [x + width - inset.right, y + height / 2];
  }
}

const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * Orthogonal edge routing with automatic port selection.
 * The route leaves a node at its boundary and enters the target at its boundary.
 */
export function routeEdge(from, to, { fromPort = "auto", toPort = "auto", points = null } = {}) {
  if (Array.isArray(points) && points.length >= 2) return points.map(([x, y]) => [toNumber(x), toNumber(y)]);
  const a = box(from);
  const b = box(to);
  const acx = a.x + a.width / 2;
  const acy = a.y + a.height / 2;
  const bcx = b.x + b.width / 2;
  const bcy = b.y + b.height / 2;
  const dx = bcx - acx;
  const dy = bcy - acy;
  const horizontal = Math.abs(dx) >= Math.abs(dy);

  let startSide = fromPort;
  let endSide = toPort;
  if (startSide === "auto") startSide = horizontal ? (dx >= 0 ? "right" : "left") : (dy >= 0 ? "bottom" : "top");
  if (endSide === "auto") endSide = opposite[startSide];

  const start = port(from, startSide);
  const end = port(to, endSide);

  const startHorizontal = startSide === "left" || startSide === "right";
  const endHorizontal = endSide === "left" || endSide === "right";

  if (startHorizontal && endHorizontal) {
    if (Math.abs(start[1] - end[1]) < 1) return [start, end];
    const midX = (start[0] + end[0]) / 2;
    return [start, [midX, start[1]], [midX, end[1]], end];
  }
  if (!startHorizontal && !endHorizontal) {
    if (Math.abs(start[0] - end[0]) < 1) return [start, end];
    const midY = (start[1] + end[1]) / 2;
    return [start, [start[0], midY], [end[0], midY], end];
  }

  // Mixed orientations: leave and enter along the port normal with a
  // short offset, then connect the offset points with one bend.
  const gap = 18;
  const startOffset = [
    start[0] + (startSide === "right" ? gap : startSide === "left" ? -gap : 0),
    start[1] + (startSide === "bottom" ? gap : startSide === "top" ? -gap : 0),
  ];
  const endOffset = [
    end[0] + (endSide === "right" ? gap : endSide === "left" ? -gap : 0),
    end[1] + (endSide === "bottom" ? gap : endSide === "top" ? -gap : 0),
  ];
  const corner = startHorizontal
    ? [endOffset[0], startOffset[1]]
    : [startOffset[0], endOffset[1]];
  return [start, startOffset, corner, endOffset, end];
}

function normalizeNode(node) {
  return {
    id: String(node.id),
    label: String(node.label || node.id || ""),
    subtitle: node.subtitle ? String(node.subtitle) : null,
    type: node.type || "rect",
    accent: Boolean(node.accent),
    icon: node.icon && getIcon(node.icon) ? node.icon : null,
    tag: node.tag || null,
    status: node.status || null,
    kind: node.kind || null,
    technology: node.technology || null,
    fields: Array.isArray(node.fields) ? node.fields : [],
    rows: Array.isArray(node.rows) ? node.rows : [],
    lines: Array.isArray(node.lines) ? node.lines : [],
    os: node.os || "macos",
    typing: Boolean(node.typing),
    speed: node.speed === undefined ? null : toNumber(node.speed, 22),
    prompt: node.prompt === undefined ? null : String(node.prompt),
    direction: node.direction || "right",
    side: node.side || "left",
    animate: node.animate === "reveal" ? "reveal" : null,
    delay: node.delay === undefined || node.delay === null ? null : toNumber(node.delay, 0),
    width: toNumber(node.width, 180),
    height: toNumber(node.height, 64),
    x: toNumber(node.x, 0),
    y: toNumber(node.y, 0),
    raw: node,
  };
}

/** Chart and table colours: the palette's lime, silver, lime dark, white and grey. */
const seriesColors = [C.theme.accent, C.theme.lineStrong, C.theme.accentSecondary, C.theme.text, C.theme.line];
const list = (value) => (Array.isArray(value) ? value : []);
const cell = (value) => (value === null || value === undefined ? "" : String(value));

/** Matrix cells written as text in JSON or in the editor. */
function matrixValue(value) {
  if (typeof value === "boolean") return value;
  const word = cell(value).trim().toLowerCase();
  if (["yes", "sí", "si", "true", "✓", "x"].includes(word)) return true;
  if (["no", "false", "-", "—", ""].includes(word)) return false;
  if (["partial", "parcial", "~", "½"].includes(word)) return "partial";
  return cell(value);
}

/** A node's `textScale` (1 = the component's own sizes), kept between 0.5 and 4. */
/** Line width of a connection: its own `thickness` (0.5 to 12 px), else 2 for an accent and 1.6. */
function edgeWidth(edge) {
  const own = toNumber((edge.raw || edge).thickness, 0);
  if (own > 0) return Math.min(12, Math.max(0.5, own));
  if (neonOf(edge)) return 2.4;
  return edge.accent ? 2 : 1.6;
}

/** Palette colours a neon connection can glow in; `true` is the accent. */
export const neonColors = ["accent", "accentSecondary", "text", "lineStrong"];

/** The palette id a connection glows in, or null when it is not neon. */
function neonOf(edge) {
  const value = (edge.raw || edge).neon;
  if (value === true) return "accent";
  return neonColors.includes(value) ? value : null;
}

const textScaleOf = (raw) => clamp(toNumber(raw && raw.textScale, 1) || 1, 0.5, 4);

/**
 * Build-in timing for a chart or table node with `"grow": true`: its parts
 * start just after the node itself appears. Null leaves it still.
 */
const growOf = (n, delay) => (n.raw && n.raw.grow === true ? { delay: toNumber(delay, 0) + 0.25, step: 0.12 } : null);

function chartCard(n, delay = 0) {
  const { x, y, width: w, height: h, raw } = n;
  const motion = growOf(n, delay);
  const kind = raw.chart || "bar";
  const k = textScaleOf(raw);
  const parts = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${C.theme.surface}" stroke="${n.accent ? C.theme.accent : C.theme.line}" stroke-width="1.5"/>`];
  parts.push(C.text(x + 16, y + 10 + 14 * k, n.label, { size: 12 * k, weight: 600 }));
  if (n.subtitle) parts.push(C.text(x + 16, y + 10 + 29 * k, n.subtitle, { size: 9 * k, fill: C.theme.lineStrong, family: "var(--dt-font-mono)" }));
  const top = y + (n.subtitle ? 14 + 38 * k : 14 + 24 * k);
  const head = parts.length;
  const area = { x: x + 12, y: top, w: Math.max(40, w - 24), h: Math.max(30, y + h - top - 10) };
  const values = list(raw.values);
  const labels = list(raw.labels).map(cell);
  const numbers = values.map((value) => (Array.isArray(value) ? value.map((item) => toNumber(item, 0)) : toNumber(value, 0)));
  switch (kind) {
    case "line":
    case "area":
      parts.push(C.lineChart(area.x, area.y, area.w, area.h, numbers, { labels, colors: seriesColors, area: kind === "area", motion }));
      break;
    case "donut": {
      const flat = numbers.map((value) => (Array.isArray(value) ? value[0] || 0 : value));
      const radius = Math.max(12, Math.min(area.h / 2, (labels.length ? area.w * 0.45 : area.w) / 2) - 10);
      const cx = labels.length ? area.x + radius + 10 : area.x + area.w / 2;
      const cy = area.y + area.h / 2;
      const total = flat.reduce((sum, value) => sum + Math.max(0, value), 0);
      parts.push(C.donutChart(cx, cy, radius, flat.map((value, index) => ({ value, color: seriesColors[index % seriesColors.length] })), {
        thickness: Math.max(6, radius * 0.28),
        centerValue: raw.center !== undefined ? String(raw.center) : null,
        motion,
      }));
      const legendX = cx + radius + 22;
      const rowHeight = Math.min(22, area.h / Math.max(1, labels.length));
      const legendStep = C.buildStep(motion, labels.length);
      labels.forEach((item, index) => {
        const rowY = cy - (labels.length * rowHeight) / 2 + index * rowHeight + rowHeight / 2;
        const share = total ? Math.round((Math.max(0, flat[index] || 0) / total) * 100) : 0;
        const begin = parts.length;
        parts.push(`<circle cx="${legendX}" cy="${rowY.toFixed(1)}" r="4" fill="${seriesColors[index % seriesColors.length]}"/>`);
        parts.push(C.text(legendX + 12, rowY + 3.5, item, { size: 10, fill: C.theme.text }));
        parts.push(C.text(x + w - 16, rowY + 3.5, `${share}%`, { size: 10, fill: C.theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" }));
        if (motion) parts.push(`<g${C.buildMotion(motion, "row", { at: index * legendStep })}>${parts.splice(begin).join("")}</g>`);
      });
      break;
    }
    case "progress": {
      const max = toNumber(raw.max, 100) || 100;
      const flat = numbers.map((value) => (Array.isArray(value) ? value[0] || 0 : value));
      const rowHeight = Math.max(26, area.h / Math.max(1, flat.length));
      const barStep = C.buildStep(motion, flat.length, { span: 1.2 });
      flat.forEach((value, index) => {
        const own = motion ? { ...motion, delay: motion.delay + index * barStep } : null;
        parts.push(C.progressBar(area.x + 4, area.y + 12 + index * rowHeight, area.w - 8, value, { max, label: labels[index] || null, color: index === 0 ? C.theme.accent : C.theme.lineStrong, motion: own }));
      });
      break;
    }
    default: {
      const flat = numbers.map((value) => (Array.isArray(value) ? value[0] || 0 : value));
      parts.push(C.barChart(area.x, area.y, flat, { width: area.w, height: area.h, labels, color: C.theme.accent, motion }));
    }
  }
  return `<g>${parts.slice(0, head).join("")}${scaleText(parts.slice(head).join(""), k)}</g>`;
}

function iconNode(n) {
  const { x, y, width: w, height: h, raw } = n;
  const name = n.icon || "box";
  const room = raw.caption ? 20 : 0;
  const size = Math.max(16, Math.min(w, h - room));
  const ix = x + (w - size) / 2;
  const iy = y + (h - room - size) / 2;
  const variant = raw.variant || "tile";
  let art;
  if (variant === "plain") art = C.icon(name, { x: ix, y: iy, size, tone: n.accent ? "accent" : "mono", title: n.label });
  else if (variant === "badge") art = C.iconBadge(ix + size / 2, iy + size / 2, size / 2, { name, iconSize: Math.round(size * 0.52), stroke: n.accent ? C.theme.accent : C.theme.line });
  else art = C.iconTile(ix, iy, { name, size, iconSize: Math.round(size * 0.56), accent: n.accent, radius: Math.max(6, size * 0.2) });
  return `<g>${art}${raw.caption ? caption(x + w / 2, y + h - 4, n.label) : ""}</g>`;
}

/**
 * An uploaded or linked picture. `fit` is "contain" (whole image, default)
 * or "cover" (fills the box, cropped); `border` draws a frame. A missing or
 * unsupported source draws an empty frame with the label.
 */
function imageNode(n) {
  const { x, y, width: w, height: h, raw } = n;
  const src = typeof raw.src === "string" && imageSourcePattern.test(raw.src) ? raw.src : null;
  const stroke = n.accent ? C.theme.accent : C.theme.line;
  if (!src) {
    return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.theme.surface}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="6 5"/>${C.text(x + w / 2, y + h / 2 + 4, n.label, { size: 11, fill: C.theme.lineStrong, family: "var(--dt-font-mono)", anchor: "middle" })}</g>`;
  }
  const fit = raw.fit === "cover" ? "xMidYMid slice" : "xMidYMid meet";
  const frame = raw.border ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${stroke}" stroke-width="1.5"/>` : "";
  return `<g><image x="${x}" y="${y}" width="${w}" height="${h}" href="${escapeXml(src)}" preserveAspectRatio="${fit}"><title>${escapeXml(n.label)}</title></image>${frame}</g>`;
}

/**
 * A line illustration (monitor, processor, satellite…). The subtitle is written
 * on the drawing where it has room for it; `caption` puts the label under it;
 * `draw` traces the lines when the node appears; `live` keeps its moving parts going.
 */
function illustrationNode(n, delay) {
  const { x, y, width: w, height: h, raw } = n;
  const room = raw.caption ? 22 : 0;
  const drawing = C.illustration(raw.art, x, y, w, Math.max(16, h - room), {
    accent: n.accent,
    title: n.label,
    text: n.subtitle,
    draw: raw.draw === true,
    live: raw.live === true,
    ports: Array.isArray(raw.ports) ? raw.ports : null,
    delay,
    ...(toNumber(raw.duration, 0) > 0 ? { duration: toNumber(raw.duration, 0) } : {}),
  });
  // A transparent box so a click inside the open line art still picks the node.
  const hit = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" stroke="none"/>`;
  return `<g>${hit}${drawing}${raw.caption ? caption(x + w / 2, y + h - 4, n.label) : ""}</g>`;
}

function tableNode(n, delay = 0) {
  const { x, y, width: w, height: h, raw } = n;
  const motion = growOf(n, delay);
  const columns = list(raw.columns).map(cell);
  const data = list(raw.data).map((row) => list(row));
  const textScale = textScaleOf(raw);
  const header = Math.max(34, Math.round(22 + 12 * textScale));
  const rowHeight = (count) => Math.max(20, (h - header) / Math.max(1, count));
  switch (n.type) {
    case "data-table":
      return scaleText(C.dataTable(x, y, columns, data.map((row) => row.map(cell)), { width: w, headerHeight: header, rowHeight: rowHeight(data.length), motion }), textScale);
    case "matrix":
      return scaleText(C.matrixTable(x, y, {
        columns: columns.slice(1),
        corner: columns[0] || "",
        rows: data.map((row) => ({ label: cell(row[0]), cells: row.slice(1).map(matrixValue) })),
        width: w,
        headerHeight: header,
        rowHeight: rowHeight(data.length),
        highlight: Number.isInteger(raw.highlight) ? raw.highlight : null,
        accent: n.accent,
        textScale,
        motion,
      }), textScale);
    case "raci":
      return scaleText(C.raciMatrix(x, y, {
        roles: columns.slice(1),
        corner: columns[0] || "Activity",
        tasks: data.map((row) => ({ label: cell(row[0]), assign: row.slice(1).map(cell) })),
        width: w,
        headerHeight: header,
        rowHeight: rowHeight(data.length) - (raw.legend ? 26 / Math.max(1, data.length) : 0),
        legend: Boolean(raw.legend),
        accent: n.accent,
        textScale,
        motion,
      }), textScale);
    default: {
      const people = list(raw.people).filter((person) => person && typeof person === "object");
      const shown = ["role", "team", "location"].filter((key) => people.some((person) => person[key]));
      return scaleText(C.rosterTable(x, y, people, { width: w, headerHeight: header, rowHeight: rowHeight(people.length), columns: shown.length ? shown : ["role"], accent: n.accent, textScale, motion }), textScale);
    }
  }
}

function nodeMarkup(n, { delay = 0 } = {}) {
  const { x, y, width: w, height: h } = n;
  if (geometryIds.includes(n.type)) {
    return geometry(n.type, x, y, w, h, n.label, { accent: n.accent, subtitle: n.subtitle, direction: n.direction });
  }
  if (C.shapeIds.includes(n.type)) {
    return C.shape(n.type, x, y, w, h, n.label, {
      accent: n.accent,
      subtitle: n.subtitle,
      direction: n.direction,
      side: n.side,
    });
  }
  switch (n.type) {
    case "text": {
      const raw = n.raw;
      return richText(x, y, w, h, n.label, {
        size: raw.size,
        weight: raw.weight,
        font: raw.font,
        color: raw.color && textColors[raw.color] ? raw.color : n.accent ? "accent" : "text",
        align: raw.align,
        valign: raw.valign,
        lineHeight: raw.lineHeight,
        tracking: raw.tracking,
        uppercase: Boolean(raw.uppercase),
        marks: raw.marks,
        motion: raw.textMotion,
        baseDelay: delay,
      });
    }
    case "icon":
      return iconNode(n);
    case "image":
      return imageNode(n);
    case "illustration":
      return illustrationNode(n, delay);
    case "chart":
      return chartCard(n, delay);
    case "data-table":
    case "matrix":
    case "raci":
    case "roster":
      return tableNode(n, delay);
    case "window": {
      const area = C.windowContentBox(x, y, w, h, { os: n.os });
      return C.windowFrame(x, y, w, h, {
        os: n.os,
        title: n.label,
        icon: n.icon,
        accent: n.accent,
        content: n.subtitle
          ? scaleText(C.text(area.x + area.width / 2, area.y + area.height / 2 + 4, n.subtitle, { size: 11, fill: C.theme.lineStrong, family: "var(--dt-font-mono)", anchor: "middle" }), textScaleOf(n.raw))
          : "",
      });
    }
    case "terminal":
      return C.terminal(x, y, w, h, {
        os: n.os,
        title: n.label,
        lines: n.lines,
        typing: n.typing,
        accent: n.accent,
        delay: delay + 0.4,
        ...(n.speed === null ? {} : { speed: n.speed }),
        ...(n.prompt === null ? {} : { prompt: n.prompt }),
        ...(n.icon ? { icon: n.icon } : {}),
        // The terminal lays out its lines for its font size, so it scales natively.
        ...(textScaleOf(n.raw) !== 1 ? { fontSize: Number((12 * textScaleOf(n.raw)).toFixed(2)) } : {}),
      });
    case "table": {
      const textScale = textScaleOf(n.raw);
      const header = Math.max(34, Math.round(22 + 12 * textScale));
      return scaleText(C.keyValueTable(x, y, n.rows, {
        width: w,
        title: n.label,
        accent: n.accent,
        headerHeight: header,
        textScale,
        rowHeight: n.rows.length ? Math.max(18, (h - header) / n.rows.length) : 28,
        motion: growOf(n, delay),
      }), textScale);
    }
    case "decision":
      return C.decision(x + w / 2, y + h / 2, w, h, n.label, {
        stroke: n.accent === false ? C.theme.line : C.theme.accent,
      });
    case "event":
      return C.event(x + w / 2, y + h / 2, Math.min(w, h) / 2, n.label, {
        stroke: n.accent ? C.theme.accent : C.theme.lineStrong,
        accent: n.accent,
      });
    case "database":
      return C.database(x, y, w, h, n.label, { subtitle: n.subtitle });
    case "hexagon":
      return C.hexagon(x + w / 2, y + h / 2, w, h, n.label);
    case "entity":
      return C.entity(x, y, w, h, n.label, {
        fields: n.fields,
        accent: n.accent,
      });
    case "service":
      return C.serviceNode(x, y, {
        name: n.label,
        technology: n.technology || n.subtitle || "",
        width: w,
        height: h,
        accent: n.accent,
        kind: n.kind || "service",
        icon: n.icon,
        status: n.status,
      });
    case "person":
      return C.personCard(x, y, {
        name: n.label,
        role: n.subtitle || "",
        width: w,
        height: h,
        accent: n.accent,
        icon: n.icon,
      });
    case "metric":
      return C.metricCard(x, y, {
        label: n.subtitle || "Metric",
        value: n.label,
        width: w,
        height: h,
        icon: n.icon,
        accent: n.accent,
      });
    default: {
      // `textScale` grows the card's label, subtitle and icon together.
      const k = textScaleOf(n.raw);
      return C.rect(x, y, w, h, n.label, {
        accent: n.accent,
        subtitle: n.subtitle,
        icon: n.icon,
        tag: n.tag,
        ...(k !== 1 ? { labelSize: Math.round(14 * k * 10) / 10, subtitleSize: Math.round(11 * k * 10) / 10, iconSize: Math.round(clamp(h * 0.44, 24, 34) * Math.min(k, (h * 0.8) / clamp(h * 0.44, 24, 34))) } : {}),
      });
    }
  }
}

/**
 * Build choreography for `"motion": "build"`.
 * Nodes enter level by level from the roots (nodes without incoming edges),
 * and each edge is drawn after its source has appeared.
 */
export function buildSequence(nodes, edges, motion) {
  const preset = typeof motion === "string" ? motion : motion && motion.preset;
  if (preset !== "build") return null;
  const step = Math.max(0.1, toNumber(motion.step, 0.5));
  const start = Math.max(0, toNumber(motion.start, 0.2));
  const ids = nodes.map((node) => node.id);
  const known = new Set(ids);
  const links = edges.filter((edge) => edge && known.has(edge.from) && known.has(edge.to) && edge.from !== edge.to);
  const targets = new Set(links.map((edge) => edge.to));
  const depth = new Map();
  let queue = ids.filter((id) => !targets.has(id));
  if (!queue.length && ids.length) queue = [ids[0]];
  for (const id of queue) depth.set(id, 0);
  while (queue.length) {
    const id = queue.shift();
    for (const edge of links) {
      if (edge.from === id && !depth.has(edge.to)) {
        depth.set(edge.to, depth.get(id) + 1);
        queue.push(edge.to);
      }
    }
    // A cycle with no entry point is unreachable from the roots: start it too.
    if (!queue.length) {
      const orphan = ids.find((candidate) => !depth.has(candidate));
      if (orphan) {
        depth.set(orphan, 0);
        queue.push(orphan);
      }
    }
  }
  const round = (value) => Number(value.toFixed(2));
  const nodeDelay = (id) => round(start + (depth.get(id) || 0) * step);
  return {
    step,
    depth,
    nodeDelay,
    edgeDelay: (edge) => round(nodeDelay(edge.from) + 0.2),
    edgeDuration: round(Math.max(0.3, step * 0.8)),
  };
}

/**
 * `interactive: true` wraps every node, edge and group in an addressable
 * `<g>` (`data-node`, `data-edge`, `data-group`) for the interactive export
 * and for editors. The wrappers do not change how the diagram looks.
 *
 * `format` ("1:1", "16:9", "9:16", "3:4", "4:5") fits the whole diagram,
 * centred and unstretched, into that frame (see formats.js). `padding` is in
 * output pixels.
 */
/** Frames and names of the sheets of a merged document, drawn behind its content. */
function sheetMarkup(sheets) {
  return sheets.map((sheet) => {
    const name = sheet.name ? `${String(sheet.index + 1).padStart(2, "0")} · ${sheet.name}` : String(sheet.index + 1).padStart(2, "0");
    const clear = C.backgroundOf(sheet.background).pattern === "none";
    return `<g class="dt-sheet" data-sheet="${sheet.index}"><rect x="${sheet.x}" y="${sheet.y}" width="${sheet.width}" height="${sheet.height}" fill="${clear ? "none" : C.theme.canvas}" stroke="${C.theme.line}" stroke-width="1"${clear ? ` stroke-dasharray="4 4"` : ""}/>${C.backdrop(sheet.x, sheet.y, sheet.width, sheet.height, sheet.background)}${C.text(sheet.x, sheet.y - 14, name.toUpperCase(), { size: 12, fill: C.theme.lineStrong, family: "var(--dt-font-mono)", "letter-spacing": "0.12em" })}</g>`;
  }).join("");
}

/**
 * Render a specification as one SVG document. A document with `pages` renders
 * every sheet on one canvas (see pages.js); render one sheet with
 * `renderDiagram(pageSpec(doc, index))`.
 */
export function renderDiagram(spec = {}, { fontFace = "", interactive = false, format = null, padding = null, inset = null, sheets = null, cues = null } = {}) {
  if (isPaged(spec)) {
    const merged = mergePages(spec, { buildSequence });
    return renderDiagram(merged.spec, { fontFace, interactive, format, padding, inset, sheets: merged.sheets, cues });
  }
  // `cues` (an array) collects the markup of every node and edge, for the
  // sound timeline (see sound.js). It does not change the drawing.
  const collect = (entry) => {
    if (cues && entry.markup) cues.push(entry);
    return entry.markup;
  };
  const wrap = (kind, attributes, markup) => (interactive && markup ? `<g class="dt-${kind}" ${attributes}>${markup}</g>` : markup);
  const fonts = spec.fonts && typeof spec.fonts === "object" ? spec.fonts : null;
  const width = toNumber(spec.width, 1100);
  const height = toNumber(spec.height, 680);
  const rawNodes = Array.isArray(spec.nodes) ? spec.nodes : [];
  const nodes = rawNodes.map(normalizeNode).filter((node) => node.id);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edges = Array.isArray(spec.edges) ? spec.edges : [];
  const sequence = buildSequence(nodes, edges, spec.motion);

  const groupMarkup = (spec.groups || [])
    .map((item, index) => (item && item.label ? wrap("group", `data-group="${index}"`, C.group(
      toNumber(item.x, 0),
      toNumber(item.y, 0),
      toNumber(item.width, 100),
      toNumber(item.height, 100),
      String(item.label),
      item.accent ? { stroke: C.theme.accent } : {},
    )) : "")).join("");

  const edgeMarkup = edges.map((edge, index) => {
    const from = edge ? byId.get(edge.from) : null;
    const to = edge ? byId.get(edge.to) : null;
    if (!from || !to) return "";
    const points = routeEdge(from, to, {
      fromPort: edge.fromPort || "auto",
      toPort: edge.toPort || "auto",
      points: edge.points,
    });
    return wrap("edge", `data-edge="${index}" data-from="${escapeXml(from.id)}" data-to="${escapeXml(to.id)}"`, collect({ kind: "edge", raw: edge, neon: Boolean(neonOf(edge)), markup: C.connector(points, {
      label: edge.label || null,
      dash: edge.dashed ? "5 5" : null,
      color: neonOf(edge) ? textColors[neonOf(edge)] : edge.color || (edge.accent ? C.theme.accent : C.theme.lineStrong),
      neon: Boolean(neonOf(edge)),
      width: edgeWidth(edge),
      arrow: edge.arrow ?? true,
      // An explicit `animate` wins; `false` keeps one edge static in a build.
      animate: edge.animate || (sequence && edge.animate !== false ? "draw" : null),
      duration: edge.duration ?? (sequence && !edge.animate ? sequence.edgeDuration : null),
      delay: edge.delay ?? (sequence && !edge.animate ? sequence.edgeDelay(edge) : null),
      labelPosition: edge.labelPosition || null,
      labelScale: textScaleOf(edge),
    }) }));
  }).join("");

  const annotationMarkup = (spec.annotations || [])
    .filter((annotation) => annotation && annotation.text)
    .map((annotation) => C.text(
      toNumber(annotation.x, 0),
      toNumber(annotation.y, 0),
      String(annotation.text),
      {
        size: toNumber(annotation.size, 10),
        fill: annotation.accent ? C.theme.accent : C.theme.textMuted,
        family: annotation.mono === false ? "var(--dt-font-body)" : "var(--dt-font-mono)",
        anchor: annotation.anchor || "start",
        "letter-spacing": annotation.tracking || "0.04em",
      },
    )).join("");

  // One legend per specification; a merged document carries one per sheet.
  const legend = (Array.isArray(spec.legend) ? spec.legend : [spec.legend])
    .filter((item) => item && Array.isArray(item.items) && item.items.length)
    .map((item) => C.legend(
      toNumber(item.x, 40),
      toNumber(item.y, height - 32),
      item.items,
      { direction: item.direction || "horizontal" },
    ))
    .join("");

  const nodesMarkup = nodes.map((node) => {
    const animated = sequence || node.animate === "reveal";
    const delay = animated ? node.delay ?? (sequence ? sequence.nodeDelay(node.id) : 0) : node.delay ?? 0;
    const markup = nodeMarkup(node, { delay });
    const own = toNumber((node.raw || node).duration, 0);
    const duration = own > 0 ? own : null;
    return wrap("node", `data-node="${escapeXml(node.id)}"`, collect({ kind: "node", raw: node.raw || node, type: node.type, markup: animated ? C.reveal(markup, { delay, duration }) : markup }));
  }).join("");

  // The sheet's background pattern, in sheet units (see `backdrop`).
  const backdrop = sheets ? "" : C.backdrop(0, 0, width, height, spec.background);
  const content = (sheets ? sheetMarkup(sheets) : backdrop) + groupMarkup + edgeMarkup + nodesMarkup + annotationMarkup + legend;
  const frame = format ? fitToFormat(width, height, format, { padding, inset }) : null;
  const body = frame ? `<g transform="translate(${frame.x} ${frame.y}) scale(${frame.scale})">${content}</g>` : content;
  return C.svg(body, {
    width: frame ? frame.width : width,
    height: frame ? frame.height : height,
    title: spec.title || "GreenSystems diagram",
    description: spec.description || "Generated technical diagram",
    // Sheets sit on a slightly lighter desk so their edges read.
    ...(sheets ? { background: C.theme.surface } : C.backgroundOf(spec.background).pattern === "none" ? { background: "none" } : {}),
    idPrefix: "dt",
    fontFace,
    fonts,
    // A custom palette recolours this diagram only.
    palette: spec.theme || null,
  });
}

export function renderHtml(spec = {}, { fontFace = "", format = null } = {}) {
  const title = escapeXml(spec.title || "GreenSystems diagram");
  const description = escapeXml(spec.description || "Diagrama técnico generado con componentes SVG reutilizables.");
  const diagram = renderDiagram(spec, { fontFace, format });
  const lang = escapeXml(spec.lang || "en");
  const prefix = uniquePrefix("html");
  const css = `
    *{box-sizing:border-box}
    :root{color-scheme:dark;--dt-canvas:#101214;--dt-surface:#171A1C;--dt-line:#62696D;--dt-text:#F3F5F5;--dt-muted:#92999D;--dt-accent:#B9F21D}
    @font-face{font-family:"Chakra Petch";src:local("Chakra Petch"),local("Chakra Petch SemiBold");font-display:swap}
    body{margin:0;background:var(--dt-canvas);color:var(--dt-text);font:14px Inter,Arial,sans-serif;background-image:linear-gradient(rgba(98,105,109,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(98,105,109,.09) 1px,transparent 1px);background-size:64px 64px}
    .shell{max-width:1280px;margin:0 auto;padding:40px 28px 56px}
    .brand{display:flex;align-items:center;gap:12px;margin-bottom:40px}
    .logo{display:block;width:auto;height:28px}
    .logo-a{fill:#B9F21D}
    .logo-l{fill:#F3F5F5}
    .eyebrow{color:#B9F21D;font:10px "IBM Plex Mono",monospace;letter-spacing:.18em;text-transform:uppercase}
    h1{font:600 clamp(28px,4vw,46px) "Chakra Petch","Space Grotesk",Arial,sans-serif;letter-spacing:.02em;margin:12px 0 10px}
    .muted{color:#92999D;margin:0 0 28px;max-width:70ch;line-height:1.6}
    .diagram{border:1px solid #303639;border-radius:16px;overflow:auto;background:#101214;box-shadow:0 24px 80px rgba(0,0,0,.35)}
    .diagram svg{display:block;width:100%;height:auto;min-width:640px}
    .footer{margin-top:16px;display:flex;justify-content:space-between;gap:16px;color:#92999D;font:10px "IBM Plex Mono",monospace;letter-spacing:.08em}
  `.replace(/\s+/g, " ").trim();
  // A custom palette dresses the page around the diagram too.
  const colors = pageColors(spec.theme);
  const themed = colors ? `:root{color-scheme:${colors.scheme}}body{background-color:${colors.canvas};color:${colors.text};background-image:linear-gradient(${colors.grid} 1px,transparent 1px),linear-gradient(90deg,${colors.grid} 1px,transparent 1px)}.logo-l{fill:${colors.text}}.logo-a{fill:${colors.accent}}.eyebrow{color:${colors.accent}}.muted,.footer{color:${colors.muted}}.diagram{border-color:${colors.subtle};background:${colors.canvas};box-shadow:0 24px 80px ${colors.shadow}}` : "";
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="${colors ? colors.scheme : "dark"}"><title>${title}</title><style>${css}${themed}</style></head><body><main class="shell" id="${prefix}"><header class="brand"><svg class="logo" viewBox="0 0 ${logoSize.width} ${logoSize.height}" role="img" aria-label="GreenSystems"><path class="logo-a" fill-rule="evenodd" d="${logoAccent}"/><path class="logo-l" fill-rule="evenodd" d="${logoLight}"/></svg></header><div class="eyebrow">GreenSystems / Generated diagram</div><h1>${title}</h1><p class="muted">${description}</p><section class="diagram" aria-label="Diagram">${diagram}</section><div class="footer"><span>GREENSYSTEMS · v${VERSION}</span><span>SVG · ZERO DEPENDENCIES</span></div></main></body></html>`;
}
