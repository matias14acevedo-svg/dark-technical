import { text, svg, theme, panel } from "./components.js";
import { icon, iconTile } from "./icons.js";
import { escapeXml, wrapText } from "./utils.js";

// Kept for backwards compatibility with v1.1 imports. Charts now live in charts.js.
export { barChart } from "./charts.js";

const safe = (value) => escapeXml(value);

export function metricCard(x, y, {
  label = "Metric",
  value = "—",
  delta = "",
  trend = "neutral",
  unit = "",
  width = 220,
  height = 112,
  icon: iconName = null,
  accent = false,
} = {}) {
  const color = trend === "up" ? theme.accent : trend === "down" ? theme.danger : theme.textMuted;
  const stroke = accent ? theme.accent : theme.line;
  const parts = [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="${theme.surface}" stroke="${stroke}" stroke-width="1.5"/>`,
    text(x + 16, y + 25, safe(label).toUpperCase(), { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)" }),
  ];
  if (iconName) {
    parts.push(iconTile(x + width - 46, y + 14, { name: iconName, size: 30, iconSize: 18, accent }));
  }
  parts.push(`<text x="${x + 16}" y="${y + 67}" fill="${theme.text}" font-size="29" font-weight="600" font-family="var(--dt-font-display)">${safe(value)}<tspan font-size="13" fill="${theme.textMuted}"> ${safe(unit)}</tspan></text>`);
  if (delta) {
    parts.push(text(x + 16, y + 92, `${trend === "up" ? "↑" : trend === "down" ? "↓" : "•"} ${delta}`, { size: 10, fill: color, family: "var(--dt-font-mono)" }));
  }
  return `<g>${parts.join("")}</g>`;
}

export function statusBadge(x, y, label, {
  status = "neutral",
  width = null,
  icon: iconName = null,
} = {}) {
  const colors = {
    healthy: theme.accent,
    warning: theme.warning,
    critical: theme.danger,
    neutral: theme.textMuted,
  };
  const color = colors[status] || colors.neutral;
  const labelWidth = Math.max(72, [...String(label)].length * 6.6 + (iconName ? 38 : 22));
  const w = width || labelWidth;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="24" rx="12" fill="${theme.surfaceRaised}" stroke="${color}" stroke-width="1"/>${iconName ? icon(iconName, { x: x + 8, y: y + 5, size: 14 }) : `<circle cx="${x + 11}" cy="${y + 12}" r="3" fill="${color}"/>`}${text(x + (iconName ? 28 : 20), y + 16, label, { size: 10, fill: theme.text, family: "var(--dt-font-mono)" })}</g>`;
}

export function sparkline(x, y, values, {
  width = 160,
  height = 42,
  color = theme.accent,
  showArea = false,
  showLast = true,
} = {}) {
  if (!Array.isArray(values) || values.length < 2) return "";
  const numbers = values.map((value) => Number(value)).filter(Number.isFinite);
  if (numbers.length < 2) return "";
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const range = max - min || 1;
  const points = numbers.map((value, index) => [x + (index * width) / (numbers.length - 1), y + height - ((value - min) / range) * height]);
  const polyline = points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  return `<g>${showArea ? `<polygon points="${x},${y + height} ${polyline} ${x + width},${y + height}" fill="${color}" opacity=".08"/>` : ""}<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${showLast ? `<circle cx="${points[points.length - 1][0].toFixed(1)}" cy="${points[points.length - 1][1].toFixed(1)}" r="3" fill="${color}"/>` : ""}</g>`;
}

export function dashboardPanel(x, y, width, height, title, opts = {}) {
  return panel(x, y, width, height, title, opts);
}

/** Compact comparison list used inside panels. */
export function rankedList(x, y, items, { width = 260, rowHeight = 32, color = theme.accent } = {}) {
  if (!Array.isArray(items) || !items.length) return "";
  const max = Math.max(...items.map((item) => Number(item.value) || 0), 1);
  return `<g>${items.map((item, index) => {
    const rowY = y + index * rowHeight;
    const barWidth = ((Number(item.value) || 0) / max) * (width - 120);
    return `<text x="${x}" y="${rowY}" fill="${theme.text}" font-size="11" font-family="var(--dt-font-body)">${safe(item.label)}</text>${text(x + width, rowY, String(item.value), { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end" })}<rect x="${x}" y="${rowY + 5}" width="${width}" height="4" rx="2" fill="${theme.surfaceRaised}"/><rect x="${x}" y="${rowY + 5}" width="${Math.max(2, barWidth).toFixed(1)}" height="4" rx="2" fill="${color}"/>`;
  }).join("")}</g>`;
}

export function dashboard(content, {
  width = 1150,
  height = 680,
  title = "Technical dashboard",
  description = "Operational dashboard",
} = {}) {
  return svg(content, { width, height, title, description });
}

export { wrapText };
