import { database, hexagon, connector, text, svg, theme } from "./components.js";
import { icon, iconTile } from "./icons.js";
import { escapeXml, wrapText } from "./utils.js";

const defaultIcon = (kind) => ({
  api: "cloud-upload",
  worker: "cpu",
  gateway: "network",
  queue: "workflow",
  auth: "shield",
  cache: "layers",
  database: "database",
  monitoring: "activity",
  service: "box",
}[kind] || "box");

export function serviceNode(x, y, {
  name = "Service",
  technology = "",
  width = 190,
  height = 76,
  accent = false,
  kind = "service",
  icon: iconName = null,
  status = null,
} = {}) {
  const stroke = accent ? theme.accent : theme.line;
  const resolvedIcon = iconName || defaultIcon(kind);
  const tile = 32;
  const textX = x + 16 + tile + 11;
  const maxChars = Math.max(8, Math.floor((width - (textX - x) - 14) / 7.6));
  const nameLines = wrapText(name, { maxChars, maxLines: 2 });
  const statusColor = status === "active" ? theme.accent : status === "warning" ? theme.warning : status === "error" ? theme.danger : theme.line;
  return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="9" fill="${theme.surface}" stroke="${stroke}" stroke-width="1.5"/>${accent ? `<rect x="${x}" y="${y + 9}" width="4" height="${height - 18}" rx="2" fill="${theme.accent}"/>` : ""}${iconTile(x + 16, y + (height - tile) / 2, { name: resolvedIcon, size: tile, iconSize: 19, accent })}<text x="${textX}" y="${y + (technology ? 30 : height / 2 + 4)}" font-size="13" fill="${theme.text}" font-weight="600" font-family="var(--dt-font-body)">${escapeXml(nameLines[0])}</text>${nameLines[1] ? `<text x="${textX}" y="${y + (technology ? 44 : height / 2 + 18)}" font-size="13" fill="${theme.text}" font-weight="600" font-family="var(--dt-font-body)">${escapeXml(nameLines[1])}</text>` : ""}${technology ? `<text x="${textX}" y="${y + 51}" font-size="10" fill="${theme.textMuted}" font-family="var(--dt-font-mono)">${escapeXml(technology)}</text>` : ""}${status ? `<circle cx="${x + width - 13}" cy="${y + 13}" r="3.5" fill="${statusColor}"/>` : ""}</g>`;
}

export function dataStore(x, y, {
  name = "Data store",
  technology = "",
  width = 190,
  height = 88,
} = {}) {
  return `<g>${database(x, y, width, height, name)}${technology ? `<text x="${x + width / 2}" y="${y + height - 12}" text-anchor="middle" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)">${escapeXml(technology)}</text>` : ""}</g>`;
}

export function externalSystem(cx, cy, {
  name = "External",
  width = 180,
  height = 76,
  icon: iconName = "globe",
} = {}) {
  return `<g>${hexagon(cx, cy, width, height, name)}${icon(iconName, { x: cx - 8, y: cy - height / 2 - 18, size: 16 })}<text x="${cx}" y="${cy + height / 2 + 16}" text-anchor="middle" fill="${theme.textMuted}" font-size="9" font-family="var(--dt-font-mono)" letter-spacing=".12em">EXTERNAL</text></g>`;
}

export function architectureBoundary(x, y, width, height, label, {
  accent = false,
  icon: iconName = null,
} = {}) {
  const labelWidth = Math.max(100, label.length * 7 + (iconName ? 44 : 18));
  return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="none" stroke="${accent ? theme.accent : theme.line}" stroke-dasharray="6 5"/>${accent ? `<rect x="${x}" y="${y}" width="${width}" height="3" rx="1.5" fill="${theme.accent}"/>` : ""}<rect x="${x + 14}" y="${y - 10}" width="${labelWidth}" height="20" fill="${theme.canvas}" stroke="${accent ? theme.accent : theme.line}"/>${iconName ? icon(iconName, { x: x + 20, y: y - 6, size: 12 }) : ""}${text(x + (iconName ? 38 : 22), y + 4, label, { size: 10, fill: accent ? theme.accent : theme.textMuted, family: "var(--dt-font-mono)" })}</g>`;
}

export function architectureLink(points, opts = {}) {
  return connector(points, opts);
}

export function architecture(content, {
  width = 1150,
  height = 700,
  title = "Software architecture",
  description = "Software system architecture",
} = {}) {
  return svg(content, { width, height, title, description });
}
