// Tables for diagrams and org charts: comparison matrix, RACI, key-value sheet
// and a people roster. All of them draw only from the main palette.
import { buildMotion, buildStep, text, theme } from "./components.js";
import { toNumber } from "./utils.js";

const round = (value) => Number(toNumber(value).toFixed(2));
const mono = "var(--dt-font-mono)";

function fit(value, width, size) {
  const label = String(value ?? "");
  const max = Math.max(3, Math.floor(width / (size * 0.58)));
  const characters = [...label];
  return characters.length > max ? `${characters.slice(0, max - 1).join("")}…` : label;
}

/** Truncation for text drawn `scale` times its size (see `textScale` in render.js). */
const fitter = (scale) => (value, width, size) => fit(value, width, size * (Number(scale) > 0 ? Number(scale) : 1));

/** Card, raised header band and outline shared by every table. */
function frame(x, y, width, height, headerHeight, { accent = false } = {}) {
  const color = accent ? theme.accent : theme.line;
  const header = headerHeight > 0
    ? `<path d="M${x + 8} ${y} H${x + width - 8} Q${x + width} ${y} ${x + width} ${y + 8} V${y + headerHeight} H${x} V${y + 8} Q${x} ${y} ${x + 8} ${y} Z" fill="${theme.surfaceRaised}"/><line x1="${x}" y1="${y + headerHeight}" x2="${x + width}" y2="${y + headerHeight}" stroke="${color}" stroke-width="1"/>`
    : "";
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${theme.surface}"/>${header}<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="none" stroke="${color}" stroke-width="1.5"/>`;
}

/** Groups the parts drawn since `start` into one row that builds in (see `motion`). */
function rowMotion(parts, start, motion, at) {
  if (motion) parts.push(`<g${buildMotion(motion, "row", { at })}>${parts.splice(start).join("")}</g>`);
}

const divider = (x, y, width) => `<line x1="${x + 1}" y1="${round(y)}" x2="${x + width - 1}" y2="${round(y)}" stroke="${theme.surfaceRaised}" stroke-width="1"/>`;

const headerLabel = (x, y, label, anchor = "start") => text(round(x), round(y), String(label).toUpperCase(), {
  size: 9,
  fill: theme.lineStrong,
  family: mono,
  anchor,
  "letter-spacing": "0.08em",
});

/** Height of a table with `rows` rows, for layout before rendering. */
export function tableHeight(rows, { rowHeight = 30, headerHeight = 34 } = {}) {
  return headerHeight + toNumber(rows) * rowHeight;
}

function matrixMark(cx, cy, value) {
  if (value === true || value === "yes") {
    return `<path d="M${round(cx - 5)} ${round(cy + 0.5)} l3.5 3.5 l6.5 -7.5" fill="none" stroke="${theme.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (value === "partial") {
    return `<circle cx="${round(cx)}" cy="${round(cy)}" r="4" fill="none" stroke="${theme.lineStrong}" stroke-width="1.4"/>`;
  }
  if (value === false || value === null || value === undefined || value === "" || value === "no") {
    return `<line x1="${round(cx - 4)}" y1="${round(cy)}" x2="${round(cx + 4)}" y2="${round(cy)}" stroke="${theme.line}" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  return text(round(cx), round(cy + 3.5), String(value), { size: 10, fill: theme.lineStrong, family: mono, anchor: "middle" });
}

/**
 * Comparison matrix: one row per item, one column per option.
 * A cell is `true` (check), `false` (dash), `"partial"` (ring) or a short string.
 * `highlight` marks one column as the recommended option.
 */
export function matrixTable(x, y, {
  columns = [],
  rows = [],
  width = 520,
  labelWidth = null,
  rowHeight = 30,
  headerHeight = 34,
  corner = "",
  highlight = null,
  accent = false,
  textScale = 1,
  motion = null,
} = {}) {
  if (!Array.isArray(columns) || !columns.length || !Array.isArray(rows)) return "";
  const fitText = fitter(textScale);
  const first = labelWidth ?? Math.round(width * 0.36);
  const cell = (width - first) / columns.length;
  const height = tableHeight(rows.length, { rowHeight, headerHeight });
  const parts = [frame(x, y, width, height, headerHeight, { accent })];
  if (highlight !== null && highlight >= 0 && highlight < columns.length) {
    const hx = x + first + highlight * cell;
    parts.push(`<rect x="${round(hx)}" y="${y + headerHeight}" width="${round(cell)}" height="${height - headerHeight - 1}" fill="${theme.surfaceRaised}" opacity="0.55"/>`);
    parts.push(`<line x1="${round(hx)}" y1="${y + 1}" x2="${round(hx + cell)}" y2="${y + 1}" stroke="${theme.accent}" stroke-width="2"/>`);
  }
  if (corner) parts.push(headerLabel(x + 14, y + headerHeight / 2 + 3.5, corner));
  columns.forEach((column, index) => {
    parts.push(headerLabel(x + first + index * cell + cell / 2, y + headerHeight / 2 + 3.5, fitText(column, cell - 8, 9), "middle"));
  });
  const step = buildStep(motion, rows.length);
  rows.forEach((row, rowIndex) => {
    const begin = parts.length;
    const top = y + headerHeight + rowIndex * rowHeight;
    const middle = top + rowHeight / 2;
    if (rowIndex > 0) parts.push(divider(x, top, width));
    parts.push(text(x + 14, round(middle + 4), fitText(row.label, first - 22, 11), { size: 11, weight: 600 }));
    (row.cells || []).slice(0, columns.length).forEach((value, index) => {
      parts.push(matrixMark(x + first + index * cell + cell / 2, middle, value));
    });
    rowMotion(parts, begin, motion, rowIndex * step);
  });
  return `<g>${parts.join("")}</g>`;
}

export const raciRoles = [
  { id: "R", label: "Responsible", meaning: "Does the work" },
  { id: "A", label: "Accountable", meaning: "Owns the outcome; one per row" },
  { id: "C", label: "Consulted", meaning: "Gives input before the work" },
  { id: "I", label: "Informed", meaning: "Told after the work" },
];

function raciChip(cx, cy, value) {
  const letter = String(value ?? "").trim().toUpperCase().slice(0, 1);
  if (!["R", "A", "C", "I"].includes(letter)) {
    return `<circle cx="${round(cx)}" cy="${round(cy)}" r="1.5" fill="${theme.line}"/>`;
  }
  const style = {
    A: { fill: theme.accent, stroke: theme.accent, color: theme.canvas, weight: 700 },
    R: { fill: "none", stroke: theme.lineStrong, color: theme.text, weight: 700 },
    C: { fill: "none", stroke: theme.line, color: theme.lineStrong, weight: 500 },
    I: { fill: "none", stroke: theme.surfaceRaised, color: theme.lineStrong, weight: 500 },
  }[letter];
  return `<rect x="${round(cx - 11)}" y="${round(cy - 9)}" width="22" height="18" rx="4" fill="${style.fill}" stroke="${style.stroke}" stroke-width="1.2"/>${text(round(cx), round(cy + 3.5), letter, { size: 10, fill: style.color, weight: style.weight, family: mono, anchor: "middle" })}`;
}

/**
 * RACI matrix for org charts and operating models.
 * `tasks` are `{ label, assign }`, where `assign` holds one of R, A, C, I or ""
 * per role. With `legend: true` the key is drawn under the table (adds 26 px).
 */
export function raciMatrix(x, y, {
  roles = [],
  tasks = [],
  width = 560,
  labelWidth = null,
  rowHeight = 32,
  headerHeight = 34,
  corner = "Activity",
  legend = false,
  accent = false,
  textScale = 1,
  motion = null,
} = {}) {
  if (!Array.isArray(roles) || !roles.length || !Array.isArray(tasks)) return "";
  const fitText = fitter(textScale);
  const first = labelWidth ?? Math.round(width * 0.38);
  const cell = (width - first) / roles.length;
  const height = tableHeight(tasks.length, { rowHeight, headerHeight });
  const parts = [frame(x, y, width, height, headerHeight, { accent })];
  parts.push(headerLabel(x + 14, y + headerHeight / 2 + 3.5, corner));
  roles.forEach((role, index) => {
    parts.push(headerLabel(x + first + index * cell + cell / 2, y + headerHeight / 2 + 3.5, fitText(role, cell - 8, 9), "middle"));
  });
  const step = buildStep(motion, tasks.length);
  tasks.forEach((task, rowIndex) => {
    const begin = parts.length;
    const top = y + headerHeight + rowIndex * rowHeight;
    const middle = top + rowHeight / 2;
    if (rowIndex > 0) parts.push(divider(x, top, width));
    parts.push(text(x + 14, round(middle + 4), fitText(task.label, first - 22, 11), { size: 11, weight: 600 }));
    roles.forEach((_, index) => {
      parts.push(raciChip(x + first + index * cell + cell / 2, middle, (task.assign || [])[index]));
    });
    rowMotion(parts, begin, motion, rowIndex * step);
  });
  if (legend) {
    const begin = parts.length;
    let cursor = x;
    raciRoles.forEach((role) => {
      parts.push(raciChip(cursor + 11, y + height + 20, role.id));
      parts.push(text(cursor + 28, y + height + 23.5, role.label.toUpperCase(), { size: 9, fill: theme.lineStrong, family: mono, "letter-spacing": "0.08em" }));
      cursor += 28 + role.label.length * 6.4 + 22;
    });
    if (motion) parts.push(`<g${buildMotion(motion, "fade", { at: tasks.length * step + 0.2 })}>${parts.splice(begin).join("")}</g>`);
  }
  return `<g>${parts.join("")}</g>`;
}

/**
 * Key-value sheet for specifications, node details and role descriptions.
 * Rows are `[key, value]` or `{ key, value, accent }`.
 */
export function keyValueTable(x, y, rows = [], {
  width = 320,
  title = null,
  labelWidth = null,
  rowHeight = 28,
  headerHeight = 34,
  accent = false,
  textScale = 1,
  motion = null,
} = {}) {
  if (!Array.isArray(rows)) return "";
  const fitText = fitter(textScale);
  const header = title ? headerHeight : 0;
  const first = labelWidth ?? Math.round(width * 0.4);
  const height = header + rows.length * rowHeight;
  const parts = [frame(x, y, width, height, header, { accent })];
  if (title) {
    parts.push(`<circle cx="${x + 14}" cy="${y + header / 2}" r="3" fill="${accent ? theme.accent : theme.lineStrong}"/>`);
    parts.push(text(x + 24, round(y + header / 2 + 4), fitText(String(title).toUpperCase(), width - 40, 11), { size: 11, weight: 600, family: mono, "letter-spacing": "0.08em" }));
  }
  const step = buildStep(motion, rows.length);
  rows.forEach((row, index) => {
    const begin = parts.length;
    const item = Array.isArray(row) ? { key: row[0], value: row[1] } : row || {};
    const top = y + header + index * rowHeight;
    if (index > 0) parts.push(divider(x, top, width));
    parts.push(text(x + 14, round(top + rowHeight / 2 + 3.5), fitText(String(item.key ?? "").toUpperCase(), first - 20, 9), { size: 9, fill: theme.lineStrong, family: mono, "letter-spacing": "0.08em" }));
    parts.push(text(x + first, round(top + rowHeight / 2 + 4), fitText(item.value, width - first - 14, 11), { size: 11, weight: 600, fill: item.accent ? theme.accent : theme.text }));
    rowMotion(parts, begin, motion, index * step);
  });
  return `<g>${parts.join("")}</g>`;
}

const initials = (name) => String(name || "")
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => [...part][0].toUpperCase())
  .join("");

/**
 * People directory that complements an org chart.
 * `people` are `{ name, role, team, location, status, lead }`.
 * `columns` picks which of role, team and location to show.
 */
export function rosterTable(x, y, people = [], {
  width = 560,
  columns = ["role", "team"],
  rowHeight = 36,
  headerHeight = 34,
  accent = false,
  textScale = 1,
  motion = null,
} = {}) {
  if (!Array.isArray(people)) return "";
  const fitText = fitter(textScale);
  const labels = { role: "Role", team: "Team", location: "Location" };
  const shown = columns.filter((column) => labels[column]);
  const statusWidth = 44;
  const nameWidth = Math.round((width - statusWidth) * (shown.length ? 0.4 : 1));
  const cell = shown.length ? (width - statusWidth - nameWidth) / shown.length : 0;
  const height = tableHeight(people.length, { rowHeight, headerHeight });
  const parts = [frame(x, y, width, height, headerHeight, { accent })];
  parts.push(headerLabel(x + 14, y + headerHeight / 2 + 3.5, "Name"));
  shown.forEach((column, index) => {
    parts.push(headerLabel(x + nameWidth + index * cell, y + headerHeight / 2 + 3.5, labels[column]));
  });
  const step = buildStep(motion, people.length);
  people.forEach((person, index) => {
    const begin = parts.length;
    const top = y + headerHeight + index * rowHeight;
    const middle = top + rowHeight / 2;
    if (index > 0) parts.push(divider(x, top, width));
    parts.push(`<circle cx="${x + 24}" cy="${round(middle)}" r="10" fill="${theme.surfaceRaised}" stroke="${person.lead ? theme.accent : theme.line}" stroke-width="1.2"/>`);
    parts.push(text(x + 24, round(middle + 3), initials(person.name), { size: 8, fill: theme.text, family: mono, anchor: "middle", weight: 600 }));
    parts.push(text(x + 42, round(middle + 4), fitText(person.name, nameWidth - 50, 11), { size: 11, weight: 600 }));
    shown.forEach((column, columnIndex) => {
      parts.push(text(round(x + nameWidth + columnIndex * cell), round(middle + 3.5), fitText(person[column], cell - 10, 10), { size: 10, fill: theme.lineStrong, family: columnIndex === 0 ? "var(--dt-font-body)" : mono }));
    });
    const dotX = x + width - statusWidth / 2;
    parts.push(person.status === "active"
      ? `<circle cx="${round(dotX)}" cy="${round(middle)}" r="4" fill="${theme.accent}"/>`
      : `<circle cx="${round(dotX)}" cy="${round(middle)}" r="3.5" fill="none" stroke="${theme.line}" stroke-width="1.4"/>`);
    rowMotion(parts, begin, motion, index * step);
  });
  return `<g>${parts.join("")}</g>`;
}
