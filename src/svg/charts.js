// Statistical and data-visualization primitives.
// Charts are intentionally two-dimensional, zero-baseline where appropriate,
// and preserve units, ranges and labels supplied by the caller.
import { buildMotion, buildStep, text, theme } from "./components.js";
import { attrs, clamp, escapeXml, toNumber } from "./utils.js";

export const chartPalette = [
  theme.accent,
  theme.lineStrong,
  theme.info,
  theme.warning,
  theme.danger,
  theme.accentSecondary,
];

const DEFAULT_PAD = { left: 40, right: 14, top: 16, bottom: 26 };

/** Seconds a line takes to draw when a chart builds in. */
const LINE_DRAW = 1.4;

/**
 * Share of the drawing time at which the line reaches `share` of its length,
 * for the `dt-anim-draw` easing (cubic-bezier(0.4, 0, 0.2, 1)): a point
 * appears when the line gets to it.
 */
function drawTime(share) {
  const bezier = (s, a, b) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;
    if (bezier(mid, 0, 1) < share) low = mid; else high = mid;
  }
  return bezier((low + high) / 2, 0.4, 0.2);
}

function isSeriesArray(series) {
  return Array.isArray(series) && series.every((item) => Array.isArray(item));
}

function normalizeSeries(series) {
  if (!Array.isArray(series) || !series.length) return [];
  if (isSeriesArray(series)) return series.map((values) => values.map((value) => toNumber(value, 0)));
  return [series.map((value) => toNumber(value, 0))];
}

function flatten(series) {
  return series.flat().filter((value) => Number.isFinite(value));
}

function niceBounds(values, { min = null, max = null } = {}) {
  if (!values.length) return { min: 0, max: 1 };
  let low = min === null ? Math.min(...values) : toNumber(min, Math.min(...values));
  let high = max === null ? Math.max(...values) : toNumber(max, Math.max(...values));
  if (low === high) {
    low -= 1;
    high += 1;
  }
  if (min === null) {
    const span = high - low;
    low -= span * 0.08;
  }
  if (max === null) {
    const span = high - low;
    high += span * 0.08;
  }
  return { min: low, max: high };
}

function scaleY(value, min, max, top, height) {
  const ratio = max === min ? 0.5 : (value - min) / (max - min);
  return top + height - clamp(ratio, 0, 1) * height;
}

function formatNumber(value) {
  const number = toNumber(value, 0);
  const absolute = Math.abs(number);
  if (absolute >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`;
  if (absolute >= 10_000) return `${Math.round(number / 1000)}K`;
  if (Number.isInteger(number)) return String(number);
  return number.toFixed(1);
}

/** Draw a plot frame, horizontal grid and Y labels. Returns the plot rectangle too. */
export function chartFrame(x, y, w, h, {
  min = 0,
  max = 1,
  ticks = 4,
  yFormat = formatNumber,
  grid = true,
  axes = true,
  pad = {},
} = {}) {
  const padding = { ...DEFAULT_PAD, ...pad };
  const plot = {
    x: x + padding.left,
    y: y + padding.top,
    width: Math.max(1, w - padding.left - padding.right),
    height: Math.max(1, h - padding.top - padding.bottom),
    padding,
  };
  const parts = [];
  const steps = Math.max(1, ticks);
  for (let index = 0; index <= steps; index += 1) {
    const ratio = index / steps;
    const lineY = plot.y + plot.height - ratio * plot.height;
    const value = min + ratio * (max - min);
    if (grid) {
      parts.push(`<line x1="${plot.x}" y1="${lineY}" x2="${plot.x + plot.width}" y2="${lineY}" stroke="${theme.line}" stroke-width="1" opacity="${index === 0 ? ".65" : ".22"}"/>`);
    }
    parts.push(text(plot.x - 8, lineY + 3.5, yFormat(value), {
      size: 9,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      anchor: "end",
    }));
  }
  if (axes) {
    parts.push(`<line x1="${plot.x}" y1="${plot.y}" x2="${plot.x}" y2="${plot.y + plot.height}" stroke="${theme.line}" stroke-width="1"/>`);
    parts.push(`<line x1="${plot.x}" y1="${plot.y + plot.height}" x2="${plot.x + plot.width}" y2="${plot.y + plot.height}" stroke="${theme.line}" stroke-width="1"/>`);
  }
  return { markup: `<g>${parts.join("")}</g>`, plot };
}

export function chartTitle(x, y, title, { subtitle = null, width = 300 } = {}) {
  if (!title) return "";
  const parts = [text(x, y, title, { size: 12, weight: 600 })];
  if (subtitle) parts.push(text(x, y + 16, subtitle, { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)" }));
  if (width) parts.push(`<line x1="${x}" y1="${y + (subtitle ? 26 : 10)}" x2="${x + width}" y2="${y + (subtitle ? 26 : 10)}" stroke="${theme.line}" stroke-width="1"/>`);
  return `<g>${parts.join("")}</g>`;
}

export function lineChart(x, y, w, h, series, {
  min = null,
  max = null,
  ticks = 4,
  labels = [],
  colors = chartPalette,
  area = false,
  points = true,
  yFormat = formatNumber,
  title = null,
  motion = null,
} = {}) {
  const normalized = normalizeSeries(series);
  const values = flatten(normalized);
  if (!values.length) return "";
  const bounds = niceBounds(values, { min, max });
  const { markup, plot } = chartFrame(x, y, w, h, { ...bounds, ticks, yFormat });
  const parts = [markup];
  if (title) parts.push(chartTitle(x, y - 8, title));

  normalized.forEach((pointsArray, seriesIndex) => {
    if (pointsArray.length < 2) return;
    const color = colors[seriesIndex % colors.length];
    const coordinates = pointsArray.map((value, index) => {
      const px = plot.x + (index / (pointsArray.length - 1)) * plot.width;
      const py = scaleY(value, bounds.min, bounds.max, plot.y, plot.height);
      return [px, py];
    });
    const path = coordinates.map(([px, py], index) => `${index === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    const lead = seriesIndex * 0.3;
    if (area) {
      parts.push(`<path${buildMotion(motion, "fade", { at: lead + LINE_DRAW * 0.5, duration: 0.8 })} d="${path} L${coordinates[coordinates.length - 1][0].toFixed(1)} ${plot.y + plot.height} L${coordinates[0][0].toFixed(1)} ${plot.y + plot.height} Z" fill="${color}" opacity=".08"/>`);
    }
    parts.push(`<path${buildMotion(motion, "draw", { at: lead, duration: LINE_DRAW })}${motion ? ' pathLength="100"' : ""} d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (points) {
      coordinates.forEach(([px, py], index) => {
        const isLast = index === coordinates.length - 1;
        const reach = lead + LINE_DRAW * drawTime(index / (coordinates.length - 1));
        parts.push(`<circle${buildMotion(motion, "appear", { at: reach })} cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isLast ? 3 : 2}" fill="${isLast ? color : theme.canvas}" stroke="${color}" stroke-width="1.3"/>`);
      });
    }
  });

  if (labels.length) {
    labels.forEach((label, index) => {
      const px = plot.x + (labels.length === 1 ? plot.width / 2 : (index / (labels.length - 1)) * plot.width);
      parts.push(text(px, plot.y + plot.height + 15, label, {
        size: 9,
        fill: theme.textMuted,
        family: "var(--dt-font-mono)",
        anchor: "middle",
      }));
    });
  }

  return `<g>${parts.join("")}</g>`;
}

export function areaChart(x, y, w, h, series, opts = {}) {
  return lineChart(x, y, w, h, series, { ...opts, area: true });
}

/**
 * Compact or full bar chart. Signature kept compatible with v1.1:
 * barChart(x, y, values, { width, height, ... })
 */
export function barChart(x, y, values, {
  width = 260,
  height = 120,
  color = theme.accent,
  labels = [],
  colors = null,
  showValues = false,
  max = null,
  title = null,
  yFormat = formatNumber,
  motion = null,
} = {}) {
  if (!Array.isArray(values) || !values.length) return "";
  const data = values.map((value) => toNumber(value, 0));
  const dataMax = max === null ? Math.max(...data, 1) : toNumber(max, 1);
  const bounds = { min: 0, max: dataMax };
  const { markup, plot } = chartFrame(x, y, width, height, { ...bounds, ticks: 4, yFormat });
  const parts = [markup];
  if (title) parts.push(chartTitle(x, y - 8, title));
  const gap = Math.min(8, plot.width / (data.length * 4));
  const barWidth = Math.max(3, (plot.width - gap * (data.length - 1)) / data.length);
  const step = buildStep(motion, data.length);
  data.forEach((value, index) => {
    const barHeight = Math.max(1, (value / (bounds.max || 1)) * plot.height);
    const barX = plot.x + index * (barWidth + gap);
    const barY = plot.y + plot.height - barHeight;
    const barColor = colors?.[index % colors.length] || color;
    parts.push(`<rect${buildMotion(motion, "grow", { at: index * step })} x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="2" fill="${barColor}" opacity="${index === data.length - 1 ? "1" : ".62"}"/>`);
    if (showValues) {
      const label = text(barX + barWidth / 2, barY - 5, formatNumber(value), {
        size: 8,
        fill: theme.textMuted,
        family: "var(--dt-font-mono)",
        anchor: "middle",
      });
      parts.push(motion ? `<g${buildMotion(motion, "fade", { at: index * step + 0.5 })}>${label}</g>` : label);
    }
    if (labels[index] !== undefined) {
      parts.push(text(barX + barWidth / 2, plot.y + plot.height + 14, labels[index], {
        size: 8,
        fill: theme.textMuted,
        family: "var(--dt-font-mono)",
        anchor: "middle",
      }));
    }
  });
  return `<g>${parts.join("")}</g>`;
}

const normalPdf = (value, mean, stdDev) => {
  if (!stdDev) return 0;
  const exponent = -0.5 * ((value - mean) / stdDev) ** 2;
  return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
};

function meanAndStd(values) {
  if (!values.length) return { mean: 0, stdDev: 1 };
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return { mean, stdDev: Math.sqrt(variance) || 1 };
}

/**
 * Histogram with an optional normal curve overlay.
 */
export function histogram(x, y, values, {
  width = 520,
  height = 240,
  bins = 12,
  curve = true,
  labels = true,
  color = theme.lineStrong,
  curveColor = theme.accent,
  title = null,
  yFormat = formatNumber,
} = {}) {
  const data = Array.isArray(values) ? values.map((value) => toNumber(value, 0)) : [];
  if (!data.length) return "";
  const binCount = Math.max(2, Math.min(30, Math.round(bins)));
  let low = Math.min(...data);
  let high = Math.max(...data);
  if (low === high) {
    low -= 1;
    high += 1;
  }
  const span = high - low;
  const binWidth = span / binCount;
  const counts = new Array(binCount).fill(0);
  data.forEach((value) => {
    const index = clamp(Math.floor((value - low) / binWidth), 0, binCount - 1);
    counts[index] += 1;
  });
  const maxCount = Math.max(...counts, 1);
  const { markup, plot } = chartFrame(x, y, width, height, { min: 0, max: maxCount, ticks: 4, yFormat });
  const parts = [markup];
  if (title) parts.push(chartTitle(x, y - 8, title));
  const gap = 2;
  const barWidth = Math.max(2, plot.width / binCount - gap);
  counts.forEach((count, index) => {
    const barHeight = (count / maxCount) * plot.height;
    const barX = plot.x + index * (plot.width / binCount) + gap / 2;
    const barY = plot.y + plot.height - barHeight;
    parts.push(`<rect x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" fill="${theme.surfaceRaised}" stroke="${color}" stroke-width="1"/>`);
  });
  if (curve) {
    const { mean, stdDev } = meanAndStd(data);
    const samples = 120;
    const points = [];
    for (let index = 0; index <= samples; index += 1) {
      const value = low + (index / samples) * span;
      const yValue = normalPdf(value, mean, stdDev) * data.length * binWidth;
      const px = plot.x + (index / samples) * plot.width;
      const py = plot.y + plot.height - clamp(yValue / maxCount, 0, 1) * plot.height;
      points.push([px, py]);
    }
    const path = points.map(([px, py], index) => `${index === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
    parts.push(`<path d="${path}" fill="none" stroke="${curveColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  if (labels) {
    const tickLabels = 5;
    for (let index = 0; index < tickLabels; index += 1) {
      const value = low + (index / (tickLabels - 1)) * span;
      const px = plot.x + (index / (tickLabels - 1)) * plot.width;
      parts.push(text(px, plot.y + plot.height + 16, formatNumber(value), {
        size: 9,
        fill: theme.textMuted,
        family: "var(--dt-font-mono)",
        anchor: "middle",
      }));
    }
  }
  return `<g>${parts.join("")}</g>`;
}

/**
 * Standard normal distribution with 1/2/3 sigma bands.
 * Accepts either `values` (sample) or explicit `mean`/`stdDev`.
 */
export function distributionChart(x, y, {
  width = 520,
  height = 250,
  mean = 0,
  stdDev = 1,
  values = null,
  bands = true,
  labels = true,
  title = null,
  ticks = 7,
} = {}) {
  const sample = Array.isArray(values) && values.length ? meanAndStd(values.map((value) => toNumber(value, 0))) : null;
  const center = sample ? sample.mean : toNumber(mean, 0);
  const sigma = sample ? sample.stdDev : (toNumber(stdDev, 1) || 1);
  const domain = 3.6 * sigma;
  const low = center - domain;
  const high = center + domain;
  const { markup, plot } = chartFrame(x, y, width, height, { min: low, max: high, ticks: 4, yFormat: () => "" });
  const parts = [markup];
  if (title) parts.push(chartTitle(x, y - 8, title));
  const xFor = (value) => plot.x + ((value - low) / (high - low)) * plot.width;
  const yFor = (pdf) => plot.y + plot.height - clamp(pdf / normalPdf(center, center, sigma), 0, 1) * plot.height;
  const samples = 180;
  const curvePoints = [];
  for (let index = 0; index <= samples; index += 1) {
    const value = low + (index / samples) * (high - low);
    curvePoints.push([xFor(value), yFor(normalPdf(value, center, sigma))]);
  }
  const curvePath = curvePoints.map(([px, py], index) => `${index === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  if (bands) {
    [3, 2, 1].forEach((level) => {
      const start = xFor(center - level * sigma);
      const end = xFor(center + level * sigma);
      parts.push(`<rect x="${start.toFixed(1)}" y="${plot.y}" width="${(end - start).toFixed(1)}" height="${plot.height}" fill="${theme.accent}" opacity="${level === 1 ? ".065" : level === 2 ? ".04" : ".02"}"/>`);
    });
  }
  parts.push(`<path d="${curvePath} L${curvePoints[curvePoints.length - 1][0].toFixed(1)} ${plot.y + plot.height} L${curvePoints[0][0].toFixed(1)} ${plot.y + plot.height} Z" fill="${theme.accent}" opacity=".035"/>`);
  parts.push(`<path d="${curvePath}" fill="none" stroke="${theme.text}" stroke-width="2" stroke-linecap="round"/>`);
  [center - 3 * sigma, center - 2 * sigma, center - sigma, center, center + sigma, center + 2 * sigma, center + 3 * sigma].forEach((value) => {
    const px = xFor(value);
    const isCenter = Math.abs(value - center) < 0.0001;
    parts.push(`<line x1="${px.toFixed(1)}" y1="${plot.y + plot.height}" x2="${px.toFixed(1)}" y2="${isCenter ? plot.y + 18 : plot.y + plot.height - 26}" stroke="${isCenter ? theme.textMuted : theme.line}" stroke-width="1" stroke-dasharray="${isCenter ? "4 4" : "3 4"}"/>`);
  });
  const tickCount = Math.max(5, Math.min(9, Math.round(ticks)));
  for (let index = 0; index < tickCount; index += 1) {
    const value = -3 + (index / (tickCount - 1)) * 6;
    const px = xFor(center + value * sigma);
    parts.push(text(px, plot.y + plot.height + 17, `${value > 0 ? "+" : ""}${value}`, {
      size: 9,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      anchor: "middle",
    }));
  }
  if (labels) {
    const labelPairs = [
      [-0.5, "34.13%"], [0.5, "34.13%"],
      [-1.5, "13.59%"], [1.5, "13.59%"],
      [-2.5, "2.14%"], [2.5, "2.14%"],
    ];
    labelPairs.forEach(([offset, label]) => {
      parts.push(text(xFor(center + offset * sigma), plot.y + 12, label, {
        size: 9,
        fill: theme.accent,
        family: "var(--dt-font-mono)",
        anchor: "middle",
      }));
    });
  }
  return `<g>${parts.join("")}</g>`;
}

export function donutChart(cx, cy, radius, segments, {
  thickness = 18,
  centerValue = null,
  centerLabel = null,
  colors = chartPalette,
  trackColor = theme.surfaceRaised,
  motion = null,
  sweep = 1.2,
} = {}) {
  const data = (Array.isArray(segments) ? segments : [])
    .map((segment) => (typeof segment === "number" ? { value: segment } : segment))
    .map((segment) => ({ ...segment, value: Math.max(0, toNumber(segment.value, 0)) }))
    .filter((segment) => segment.value > 0);
  if (!data.length) return "";
  const total = data.reduce((sum, segment) => sum + segment.value, 0);
  const circumference = 2 * Math.PI * radius;
  const parts = [
    `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${trackColor}" stroke-width="${thickness}"/>`,
  ];
  let offset = 0;
  data.forEach((segment, index) => {
    const length = (segment.value / total) * circumference;
    const color = segment.color || colors[index % colors.length];
    if (motion) {
      // Measured in hundredths of the ring, so the sweep can start from nothing.
      const share = (length / circumference) * 100;
      const done = (offset / circumference) * 100;
      parts.push(`<circle${buildMotion(motion, "arc", { at: (done / 100) * sweep, duration: Math.max(0.05, (share / 100) * sweep) })} cx="${cx}" cy="${cy}" r="${radius}" pathLength="100" fill="none" stroke="${color}" stroke-width="${thickness}" stroke-dasharray="${share.toFixed(3)} ${(100 - share).toFixed(3)}" stroke-dashoffset="${(-done).toFixed(3)}" transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt"/>`);
      offset += length;
      return;
    }
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${thickness}" stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt"/>`);
    offset += length;
  });
  if (centerValue !== null || centerLabel !== null) {
    const center = parts.length;
    if (centerValue !== null) {
      parts.push(text(cx, cy + (centerLabel ? -2 : 6), String(centerValue), {
        size: Math.max(14, radius * 0.34),
        weight: 600,
        anchor: "middle",
        family: "var(--dt-font-display)",
      }));
    }
    if (centerLabel) {
      parts.push(text(cx, cy + (centerValue !== null ? 16 : 4), String(centerLabel).toUpperCase(), {
        size: 9,
        fill: theme.textMuted,
        anchor: "middle",
        family: "var(--dt-font-mono)",
        "letter-spacing": "0.1em",
      }));
    }
    if (motion) parts.push(`<g${buildMotion(motion, "fade", { at: sweep * 0.6 })}>${parts.splice(center).join("")}</g>`);
  }
  return `<g>${parts.join("")}</g>`;
}

export function progressBar(x, y, width, value, {
  max = 100,
  label = null,
  color = theme.accent,
  thickness = 8,
  showValue = true,
  motion = null,
} = {}) {
  const ratio = clamp(toNumber(value, 0) / (toNumber(max, 100) || 1), 0, 1);
  const parts = [];
  if (label) {
    parts.push(text(x, y - 4, label, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)" }));
  }
  if (showValue) {
    parts.push(text(x + width, y - 4, `${Math.round(ratio * 100)}%`, {
      size: 10,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      anchor: "end",
    }));
  }
  parts.push(`<rect x="${x}" y="${y + 6}" width="${width}" height="${thickness}" rx="${thickness / 2}" fill="${theme.surfaceRaised}" stroke="${theme.line}" stroke-width="1"/>`);
  parts.push(`<rect${buildMotion(motion, "stretch")} x="${x}" y="${y + 6}" width="${Math.max(thickness, width * ratio).toFixed(1)}" height="${thickness}" rx="${thickness / 2}" fill="${color}"/>`);
  return `<g>${parts.join("")}</g>`;
}

export function legend(x, y, items, {
  direction = "horizontal",
  gap = 18,
  swatch = "line",
} = {}) {
  if (!Array.isArray(items) || !items.length) return "";
  let cursor = 0;
  const parts = items.map((item, index) => {
    const color = item.color || chartPalette[index % chartPalette.length];
    const itemX = direction === "horizontal" ? x + cursor : x;
    const itemY = direction === "horizontal" ? y : y + cursor;
    const swatchMarkup = swatch === "dot"
      ? `<circle cx="${itemX + 4}" cy="${itemY}" r="4" fill="${color}"/>`
      : `<line x1="${itemX}" y1="${itemY}" x2="${itemX + 18}" y2="${itemY}" stroke="${color}" stroke-width="2" ${item.dash ? `stroke-dasharray="${item.dash}"` : ""}/>`;
    const labelWidth = String(item.label).length * 6 + 34;
    cursor += labelWidth + gap;
    return `<g>${swatchMarkup}${text(itemX + 26, itemY + 4, item.label, {
      size: 10,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
    })}</g>`;
  });
  return `<g>${parts.join("")}</g>`;
}

/** Lightweight table for data-heavy dashboards and infographics. */
export function dataTable(x, y, headers, rows, {
  width = 420,
  rowHeight = 26,
  headerHeight = 30,
  accentFirstColumn = true,
  motion = null,
} = {}) {
  if (!Array.isArray(headers) || !headers.length || !Array.isArray(rows)) return "";
  const columnWidth = width / headers.length;
  const parts = [
    `<rect x="${x}" y="${y}" width="${width}" height="${headerHeight + rows.length * rowHeight}" rx="8" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1.5"/>`,
    `<rect x="${x}" y="${y}" width="${width}" height="${headerHeight}" rx="8" fill="${theme.surfaceRaised}" stroke="${theme.line}" stroke-width="1"/>`,
  ];
  headers.forEach((header, index) => {
    parts.push(text(x + 12 + index * columnWidth, y + 19, String(header).toUpperCase(), {
      size: 9,
      fill: theme.textMuted,
      family: "var(--dt-font-mono)",
      "letter-spacing": "0.08em",
    }));
  });
  const step = buildStep(motion, rows.length);
  rows.forEach((row, rowIndex) => {
    const rowY = y + headerHeight + rowIndex * rowHeight;
    const start = parts.length;
    if (rowIndex > 0) {
      parts.push(`<line x1="${x}" y1="${rowY}" x2="${x + width}" y2="${rowY}" stroke="${theme.line}" stroke-width="1" opacity=".45"/>`);
    }
    row.forEach((cell, cellIndex) => {
      parts.push(text(x + 12 + cellIndex * columnWidth, rowY + 18, String(cell), {
        size: 10,
        fill: accentFirstColumn && cellIndex === 0 ? theme.text : theme.textMuted,
        family: cellIndex === 0 ? "var(--dt-font-body)" : "var(--dt-font-mono)",
        weight: cellIndex === 0 ? 600 : 400,
      }));
    });
    if (motion) parts.push(`<g${buildMotion(motion, "row", { at: rowIndex * step })}>${parts.splice(start).join("")}</g>`);
  });
  return `<g>${parts.join("")}</g>`;
}
