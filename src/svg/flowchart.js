import { rect, decision, event, connector, group, text, svg, theme } from "./components.js";
import { icon, iconTile } from "./icons.js";
import { escapeXml } from "./utils.js";

export function processStep(x, y, label, {
  subtitle = null,
  width = 190,
  height = 66,
  accent = false,
  number = null,
  icon: iconName = null,
  tag = null,
} = {}) {
  const parts = [rect(x, y, width, height, label, { accent, subtitle, icon: iconName, tag })];
  if (number !== null) {
    parts.push(`<circle cx="${x + 13}" cy="${y + 13}" r="8" fill="${theme.surfaceRaised}" stroke="${theme.line}"/><text x="${x + 13}" y="${y + 16.5}" font-size="8" fill="${theme.text}" text-anchor="middle" font-family="var(--dt-font-mono)">${escapeXml(number)}</text>`);
  }
  return `<g>${parts.join("")}</g>`;
}

export function decisionNode(cx, cy, label, {
  width = 156,
  height = 92,
  accent = true,
  subtitle = null,
} = {}) {
  return decision(cx, cy, width, height, label, {
    stroke: accent ? theme.accent : theme.line,
    subtitle,
  });
}

export function terminator(cx, cy, label, {
  radius = 34,
  kind = "start",
  icon: iconName = null,
} = {}) {
  if (iconName) {
    return `<g><circle cx="${cx}" cy="${cy}" r="${radius}" fill="${theme.surface}" stroke="${kind === "end" ? theme.accent : theme.lineStrong}" stroke-width="1.5"/>${icon(iconName, { x: cx - radius * 0.42, y: cy - radius * 0.42, size: radius * 0.84 })}${text(cx, cy + radius + 16, label, { size: 11, fill: theme.textMuted, anchor: "middle", family: "var(--dt-font-mono)" })}</g>`;
  }
  return event(cx, cy, radius, label, { stroke: kind === "end" ? theme.accent : theme.lineStrong, accent: kind === "end" });
}

export function swimlane(x, y, width, height, label, {
  fill = "none",
  icon: iconName = null,
  accent = false,
} = {}) {
  const labelWidth = Math.max(90, label.length * 7 + 22);
  return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${fill}" stroke="${accent ? theme.accent : theme.line}" stroke-dasharray="4 5"/><rect x="${x + 12}" y="${y - 11}" width="${labelWidth}" height="22" rx="4" fill="${theme.canvas}" stroke="${accent ? theme.accent : theme.line}"/>${iconName ? icon(iconName, { x: x + 18, y: y - 6, size: 12 }) : ""}${text(x + (iconName ? 36 : 20), y + 4, label, { size: 10, weight: 600, fill: theme.textMuted, family: "var(--dt-font-mono)" })}</g>`;
}

export function flowConnector(points, opts = {}) {
  return connector(points, opts);
}

/** Decision branch label anchored to a connector route. */
export function branchLabel(x, y, label, { color = theme.accent } = {}) {
  return text(x, y, label, {
    size: 10,
    fill: color,
    weight: 600,
    family: "var(--dt-font-mono)",
    anchor: "middle",
    halo: true,
    "letter-spacing": "0.08em",
  });
}

export function flowchart(content, {
  width = 1100,
  height = 650,
  title = "Process flow",
  description = "Workflow diagram",
} = {}) {
  return svg(content, { width, height, title, description });
}
