import * as C from "../svg/index.js";
import { getIcon } from "../svg/icons.js";
import { clamp, escapeXml, toNumber, uniquePrefix } from "../svg/utils.js";

export const VERSION = "1.6.0";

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
  };
}

function nodeMarkup(n, { delay = 0 } = {}) {
  const { x, y, width: w, height: h } = n;
  if (C.shapeIds.includes(n.type)) {
    return C.shape(n.type, x, y, w, h, n.label, {
      accent: n.accent,
      subtitle: n.subtitle,
      direction: n.direction,
      side: n.side,
    });
  }
  switch (n.type) {
    case "window": {
      const area = C.windowContentBox(x, y, w, h, { os: n.os });
      return C.windowFrame(x, y, w, h, {
        os: n.os,
        title: n.label,
        icon: n.icon,
        accent: n.accent,
        content: n.subtitle
          ? C.text(area.x + area.width / 2, area.y + area.height / 2 + 4, n.subtitle, { size: 11, fill: C.theme.lineStrong, family: "var(--dt-font-mono)", anchor: "middle" })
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
      });
    case "table":
      return C.keyValueTable(x, y, n.rows, {
        width: w,
        title: n.label,
        accent: n.accent,
        rowHeight: n.rows.length ? Math.max(18, (h - 34) / n.rows.length) : 28,
      });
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
    default:
      return C.rect(x, y, w, h, n.label, {
        accent: n.accent,
        subtitle: n.subtitle,
        icon: n.icon,
        tag: n.tag,
      });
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
 */
export function renderDiagram(spec = {}, { fontFace = "", interactive = false } = {}) {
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
    return wrap("edge", `data-edge="${index}" data-from="${escapeXml(from.id)}" data-to="${escapeXml(to.id)}"`, C.connector(points, {
      label: edge.label || null,
      dash: edge.dashed ? "5 5" : null,
      color: edge.color || (edge.accent ? C.theme.accent : C.theme.lineStrong),
      width: edge.accent ? 2 : 1.6,
      arrow: edge.arrow ?? true,
      // An explicit `animate` wins; `false` keeps one edge static in a build.
      animate: edge.animate || (sequence && edge.animate !== false ? "draw" : null),
      duration: edge.duration ?? (sequence && !edge.animate ? sequence.edgeDuration : null),
      delay: edge.delay ?? (sequence && !edge.animate ? sequence.edgeDelay(edge) : null),
      labelPosition: edge.labelPosition || null,
    }));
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

  const legend = spec.legend && Array.isArray(spec.legend.items) && spec.legend.items.length
    ? C.legend(
      toNumber(spec.legend.x, 40),
      toNumber(spec.legend.y, height - 32),
      spec.legend.items,
      { direction: spec.legend.direction || "horizontal" },
    )
    : "";

  const nodesMarkup = nodes.map((node) => {
    const animated = sequence || node.animate === "reveal";
    const delay = animated ? node.delay ?? (sequence ? sequence.nodeDelay(node.id) : 0) : node.delay ?? 0;
    const markup = nodeMarkup(node, { delay });
    return wrap("node", `data-node="${escapeXml(node.id)}"`, animated ? C.reveal(markup, { delay }) : markup);
  }).join("");

  const body = groupMarkup + edgeMarkup + nodesMarkup + annotationMarkup + legend;
  return C.svg(body, {
    width,
    height,
    title: spec.title || "Dark Technical diagram",
    description: spec.description || "Generated technical diagram",
    idPrefix: "dt",
    fontFace,
    fonts,
  });
}

export function renderHtml(spec = {}, { fontFace = "" } = {}) {
  const title = escapeXml(spec.title || "Dark Technical diagram");
  const description = escapeXml(spec.description || "Diagrama técnico generado con componentes SVG reutilizables.");
  const diagram = renderDiagram(spec, { fontFace });
  const lang = escapeXml(spec.lang || "en");
  const prefix = uniquePrefix("html");
  const css = `
    *{box-sizing:border-box}
    :root{color-scheme:dark;--dt-canvas:#101214;--dt-surface:#171A1C;--dt-line:#62696D;--dt-text:#F3F5F5;--dt-muted:#92999D;--dt-accent:#B9F21D}
    @font-face{font-family:"Chakra Petch";src:local("Chakra Petch"),local("Chakra Petch SemiBold");font-display:swap}
    body{margin:0;background:var(--dt-canvas);color:var(--dt-text);font:14px Inter,Arial,sans-serif;background-image:linear-gradient(rgba(98,105,109,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(98,105,109,.09) 1px,transparent 1px);background-size:64px 64px}
    .shell{max-width:1280px;margin:0 auto;padding:40px 28px 56px}
    .brand{display:flex;align-items:center;gap:12px;margin-bottom:40px}
    .mark{width:32px;height:32px;border:1px solid #62696D;border-radius:8px;display:grid;place-items:center;color:#B9F21D;font:700 13px "IBM Plex Mono",monospace}
    .wordmark{font:600 13px "Chakra Petch","Space Grotesk",Arial,sans-serif;letter-spacing:.2em;color:#F3F5F5}
    .wordmark span{color:#B9F21D}
    .eyebrow{color:#B9F21D;font:10px "IBM Plex Mono",monospace;letter-spacing:.18em;text-transform:uppercase}
    h1{font:600 clamp(28px,4vw,46px) "Chakra Petch","Space Grotesk",Arial,sans-serif;letter-spacing:.02em;margin:12px 0 10px}
    .muted{color:#92999D;margin:0 0 28px;max-width:70ch;line-height:1.6}
    .diagram{border:1px solid #303639;border-radius:16px;overflow:auto;background:#101214;box-shadow:0 24px 80px rgba(0,0,0,.35)}
    .diagram svg{display:block;width:100%;height:auto;min-width:640px}
    .footer{margin-top:16px;display:flex;justify-content:space-between;gap:16px;color:#92999D;font:10px "IBM Plex Mono",monospace;letter-spacing:.08em}
  `.replace(/\s+/g, " ").trim();
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${title}</title><style>${css}</style></head><body><main class="shell" id="${prefix}"><header class="brand"><div class="mark">N</div><div class="wordmark">DARK <span>TECHNICAL</span></div></header><div class="eyebrow">Dark Technical / Generated diagram</div><h1>${title}</h1><p class="muted">${description}</p><section class="diagram" aria-label="Diagram">${diagram}</section><div class="footer"><span>DARK TECHNICAL · v${VERSION}</span><span>SVG · ZERO DEPENDENCIES</span></div></main></body></html>`;
}
