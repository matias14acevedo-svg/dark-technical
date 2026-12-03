// Application windows with macOS or Windows chrome, and terminals that can
// type their commands. Chrome is drawn in the main palette: no red, yellow or
// green window buttons, and no operating-system logos.
import { text, theme } from "./components.js";
import { icon, getIcon } from "./icons.js";
import { toNumber } from "./utils.js";

export const windowSystems = ["macos", "windows"];

export const terminalTones = ["output", "strong", "muted", "accent"];

const round = (value) => Number(toNumber(value).toFixed(2));
const seconds = (value) => `${round(value)}s`;
const titleBarHeight = { macos: 30, windows: 32 };
const cornerRadius = { macos: 10, windows: 7 };

const system = (os) => (windowSystems.includes(os) ? os : "macos");

/** Content area inside a window: `{ x, y, width, height }`. */
export function windowContentBox(x, y, w, h, { os = "macos" } = {}) {
  const bar = titleBarHeight[system(os)];
  return { x, y: y + bar, width: w, height: h - bar };
}

function macosControls(x, y, bar, active) {
  const cy = y + bar / 2;
  return [0, 1, 2].map((index) => {
    const live = active && index === 2;
    return `<circle cx="${x + 16 + index * 16}" cy="${cy}" r="4.5" fill="${live ? theme.accent : theme.surfaceRaised}" stroke="${live ? theme.accent : theme.line}" stroke-width="1"/>`;
  }).join("");
}

function windowsControls(x, y, w, bar) {
  const cy = y + bar / 2;
  const slot = 38;
  const right = x + w - 6;
  const close = right - slot / 2;
  const maximize = close - slot;
  const minimize = maximize - slot;
  return `<g fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M${minimize - 5} ${cy} h10" stroke="${theme.lineStrong}"/><rect x="${maximize - 4.5}" y="${cy - 4.5}" width="9" height="9" rx="1" stroke="${theme.lineStrong}"/><path d="M${close - 4.5} ${cy - 4.5} l9 9 M${close + 4.5} ${cy - 4.5} l-9 9" stroke="${theme.text}"/></g>`;
}

/**
 * Window frame. `content` is markup already positioned in the document; use
 * `windowContentBox()` to get the area below the title bar.
 */
export function windowFrame(x, y, w, h, {
  os = "macos",
  title = "",
  content = "",
  icon: iconName = null,
  active = true,
  accent = false,
  fill = theme.canvas,
  titleFace = "sans",
} = {}) {
  const platform = system(os);
  const bar = titleBarHeight[platform];
  const r = cornerRadius[platform];
  const border = accent ? theme.accent : theme.line;
  const family = titleFace === "tech" ? "var(--dt-font-tech)" : titleFace === "mono" ? "var(--dt-font-mono)" : "var(--dt-font-sans)";
  const titleColor = active ? theme.text : theme.lineStrong;
  // The tech face is caps-only and narrow: it needs more size and tracking.
  const titleSize = titleFace === "tech" ? 14 : 11;
  const tracking = titleFace === "tech" ? { "letter-spacing": "0.08em" } : {};
  const parts = [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`,
    `<path d="M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + bar} H${x} V${y + r} Q${x} ${y} ${x + r} ${y} Z" fill="${theme.surface}"/>`,
    `<line x1="${x}" y1="${y + bar}" x2="${x + w}" y2="${y + bar}" stroke="${theme.surfaceRaised}" stroke-width="1"/>`,
  ];
  if (platform === "macos") {
    parts.push(macosControls(x, y, bar, active));
    if (title) parts.push(text(x + w / 2, y + bar / 2 + titleSize * 0.36, title, { size: titleSize, weight: 600, fill: titleColor, family, anchor: "middle", ...tracking }));
  } else {
    let titleX = x + 14;
    if (iconName && getIcon(iconName)) {
      parts.push(icon(iconName, { x: x + 12, y: y + bar / 2 - 7, size: 14 }));
      titleX = x + 34;
    }
    if (title) parts.push(text(titleX, y + bar / 2 + titleSize * 0.36, title, { size: titleSize, weight: 500, fill: titleColor, family, ...tracking }));
    parts.push(windowsControls(x, y, w, bar));
  }
  parts.push(content);
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${border}" stroke-width="1.5"/>`);
  return `<g>${parts.join("")}</g>`;
}

const defaultPrompt = { macos: "$", windows: ">" };

function normalizeLine(line, prompt) {
  if (typeof line === "string") return { kind: "output", text: line, tone: "output" };
  const item = line || {};
  if (item.banner !== undefined) return { kind: "banner", text: String(item.banner) };
  if (item.command !== undefined) {
    return { kind: "command", text: String(item.command), prompt: String(item.prompt ?? prompt) };
  }
  return {
    kind: "output",
    text: String(item.text ?? ""),
    tone: terminalTones.includes(item.tone) ? item.tone : "output",
  };
}

const toneColor = {
  output: theme.lineStrong,
  strong: theme.text,
  muted: theme.line,
  accent: theme.accent,
};

function clip(value, columns) {
  const characters = [...value];
  return characters.length > columns ? `${characters.slice(0, Math.max(1, columns - 1)).join("")}…` : value;
}

/** Rows, columns and timing for a terminal, shared by rendering and duration. */
function layoutTerminal(w, h, { os, lines, prompt, fontSize, lineHeight, padding, typing, speed, delay, pause }) {
  const platform = system(os);
  const bar = titleBarHeight[platform];
  const advance = fontSize * 0.6;
  const columns = Math.max(8, Math.floor((w - padding * 2) / advance));
  const rowsAvailable = Math.max(1, Math.floor((h - bar - padding * 2 + (lineHeight - fontSize)) / lineHeight));
  let items = (Array.isArray(lines) ? lines : []).map((line) => normalizeLine(line, prompt ?? defaultPrompt[platform]));
  // A terminal shows its latest output: keep the tail when the lines do not fit.
  const rowsOf = (item) => (item.kind === "banner" ? 2 : 1);
  while (items.length > 1 && items.reduce((sum, item) => sum + rowsOf(item), 0) > rowsAvailable) items = items.slice(1);

  let clock = Math.max(0, toNumber(delay, 0.4));
  let row = 0;
  const placed = items.map((item) => {
    const entry = { ...item, row };
    row += rowsOf(item);
    if (item.kind === "command") {
      const promptLength = [...item.prompt].length + 1;
      entry.text = clip(item.text, columns - promptLength);
      entry.length = [...entry.text].length;
      entry.start = clock;
      entry.duration = typing ? entry.length / speed : 0;
      clock += entry.duration + (typing ? pause : 0);
      entry.end = entry.start + entry.duration;
    } else {
      if (item.kind === "output") entry.text = clip(item.text, columns);
      entry.start = clock;
      clock += typing ? 0.12 : 0;
    }
    return entry;
  });
  return { platform, bar, advance, columns, items: placed, total: typing ? clock : 0 };
}

const terminalDefaults = {
  os: "macos",
  lines: [],
  prompt: null,
  fontSize: 12,
  padding: 16,
  typing: false,
  speed: 22,
  delay: 0.4,
  pause: 0.35,
};

/** Seconds a typing terminal takes to finish, for sequencing other motion. */
export function terminalDuration(w, h, options = {}) {
  const merged = { ...terminalDefaults, ...options };
  merged.lineHeight = options.lineHeight ?? Math.round(merged.fontSize * 1.6);
  merged.speed = Math.max(1, toNumber(merged.speed, 22));
  return round(layoutTerminal(w, h, merged).total);
}

/**
 * Terminal window.
 *
 * `lines` accepts:
 *   "text"                          output
 *   { text, tone }                  output; tone is output, strong, muted or accent
 *   { command, prompt }             a command after a prompt
 *   { banner }                      a two-row title in the tech face
 *
 * `typing: true` types each command at `speed` characters per second and
 * shows the output after it. It plays once; with reduced motion, or in a
 * renderer without CSS animation, the terminal shows its final state.
 */
export function terminal(x, y, w, h, options = {}) {
  const merged = { ...terminalDefaults, title: "", cursor: true, active: true, accent: false, icon: "terminal", ...options };
  merged.lineHeight = options.lineHeight ?? Math.round(merged.fontSize * 1.6);
  merged.speed = Math.max(1, toNumber(merged.speed, 22));
  merged.pause = Math.max(0, toNumber(merged.pause, 0.35));
  const { fontSize, lineHeight, padding, typing } = merged;
  const layout = layoutTerminal(w, h, merged);
  const { bar, advance, items } = layout;
  const left = x + padding;
  const baseline = (row) => round(y + bar + padding + fontSize * 0.82 + row * lineHeight);
  const mono = "var(--dt-font-mono)";
  const caretHeight = round(fontSize * 1.2);
  const caretTop = (row) => round(baseline(row) - fontSize * 0.92);
  const caret = (cx, row, extra) => `<rect x="${round(cx)}" y="${caretTop(row)}" width="${round(advance)}" height="${caretHeight}" fill="${theme.accent}"${extra}/>`;
  const appear = (markup, at) => (typing ? `<g class="dt-anim-appear" style="animation-delay:${seconds(at)}">${markup}</g>` : markup);

  const commands = items.filter((item) => item.kind === "command");
  const parts = [];
  items.forEach((item) => {
    if (item.kind === "banner") {
      parts.push(appear(text(left, round(baseline(item.row) + lineHeight * 0.72), item.text, {
        size: round(fontSize * 1.7),
        fill: theme.text,
        family: "var(--dt-font-tech)",
        "letter-spacing": "0.06em",
      }), item.start));
      return;
    }
    if (item.kind === "output") {
      parts.push(appear(text(left, baseline(item.row), item.text, { size: fontSize, fill: toneColor[item.tone], family: mono, weight: 400, "xml:space": "preserve" }), item.start));
      return;
    }
    const promptWidth = ([...item.prompt].length + 1) * advance;
    const textX = round(left + promptWidth);
    const width = round(item.length * advance);
    parts.push(appear(text(left, baseline(item.row), item.prompt, { size: fontSize, fill: theme.accent, family: mono, weight: 600 }), item.start));
    const typed = typing && item.length > 0;
    parts.push(text(textX, baseline(item.row), item.text, {
      size: fontSize,
      fill: theme.text,
      family: mono,
      weight: 400,
      "xml:space": "preserve",
      // Lock the advance so the typing mask lands on character boundaries.
      ...(typed ? { textLength: width, lengthAdjust: "spacing" } : {}),
    }));
    if (!typed) return;
    const steps = `animation-timing-function:steps(${item.length},end)`;
    const timing = `animation-duration:${seconds(item.duration)};animation-delay:${seconds(item.start)};${steps}`;
    parts.push(`<rect class="dt-anim-type" x="${textX}" y="${caretTop(item.row)}" width="${width}" height="${caretHeight + 2}" fill="${merged.fill || theme.canvas}" opacity="0" style="${timing}"/>`);
    if (merged.cursor) {
      parts.push(caret(textX, item.row, ` class="dt-anim-caret" opacity="0" style="${timing};--dt-caret-x:${width}px"`));
      const next = commands[commands.indexOf(item) + 1];
      if (next && next.start > item.end) {
        parts.push(caret(textX + width, item.row, ` class="dt-anim-caret-rest" opacity="0" style="animation-duration:${seconds(next.start - item.end)};animation-delay:${seconds(item.end)}"`));
      }
    }
  });

  if (merged.cursor && items.length) {
    const last = items[items.length - 1];
    const lastCommand = commands[commands.length - 1];
    let caretX = left;
    let caretRow = last.row;
    if (last.kind === "command") caretX = left + ([...last.prompt].length + 1 + last.length) * advance;
    else if (last.kind === "banner") caretRow = last.row + 2;
    else caretX = left + ([...last.text].length + (last.text ? 1 : 0)) * advance;
    const settle = typing ? Math.max(last.start, lastCommand ? lastCommand.end : 0) : 0;
    // A static terminal keeps a steady caret: motion is opt-in.
    const blink = caret(caretX, caretRow, typing ? ` class="dt-anim-caret-blink" style="animation-delay:${seconds(settle)}"` : "");
    parts.push(appear(blink, settle));
  }

  return windowFrame(x, y, w, h, {
    os: merged.os,
    title: merged.title,
    icon: merged.icon,
    active: merged.active,
    accent: merged.accent,
    fill: merged.fill || theme.canvas,
    titleFace: merged.titleFace || "mono",
    content: `<g>${parts.join("")}</g>`,
  });
}
