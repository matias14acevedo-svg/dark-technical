// Line illustrations of hardware, networks, servers, data and code, buildings
// and energy, security and errors, people, photos, video and music, tools and
// vehicles, office apps and app icons.
// Larger and more detailed than the 24 px icons: white outline, grey detail,
// and one or two lime accents (a lit pixel, a contact, a signal). Each art is
// drawn on its own grid and scaled into the node box with its proportions kept;
// strokes keep the same width at any size. No brand logos: write the make or
// model as the caption or the text on the drawing.
//
// Classes inside an art: none = main line (white), "s" = secondary line
// (silver), "g" = fine grey detail, "a" = accent line (lime), "f" = accent fill,
// "n" = invisible (sets the turning centre of a moving part).
// `<g class="m-…">` marks a moving part (see `artMotions`); it only moves with
// `live`. Parts between `<!--d-->` and `<!--/d-->` are decoration that gives
// way to the text written on the drawing.
import { artMotionStyles, text, theme } from "./components.js";

export { artMotionStyles };
import { clamp, escapeXml, toNumber } from "./utils.js";

export const illustrationCategories = [
  { id: "computers", label: "Computers", description: "Monitors, desktop towers, laptops, phones, tablets and peripherals." },
  { id: "components", label: "Components", description: "Processors, graphics cards, memory, boards, drives and power." },
  { id: "network", label: "Network and space", description: "Routers, switches, access points, PoE, network cables and jacks, server racks, satellite dishes and satellites." },
  { id: "data", label: "Servers, data and code", description: "Tower, blade and cloud servers, databases, replicas and backups, tables, code files, editors, terminals, branches and APIs. No language logos: write the language (PY, JS, SQL…) on the code file." },
  { id: "energy", label: "Buildings and energy", description: "Buildings, sun and moon, solar panels, light bulbs (lit and burnt out), plugs, phone chargers, batteries, UPS units and power lines." },
  { id: "security", label: "Security and errors", description: "Viruses, antivirus, bugs, errors, warnings, fire, firewalls, phishing and lost connections." },
  { id: "people", label: "People", description: "A person, a team, a support agent, someone at a laptop and someone taking a photo; their eyes blink." },
  { id: "media", label: "Photos, video and music", description: "Pictures, photos, video, film, cameras, music, audio and video files, headphones, CDs and USB drives." },
  { id: "tools", label: "Tools and vehicles", description: "Screwdrivers, a cordless drill, a toolbox, a ticked checklist, a wrench and hammer, a safety helmet, an electric car and an electric pickup. No brand marks: search by the make or model." },
  { id: "apps", label: "Office apps", description: "Application windows for documents, spreadsheets, slides, mail, meetings, cloud files and more. No product logos: write the app's name in the title bar." },
  { id: "tiles", label: "App icons", description: "Square app icons, each with an original drawing of what that kind of app does, and a moving part. No product logos: search by the app's name (Word, Excel, Teams…) and write it as the label." },
];

/** Moving parts of `live` illustrations. They loop, and stop under reduced motion or a still presentation. */
export const artMotions = ["spin", "slow", "turn", "blink", "pulse", "float", "sweep", "charge", "wink", "wiggle", "scan"];

const r1 = (value) => Number(value.toFixed(1));
const line = (points) => points.map(([x, y], index) => `${index ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");

/** A moving part; `delay` staggers parts of the same drawing. */
const move = (kind, inner, delay = 0) => `<g class="m-${kind}"${delay ? ` data-d="${delay}"` : ""}>${inner}</g>`;
/** Decoration that is left out when the drawing carries text. */
const decor = (inner) => `<!--d-->${inner}<!--/d-->`;
/** An invisible square centred on a turning point, so a part turns around it. */
const pivot = (cx, cy, r) => `<rect class="n" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}"/>`;

/** Inner lines of a rows × columns grid inside a rectangle. */
function gridLines(x, y, w, h, columns, rows) {
  const parts = [];
  for (let c = 1; c < columns; c += 1) parts.push(`M${r1(x + (w * c) / columns)} ${y}V${y + h}`);
  for (let r = 1; r < rows; r += 1) parts.push(`M${x} ${r1(y + (h * r) / rows)}H${x + w}`);
  return parts.join("");
}

/** Inner lines of a grid inside a four-sided panel seen at an angle (corners clockwise from top left). */
function panelLines([a, b, c, d], columns, rows) {
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const parts = [];
  for (let i = 1; i < columns; i += 1) parts.push(line([mix(a, b, i / columns), mix(d, c, i / columns)]));
  for (let i = 1; i < rows; i += 1) parts.push(line([mix(a, d, i / rows), mix(b, c, i / rows)]));
  return parts.join("");
}

/** Curved fan blades between a hub and a rim. */
function blades(cx, cy, hub, rim, count) {
  const at = (radius, angle) => [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i * 2 * Math.PI) / count;
    const [sx, sy] = at(hub, angle);
    const [qx, qy] = at((hub + rim) / 2, angle + 0.18);
    const [ex, ey] = at(rim, angle + 0.95);
    parts.push(`M${r1(sx)} ${r1(sy)}Q${r1(qx)} ${r1(qy)} ${r1(ex)} ${r1(ey)}`);
  }
  return parts.join("");
}

/** Rays of a sun or a burst. */
function rays(cx, cy, inner, outer, count) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i * 2 * Math.PI) / count;
    parts.push(line([[cx + inner * Math.cos(angle), cy + inner * Math.sin(angle)], [cx + outer * Math.cos(angle), cy + outer * Math.sin(angle)]]));
  }
  return parts.join("");
}

/** Repeated short strokes: contacts, teeth, vents. */
function ticks(x0, x1, step, y, length, vertical = true) {
  const parts = [];
  for (let x = x0; x <= x1 + 0.01; x += step) parts.push(vertical ? `M${r1(x)} ${y}v${length}` : `M${y} ${r1(x)}h${length}`);
  return parts.join("");
}

/** One signal arc opening upwards around a centre point. */
function arc(cx, cy, r, spread = 40) {
  const rad = (spread * Math.PI) / 180;
  return `M${r1(cx - r * Math.sin(rad))} ${r1(cy - r * Math.cos(rad))}A${r} ${r} 0 0 1 ${r1(cx + r * Math.sin(rad))} ${r1(cy - r * Math.cos(rad))}`;
}
/** Signal arcs that pulse outwards one after another. */
const signal = (cx, cy, radii) => radii.map((r, index) => move("pulse", `<path class="a" d="${arc(cx, cy, r)}"/>`, r1(index * 0.4))).join("");

/** A fan: rim, blades that turn and a lime hub. */
const fans = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>${move("spin", `${pivot(cx, cy, r)}<path class="s" d="${blades(cx, cy, r * 0.34, r * 0.92, 9)}"/>`)}<circle class="a" cx="${cx}" cy="${cy}" r="${r1(r * 0.32)}"/>`;

/**
 * Numbered port: its socket and link light. `ports` in `illustration()` lights
 * the chosen ones in lime (they blink with `live`) and dims the others.
 */
const port = (number, inner) => `<!--p:${number}-->${inner}<!--/p-->`;
/** Port count and layout of a drawing with numbered ports. */
const withPorts = (entry, count, rows = 1) => Object.assign(entry, { ports: { count, rows, columns: count / rows } });

/** An RJ45 socket seen from the front, with the latch notch at the bottom. */
const socket = (x, y, w, h, kind = "") => `<path${kind ? ` class="${kind}"` : ""} d="M${x} ${y}h${w}v${r1(h * 0.62)}h${r1(-w * 0.22)}v${r1(h * 0.38)}h${r1(-w * 0.56)}v${r1(-h * 0.38)}h${r1(-w * 0.22)}Z"/>`;

/** Head and shoulders. The eyes blink now and then; `bottom` cuts the shoulders. */
function bust(cx, cy, r, { delay = 0, collar = "s", bottom = null } = {}) {
  const top = r1(cy + r * 1.3);
  const end = bottom ?? r1(top + r * 1.75);
  const side = r1(r * 1.6);
  const bend = r1(Math.min(end, top + r * 0.8));
  const eye = (x) => `M${r1(x)} ${r1(cy - r * 0.12)}v${r1(r * 0.22)}`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}"/>
    ${move("wink", `<path d="${eye(cx - r * 0.35)}${eye(cx + r * 0.35)}"/>`, delay)}
    <path class="s" d="M${r1(cx - r * 0.3)} ${r1(cy + r * 0.4)}Q${cx} ${r1(cy + r * 0.62)} ${r1(cx + r * 0.3)} ${r1(cy + r * 0.4)}"/>
    <path d="M${r1(cx - r * 0.2)} ${r1(cy + r)}V${top}M${r1(cx + r * 0.2)} ${r1(cy + r)}V${top}"/>
    <path d="M${r1(cx - side)} ${end}V${bend}C${r1(cx - side)} ${r1(top + r * 0.15)} ${r1(cx - r * 0.9)} ${top} ${cx} ${top}C${r1(cx + r * 0.9)} ${top} ${r1(cx + side)} ${r1(top + r * 0.15)} ${r1(cx + side)} ${bend}V${end}"/>
    <path class="${collar}" d="M${r1(cx - r * 0.4)} ${top}L${cx} ${r1(top + r * 0.5)}L${r1(cx + r * 0.4)} ${top}"/>`;
}

/** A network switch with `ports` RJ45 ports, link lights and an optional PoE mark. */
function switchArt(ports, label, keywords, { poe = false } = {}) {
  const rows = ports > 8 ? 2 : 1;
  const columns = ports / rows;
  const group = columns > 5 ? 4 : Infinity;
  const px = (column) => 84 + column * 18 + Math.floor(column / group) * 6;
  const end = px(columns - 1) + 14;
  const uplinks = ports >= 24;
  const width = end + (uplinks ? 30 : 0) + 16;
  const height = rows === 2 ? 76 : 56;
  const middle = height / 2;
  const parts = [`<rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="4"/>`];
  for (let row = 0; row < rows; row += 1) {
    const y = rows === 2 ? 18 + row * 30 : 26;
    const ledY = rows === 2 && row === 1 ? y + 16 : y - 5;
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      // Two rows count like a rack switch: odd ports on top, even below.
      const number = rows === 2 ? column * 2 + row + 1 : column + 1;
      const x = px(column);
      const led = `<circle class="${(index * 5) % 7 < 4 ? "f" : "g"}" cx="${x + 7}" cy="${ledY}" r="1.8"/>`;
      parts.push(port(number, socket(x, y, 14, 11, "s") + ((index * 5) % 7 < 4 ? move("blink", led, r1((index * 0.37) % 1.6)) : led)));
    }
    if (uplinks) parts.push(`<rect class="s" x="${end + 10}" y="${y}" width="16" height="11" rx="1"/>`);
  }
  parts.push(decor(`<path class="g" d="M16 ${middle - 4}h34M16 ${middle + 4}h22"/>`));
  if (poe) {
    parts.push(`<path class="a" d="M71 ${middle - 18}L65 ${middle - 7}H72L67 ${middle + 3}"/>`, move("pulse", `<circle class="a" cx="70" cy="${middle + 12}" r="3"/>`));
  } else {
    parts.push(move("pulse", `<circle class="a" cx="70" cy="${middle}" r="3"/>`));
  }
  return withPorts(art("network", label, ["switch", "ethernet", "gigabit", "lan", "ports", "puertos", "bocas", "cisco", "ubiquiti", ...keywords], width, height, parts.join(""), { x: 10, y: 10, w: 50, h: height - 20 }), ports, rows);
}

/**
 * `w` × `h` is the art's own grid. `slot`, when present, is where the node's
 * subtitle is written on the drawing (a model name on a card, a size on a drive).
 */
const art = (category, label, keywords, w, h, body, slot = null) => ({ category, label, keywords, w, h, body, slot });

/**
 * A database cylinder: top ellipse, sides, bottom and `bands` front arcs
 * between them. Returns the path markup; `kind` is the class of the outline.
 */
function cylinder(cx, top, rx, ry, height, bands = 2, kind = "") {
  const cls = kind ? ` class="${kind}"` : "";
  const left = r1(cx - rx);
  const right = r1(cx + rx);
  const arcs = Array.from({ length: bands }, (_, index) => {
    const y = r1(top + (height * (index + 1)) / (bands + 1));
    return `M${left} ${y}A${rx} ${ry} 0 0 0 ${right} ${y}`;
  }).join("");
  return `<ellipse${cls} cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}"/>
    <path${cls} d="M${left} ${top}V${r1(top + height)}A${rx} ${ry} 0 0 0 ${right} ${r1(top + height)}V${top}"/>
    ${arcs ? `<path class="s" d="${arcs}"/>` : ""}`;
}

/**
 * A file with a folded corner, a drawing of what it holds and a tag at the
 * bottom where its type is written (PY, SQL, MP3, MP4…). No logos: the
 * language or format is the text on the drawing.
 */
const fileArt = (category, label, keywords, glyph) => art(category, label, [...keywords, "archivo", "file", "extension"], 140, 180, `
    <path d="M18 6H94L122 34V174H18Z"/>
    <path class="s" d="M94 6V34H122"/>
    ${glyph}
    <rect class="s" x="32" y="130" width="76" height="32" rx="6"/>
    ${decor(`<path class="g" d="M46 146h48"/>`)}`, { x: 34, y: 132, w: 72, h: 28 });

/** A wheel seen from the side: tyre, rim and spokes that turn with `live`. */
const wheel = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>
    ${move("spin", `${pivot(cx, cy, r)}<circle class="s" cx="${cx}" cy="${cy}" r="${r1(r * 0.62)}"/><path class="g" d="${rays(cx, cy, r * 0.2, r * 0.6, 5)}"/>`)}
    <circle class="a" cx="${cx}" cy="${cy}" r="${r1(r * 0.18)}"/>`;

/**
 * An office app: a window with three dots in its title bar and what the app
 * does inside. No product logos; the app's name is written in the title bar.
 */
const app = (label, keywords, content) => art("apps", label, [...keywords, "app", "microsoft 365", "office", "aplicacion"], 220, 170, `
    <rect x="6" y="6" width="208" height="158" rx="10"/>
    <path d="M6 44H214"/>
    <circle class="g" cx="22" cy="25" r="3.5"/><circle class="g" cx="34" cy="25" r="3.5"/><circle class="g" cx="46" cy="25" r="3.5"/>
    ${decor(`<path class="g" d="M80 25h60"/>`)}
    ${content}`, { x: 56, y: 8, w: 108, h: 34 });

/** Search words shared by the satellite internet kit drawings (no brand marks: the name is only a keyword). */
const kit = (...words) => [...words, "starlink", "satelital", "internet satelital", "satellite internet", "kit"];

/** A phone seen from the front: body, screen and a status bar. */
const phone = (content) => `
    <rect x="20" y="6" width="120" height="248" rx="18"/>
    <rect class="s" x="26" y="12" width="108" height="236" rx="13"/>
    <path class="g" d="M38 30h14M108 30h14M26 44H134"/>
    ${content}`;

/**
 * A square app icon: a rounded tile with an original drawing of what the app
 * does, and a moving part. No product logos, letters or brand colours; the
 * app's name is a search keyword and goes in the label under the icon.
 */
const tile = (label, keywords, glyph) => art("tiles", label, [...keywords, "icono", "icon", "app", "microsoft 365", "office", "aplicacion"], 120, 120, `
    <rect x="6" y="6" width="108" height="108" rx="26"/>
    ${glyph}`);

/**
 * An office suite: a hub in the middle with app tiles floating around it,
 * joined by lines that carry pulses. Original marks, no product logos; the
 * suite's name (for example 365) is written in the hub.
 */
function officeSuite() {
  const [hx, hy] = [160, 120];
  const tiles = [
    [92, 40, (x, y) => `<path class="s" d="M${x - 10} ${y - 8}h20M${x - 10} ${y - 2}h20M${x - 10} ${y + 4}h14M${x - 10} ${y + 10}h18"/>`],
    [232, 34, (x, y) => `<rect class="s" x="${x - 12}" y="${y - 10}" width="24" height="20" rx="1"/><path class="g" d="${gridLines(x - 12, y - 10, 24, 20, 3, 3)}"/>`],
    [286, 96, (x, y) => `<circle class="s" cx="${x - 5}" cy="${y - 4}" r="4"/><circle class="s" cx="${x + 7}" cy="${y - 3}" r="3"/><path class="s" d="M${x - 12} ${y + 10}C${x - 12} ${y + 2} ${x + 2} ${y + 2} ${x + 2} ${y + 10}M${x + 4} ${y + 4}C${x + 6} ${y + 2} ${x + 12} ${y + 3} ${x + 12} ${y + 9}"/>`],
    [282, 176, (x, y) => `<path class="s" d="M${x} ${y - 11}L${x + 10} ${y - 7}V${y}C${x + 10} ${y + 6} ${x + 5} ${y + 10} ${x} ${y + 12}C${x - 5} ${y + 10} ${x - 10} ${y + 6} ${x - 10} ${y}V${y - 7}Z"/>`],
    [226, 212, (x, y) => `<rect class="s" x="${x - 12}" y="${y - 8}" width="24" height="16" rx="2"/><path class="s" d="M${x - 12} ${y - 6} ${x} ${y + 2} ${x + 12} ${y - 6}"/>`],
    [100, 204, (x, y) => `<rect class="s" x="${x - 12}" y="${y - 9}" width="24" height="18" rx="1"/><path class="s" d="M${x - 6} ${y + 5}v-5M${x} ${y + 5}v-9M${x + 6} ${y + 5}v-3"/>`],
    [40, 128, (x, y) => `<path class="s" d="M${x - 10} ${y + 7}H${x + 9}C${x + 14} ${y + 7} ${x + 15} ${y - 1} ${x + 9} ${y - 2}C${x + 8} ${y - 9} ${x - 1} ${y - 11} ${x - 4} ${y - 4}C${x - 11} ${y - 5} ${x - 14} ${y + 5} ${x - 10} ${y + 7}Z"/>`],
  ];
  const links = tiles.map(([x, y], index) => {
    const d = Math.hypot(x - hx, y - hy);
    const [ux, uy] = [(x - hx) / d, (y - hy) / d];
    const edge = Math.max(Math.abs(ux), Math.abs(uy));
    const from = 34 / edge;
    const to = d - 20 / edge - 6;
    const at = (t) => [r1(hx + ux * t), r1(hy + uy * t)];
    const [ax, ay] = at(from);
    const [bx, by] = at(to);
    const [mx, my] = at((from + to) / 2);
    return `<path class="g" d="M${ax} ${ay}L${bx} ${by}"/>${move("pulse", `<circle class="f" cx="${mx}" cy="${my}" r="2.5"/>`, r1(index * 0.35))}`;
  }).join("");
  const floating = tiles.map(([x, y, glyph], index) => move("float", `<rect x="${x - 20}" y="${y - 20}" width="40" height="40" rx="10"/>${glyph(x, y)}`, r1(index * 0.6))).join("");
  return art("apps", "Office suite", ["office 365", "microsoft 365", "m365", "suite", "apps", "ofimatica", "office", "word", "excel", "powerpoint", "outlook", "teams", "onedrive", "defender", "aplicacion"], 320, 240, `
    ${links}
    ${floating}
    <rect x="128" y="88" width="64" height="64" rx="18"/>
    ${move("pulse", `<rect class="a" x="134" y="94" width="52" height="52" rx="14"/>`)}
    ${decor(`<path class="a" d="M160 104 178 113 160 122 142 113Z"/><path class="s" d="M142 121 160 130 178 121M142 129 160 138 178 129"/>`)}`, { x: 136, y: 100, w: 48, h: 40 });
}

export const illustrationRegistry = {
  // ------------------------------------------------------------------ computers
  "monitor": art("computers", "Monitor", ["screen", "display", "desktop", "pantalla"], 240, 176, `
    <rect x="8" y="6" width="224" height="134" rx="4"/>
    <rect class="s" x="16" y="14" width="208" height="118" rx="1"/>
    ${decor(`<path class="g" d="${gridLines(16, 14, 208, 118, 16, 9)}"/>
    ${move("blink", `<rect class="f" x="134.5" y="41.7" width="10" height="10.1"/>`)}
    ${move("blink", `<rect class="f" x="199.5" y="94.2" width="10" height="10.1"/>`, 0.8)}`)}
    <path d="M108 140v12l12 8 12-8v-12"/>
    <path d="M108 152 66 162v8l54-7 54 7v-8l-42-10"/>`, { x: 16, y: 14, w: 208, h: 118 }),
  "pc-tower": art("computers", "Desktop tower", ["pc", "case", "computer", "cabinet", "gabinete", "cpu"], 120, 200, `
    <rect x="6" y="4" width="108" height="192" rx="3"/>
    <rect x="16" y="16" width="88" height="26" rx="1"/>
    <rect x="16" y="50" width="88" height="26" rx="1"/>
    <path d="M16 88h64"/>
    ${move("pulse", `<circle class="a" cx="96" cy="88" r="4"/>`)}
    <rect x="16" y="100" width="88" height="84" rx="1"/>
    <path class="g" d="M30 166h60M30 172h60M30 178h60"/>`, { x: 16, y: 104, w: 88, h: 54 }),
  "laptop": art("computers", "Laptop", ["notebook", "windows", "pc", "portable"], 300, 196, `
    <rect x="42" y="10" width="216" height="146" rx="6"/>
    <rect class="s" x="52" y="20" width="196" height="122" rx="1"/>
    <circle class="g" cx="150" cy="15" r="1.5"/>
    ${decor(`<rect class="s" x="72" y="34" width="96" height="70" rx="2"/>
    <path class="g" d="M72 44h96M82 70h44M82 80h30"/>
    ${move("blink", `<rect class="f" x="82" y="54" width="6" height="9"/>`)}`)}
    <path class="g" d="M52 130H248"/>
    <path class="g" d="M131 133h6v6h-6zM141 133h6v6h-6zM151 133h6v6h-6zM161 133h6v6h-6z"/>
    <path d="M8 160H292L284 180Q282 186 274 186H26Q18 186 16 180Z"/>
    <path class="g" d="M128 160v4h44v-4"/>`, { x: 52, y: 20, w: 196, h: 108 }),
  "laptop-slim": art("computers", "Slim laptop with notch", ["notebook", "macbook", "ultrabook", "portable"], 300, 180, `
    <rect x="46" y="8" width="208" height="150" rx="8"/>
    <rect class="s" x="52" y="14" width="196" height="138" rx="4"/>
    <path d="M130 14V19Q130 23 134 23H166Q170 23 170 19V14"/>
    <path class="g" d="M58 21H120M180 21H242"/>
    <rect class="g" x="110" y="134" width="80" height="12" rx="5"/>
    ${move("pulse", `<circle class="f" cx="150" cy="140" r="2.5"/>`)}
    <path d="M6 160H294Q292 170 280 172H20Q8 170 6 160Z"/>
    <path class="g" d="M128 160Q150 166 172 160"/>`, { x: 52, y: 30, w: 196, h: 100 }),
  "smartphone": art("computers", "Smartphone", ["phone", "mobile", "cell", "celular"], 120, 220, `
    <rect x="10" y="6" width="100" height="208" rx="18"/>
    <rect class="s" x="16" y="12" width="88" height="196" rx="13"/>
    <rect x="44" y="20" width="32" height="10" rx="5"/>
    ${decor([0, 1, 2, 3].flatMap((row) => [0, 1, 2].map((column) => row === 1 && column === 1
      ? move("pulse", `<rect class="f" x="52" y="72" width="16" height="16" rx="4"/>`)
      : `<rect class="g" x="${28 + column * 24}" y="${48 + row * 24}" width="16" height="16" rx="4"/>`)).join(""))}
    <path class="g" d="M44 198h32"/>`, { x: 18, y: 40, w: 84, h: 148 }),
  "phone-island": art("computers", "Phone with a camera island", ["phone", "celular", "smartphone", "iphone", "apple", "ios", "mobile", "movil"], 130, 240, `
    <rect x="10" y="6" width="110" height="228" rx="26"/>
    <rect class="s" x="17" y="13" width="96" height="214" rx="20"/>
    <path d="M7 58v14M7 82v24M7 112v24M123 76v36"/>
    ${move("pulse", `<rect class="a" x="46" y="22" width="38" height="12" rx="6"/>`)}
    ${decor(`<path class="s" d="M42 66h46"/><path class="g" d="M54 80h22"/>
    ${[0, 1].flatMap((row) => [0, 1, 2, 3].map((column) => `<rect class="g" x="${27 + column * 20}" y="${148 + row * 22}" width="14" height="14" rx="4"/>`)).join("")}`)}
    <path class="g" d="M48 216h34"/>`, { x: 22, y: 92, w: 86, h: 40 }),
  "phone-punch": art("computers", "Phone with a punch-hole camera", ["phone", "celular", "smartphone", "android", "samsung", "galaxy", "pixel", "motorola", "xiaomi", "mobile", "movil"], 130, 240, `
    <rect x="10" y="6" width="110" height="228" rx="14"/>
    <rect class="s" x="16" y="12" width="98" height="216" rx="9"/>
    <path d="M123 60v28M123 98v18"/>
    ${move("blink", `<circle class="f" cx="65" cy="24" r="4.5"/>`)}
    ${decor(`${[0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((column) => `<circle class="g" cx="${32 + column * 22}" cy="${52 + row * 26}" r="7"/>`)).join("")}`)}
    <rect class="g" x="26" y="168" width="78" height="20" rx="10"/>
    <path class="g" d="M38 212l7-5v10ZM87 207h8v8h-8Z"/><circle class="g" cx="65" cy="212" r="4.5"/>`, { x: 22, y: 36, w: 86, h: 116 }),
  "tablet-slim": art("computers", "Tablet with slim bezels", ["tablet", "tableta", "ipad", "apple", "ios", "ipados", "pad"], 280, 200, `
    <rect x="6" y="10" width="268" height="180" rx="18"/>
    <rect class="s" x="16" y="20" width="248" height="160" rx="9"/>
    <circle class="g" cx="140" cy="15" r="2"/>
    <path d="M208 7h26M277 44v22"/>
    ${decor(`<path class="g" d="M28 30h18M232 30h20"/>
    ${[0, 1].flatMap((row) => [0, 1, 2, 3, 4, 5].map((column) => row === 0 && column === 2
      ? move("pulse", `<rect class="f" x="${46 + column * 32}" y="${48 + row * 36}" width="20" height="20" rx="5"/>`)
      : `<rect class="g" x="${46 + column * 32}" y="${48 + row * 36}" width="20" height="20" rx="5"/>`)).join("")}
    <rect class="g" x="74" y="146" width="132" height="22" rx="8"/>`)}
    <path class="g" d="M112 174h56"/>`, { x: 30, y: 34, w: 220, h: 130 }),
  "tablet-punch": art("computers", "Tablet with a punch-hole camera", ["tablet", "tableta", "android", "samsung", "galaxy tab", "lenovo", "xiaomi", "huawei", "pad"], 280, 200, `
    <rect x="6" y="10" width="268" height="180" rx="12"/>
    <rect class="s" x="13" y="17" width="254" height="166" rx="6"/>
    <path d="M60 7h22M92 7h16"/>
    ${move("blink", `<circle class="f" cx="140" cy="28" r="4"/>`)}
    ${decor(`<rect class="g" x="40" y="44" width="200" height="16" rx="8"/>
    ${[0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((column) => `<circle class="g" cx="${64 + column * 38}" cy="${86 + row * 34}" r="10"/>`)).join("")}`)}
    <path class="g" d="M106 170l8-6v12ZM164 164h10v10h-10Z"/><circle class="g" cx="140" cy="169" r="5.5"/>`, { x: 28, y: 40, w: 224, h: 112 }),
  "keyboard": art("computers", "Keyboard", ["keys", "typing", "teclado", "input"], 320, 120, `
    <rect x="6" y="6" width="308" height="108" rx="8"/>
    ${[18, 40, 62].flatMap((y, row) => Array.from({ length: row === 1 ? 11 : 13 }, (_, index) => {
      const key = `<rect class="g" x="${18 + index * 22}" y="${y}" width="18" height="18" rx="3"/>`;
      const typed = { "0-3": 0, "1-6": 0.4, "2-2": 0.8, "0-9": 1.2 }[`${row}-${index}`];
      return typed === undefined ? key : `${key}${move("blink", `<rect class="f" x="${21 + index * 22}" y="${y + 3}" width="12" height="12" rx="2"/>`, typed)}`;
    })).join("")}
    ${move("pulse", `<rect class="a" x="260" y="40" width="40" height="18" rx="3"/>`)}
    ${[18, 40, 62, 238, 260, 282].map((x) => `<rect class="g" x="${x}" y="84" width="18" height="18" rx="3"/>`).join("")}
    <rect x="84" y="84" width="150" height="18" rx="3"/>`),
  "mouse": art("computers", "Mouse", ["pointer", "click", "raton", "input"], 120, 180, `
    <path d="M60 8C28 8 14 34 14 64V118C14 150 34 172 60 172C86 172 106 150 106 118V64C106 34 92 8 60 8Z"/>
    <path d="M14 70H106M60 8V24M60 52V70"/>
    ${move("pulse", `<rect class="a" x="54" y="26" width="12" height="24" rx="6"/>`)}`),

  // ----------------------------------------------------------------- components
  "cpu": art("components", "Processor", ["processor", "chip", "intel", "core", "lga", "socket", "procesador"], 140, 140, `
    <path d="M6 6H134V20H131V28H134V134H6V28H9V20H6Z"/>
    <path d="M22 18H118Q122 18 122 22V36Q118 40 118 44V96Q122 100 122 104V118Q122 122 118 122H22Q18 122 18 118V104Q22 100 22 96V44Q18 40 18 36V22Q18 18 22 18Z"/>
    ${move("pulse", `<rect class="s" x="30" y="30" width="80" height="80" rx="6"/>`)}
    <path class="f" d="M12 128V119L21 128Z"/>`, { x: 30, y: 30, w: 80, h: 80 }),
  "cpu-square": art("components", "Square processor", ["processor", "chip", "amd", "ryzen", "am5", "socket", "procesador"], 140, 140, `
    <rect x="6" y="6" width="128" height="128" rx="3"/>
    <path d="M36 20H104L120 36V104L104 120H36L20 104V36Z"/>
    ${move("pulse", `<rect class="s" x="32" y="32" width="76" height="76" rx="4"/>`)}
    <path class="g" d="M11 11h9v4h-9zM11 18h4v9h-4zM129 11h-9v4h9zM129 18h-4v9h4zM11 129h9v-4h-9zM129 129h-9v-4h9zM129 122h-4v-9h4z"/>
    <path class="f" d="M11 129V119L21 129Z"/>`, { x: 32, y: 32, w: 76, h: 76 }),
  "gpu": art("components", "Graphics card", ["gpu", "video card", "nvidia", "geforce", "rtx", "radeon", "tarjeta grafica"], 300, 130, `
    <path d="M16 12V118H8"/>
    <path d="M70 28V20H150V28M150 22h8v6"/>
    <path class="g" d="${ticks(74, 146, 3, 21, 6)}"/>
    <rect x="24" y="28" width="266" height="92" rx="14"/>
    <path d="M104 28 144 68M104 120 144 80M196 28 156 68M196 120 156 80"/>
    <rect x="144" y="68" width="12" height="12" rx="2"/>
    ${fans(240, 74, 42)}`, { x: 34, y: 50, w: 70, h: 48 }),
  "gpu-dual": art("components", "Graphics card, two fans", ["gpu", "video card", "nvidia", "geforce", "radeon", "tarjeta grafica"], 320, 124, `
    <path d="M16 10V114H8"/>
    <path d="M76 24V16H170V24M170 18h8v6"/>
    <path class="g" d="${ticks(80, 166, 3, 17, 6)}"/>
    <rect x="24" y="24" width="288" height="88" rx="12"/>
    ${fans(88, 68, 36)}
    ${fans(196, 68, 36)}
    <path class="s" d="M240 24V112"/>`, { x: 244, y: 46, w: 62, h: 44 }),
  "ram": art("components", "Memory module", ["ram", "memory", "dimm", "ddr", "memoria"], 280, 84, `
    <path d="M6 10H274V74H152V66H144V74H6Z"/>
    ${decor(Array.from({ length: 8 }, (_, index) => `<rect class="s" x="${16 + index * 32}" y="20" width="24" height="30" rx="1"/>`).join(""))}
    <path class="g" d="${ticks(12, 140, 4, 62, 8)}${ticks(156, 268, 4, 62, 8)}"/>
    ${move("blink", `<rect class="f" x="140" y="54" width="10" height="5"/>`)}`, { x: 16, y: 18, w: 248, h: 34 }),
  "motherboard": art("components", "Motherboard", ["mainboard", "board", "socket", "placa madre", "pcb"], 240, 260, `
    <rect x="4" y="4" width="232" height="252" rx="4"/>
    <rect class="s" x="14" y="16" width="34" height="84" rx="2"/>
    <path class="g" d="M20 28h22M20 40h22M20 52h22M20 64h22M20 76h22M20 88h22"/>
    <rect x="66" y="30" width="72" height="72" rx="3"/>
    <rect class="s" x="76" y="40" width="52" height="52" rx="2"/>
    <path class="f" d="M70 98V90L78 98Z"/>
    ${[158, 170, 182, 194].map((x) => `<rect x="${x}" y="24" width="6" height="112" rx="1"/>`).join("")}
    <rect class="s" x="212" y="40" width="14" height="60" rx="2"/>
    <rect class="s" x="64" y="124" width="96" height="8" rx="1"/>
    <circle class="g" cx="168" cy="128" r="2"/>
    ${move("pulse", `<rect class="a" x="24" y="150" width="150" height="8" rx="1"/>`)}
    <rect x="24" y="184" width="150" height="8" rx="1"/>
    <rect x="24" y="218" width="100" height="8" rx="1"/>
    <rect class="s" x="188" y="180" width="36" height="36" rx="3"/>
    <circle class="g" cx="14" cy="246" r="3"/><circle class="g" cx="226" cy="246" r="3"/><circle class="g" cx="226" cy="120" r="3"/>`, { x: 76, y: 40, w: 52, h: 52 }),
  "hdd": art("components", "Hard drive", ["disk", "drive", "storage", "hdd", "disco duro"], 160, 220, `
    <rect x="6" y="6" width="148" height="208" rx="8"/>
    <circle cx="80" cy="84" r="60"/>
    ${move("spin", `${pivot(80, 84, 44)}<circle class="g" cx="80" cy="84" r="44"/><path class="g" d="M80 40v12"/>`)}
    <circle cx="80" cy="84" r="10"/>
    <circle cx="126" cy="176" r="12"/>
    ${move("sweep", `${pivot(126, 176, 64)}<path d="M118 168 84 118 90 113 130 166"/><circle class="f" cx="86" cy="114" r="3.5"/>`)}
    <circle class="g" cx="16" cy="16" r="3"/><circle class="g" cx="144" cy="16" r="3"/><circle class="g" cx="16" cy="204" r="3"/><circle class="g" cx="144" cy="204" r="3"/>`),
  "ssd": art("components", "Solid-state drive", ["ssd", "drive", "storage", "flash", "disco"], 220, 150, `
    <rect x="6" y="6" width="208" height="138" rx="8"/>
    <rect class="s" x="22" y="22" width="176" height="106" rx="4"/>
    <path class="g" d="M38 40h90M38 52h60"/>
    ${move("pulse", `<path class="a" d="M38 114h40"/>`)}
    <circle class="g" cx="14" cy="14" r="2.5"/><circle class="g" cx="206" cy="14" r="2.5"/><circle class="g" cx="14" cy="136" r="2.5"/><circle class="g" cx="206" cy="136" r="2.5"/>`, { x: 22, y: 62, w: 176, h: 40 }),
  "nvme": art("components", "M.2 drive", ["nvme", "m.2", "ssd", "storage", "drive"], 300, 80, `
    <path d="M24 14H270V30A10 10 0 0 0 270 50V66H24Z"/>
    <path d="M24 18H12V36H24M24 44H12V62H24"/>
    <path class="g" d="${ticks(21, 33, 3, 12, 10, false)}${ticks(47, 59, 3, 12, 10, false)}"/>
    <rect x="40" y="26" width="28" height="28" rx="2"/>
    ${move("blink", `<rect class="f" x="44" y="30" width="5" height="5"/>`)}
    ${decor(`<rect class="s" x="84" y="22" width="76" height="36" rx="2"/>
    <rect class="s" x="172" y="22" width="76" height="36" rx="2"/>`)}`, { x: 84, y: 22, w: 164, h: 36 }),
  "psu": art("components", "Power supply", ["psu", "power", "fuente de poder", "supply"], 220, 150, `
    <rect x="6" y="6" width="208" height="138" rx="4"/>
    <circle cx="70" cy="75" r="50"/>
    <circle class="g" cx="70" cy="75" r="38"/><circle class="g" cx="70" cy="75" r="26"/>
    ${move("spin", `${pivot(70, 75, 50)}<path class="g" d="M20 75h100M70 25v100"/>`)}
    <circle cx="70" cy="75" r="9"/>
    <rect x="146" y="40" width="44" height="30" rx="3"/>
    <path class="s" d="M156 50v10M168 50v10M180 50v10"/>
    ${move("pulse", `<rect class="a" x="152" y="92" width="32" height="18" rx="3"/><path class="a" d="M168 92v18"/>`)}`),
  "fan": art("components", "Case fan", ["fan", "cooler", "cooling", "ventilador"], 160, 160, `
    <rect x="6" y="6" width="148" height="148" rx="14"/>
    <circle cx="80" cy="80" r="66"/>
    ${move("spin", `${pivot(80, 80, 66)}<path class="s" d="${blades(80, 80, 18, 60, 7)}"/>`)}
    <circle class="a" cx="80" cy="80" r="18"/>
    <circle class="g" cx="20" cy="20" r="5"/><circle class="g" cx="140" cy="20" r="5"/><circle class="g" cx="20" cy="140" r="5"/><circle class="g" cx="140" cy="140" r="5"/>`),

  // -------------------------------------------------------------------- network
  "router": art("network", "Wi-Fi router", ["router", "wifi", "wireless", "modem"], 240, 150, `
    ${signal(120, 58, [12, 24, 36])}
    <circle class="f" cx="120" cy="56" r="3"/>
    <path d="M50 78 38 20M58 78 46 20M38 20Q42 12 46 20M190 78 202 20M182 78 194 20M194 20Q198 12 202 20"/>
    <rect x="20" y="78" width="200" height="54" rx="10"/>
    ${move("blink", `<circle class="f" cx="52" cy="105" r="3.5"/>`)}${move("blink", `<circle class="f" cx="70" cy="105" r="3.5"/>`, 0.5)}${move("blink", `<circle class="f" cx="88" cy="105" r="3.5"/>`, 1)}
    ${decor(`<circle class="g" cx="106" cy="105" r="3.5"/><circle class="g" cx="124" cy="105" r="3.5"/>`)}
    <path d="M44 132v8M196 132v8"/>`, { x: 100, y: 86, w: 112, h: 38 }),
  "server-rack": art("network", "Server rack", ["server", "rack", "datacenter", "servidor"], 200, 240, `
    <rect x="10" y="6" width="180" height="226" rx="4"/>
    ${[0, 1, 2, 3, 4].map((index) => {
      const y = 18 + index * 42;
      const slots = Array.from({ length: 6 }, (_, slot) => `<rect class="g" x="${32 + slot * 18}" y="${y + 8}" width="12" height="16" rx="1"/>`).join("");
      const led = `<circle class="${index === 1 || index === 4 ? "g" : "f"}" cx="162" cy="${y + 16}" r="3.2"/>`;
      return `<rect x="22" y="${y}" width="156" height="32" rx="2"/>${slots}${index === 1 || index === 4 ? led : move("blink", led, r1(index * 0.45))}`;
    }).join("")}
    <path d="M30 232v6M170 232v6"/>`),
  "satellite-dish": art("network", "Flat satellite dish", ["satellite", "dish", "starlink", "antenna", "antena", "internet"], 220, 220, `
    ${signal(110, 30, [10, 22])}
    <path d="M28 48 186 22Q194 21 195 29L204 116Q205 124 197 125L40 146Q32 147 31 139L22 57Q21 49 28 48Z"/>
    <path class="s" d="M38 60 184 36 192 112 44 132Z"/>
    <path d="M116 136 120 184"/>
    <path d="M88 208 120 184 152 208"/>
    <path class="g" d="M64 212h112"/>`, { x: 48, y: 58, w: 136, h: 66 }),
  "satellite": art("network", "Satellite", ["satellite", "orbit", "space", "satelite", "gps"], 260, 150, move("float", `
    <path d="M112 30Q130 52 148 30"/>
    <path d="M130 41V20"/>
    ${move("blink", `<circle class="a" cx="130" cy="16" r="4"/>`)}
    <path d="M130 41V56"/>
    <rect x="108" y="56" width="44" height="64" rx="4"/>
    <path class="s" d="M108 76h44M108 100h44"/>
    <path d="M96 88h12M152 88h12"/>
    <rect x="10" y="68" width="86" height="40" rx="2"/>
    <path class="g" d="${gridLines(10, 68, 86, 40, 5, 2)}"/>
    <rect x="164" y="68" width="86" height="40" rx="2"/>
    <path class="g" d="${gridLines(164, 68, 86, 40, 5, 2)}"/>
    <path d="M122 120 118 130H142L138 120"/>`)),
  "satellite-panel": art("network", "Flat satellite dish on a stand", kit("dish", "antenna", "antena", "panel", "phased array"), 200, 240, `
    ${signal(100, 34, [10, 22])}
    <rect x="40" y="40" width="120" height="150" rx="8"/>
    <rect class="s" x="50" y="50" width="100" height="130" rx="4"/>
    <path class="g" d="${gridLines(50, 50, 100, 130, 4, 5)}"/>
    ${move("pulse", `<circle class="f" cx="100" cy="115" r="3.5"/>`)}
    <path d="M100 190v24M72 230l28-16 28 16"/>
    <path class="g" d="M52 234h96"/>`),
  "dish-kickstand": art("network", "Self-aligning satellite dish", kit("dish", "antenna", "antena", "kickstand", "alineacion", "align", "motor"), 220, 200, `
    ${signal(110, 30, [10, 22])}
    ${move("sweep", `${pivot(110, 96, 64)}<rect x="46" y="88" width="128" height="14" rx="4"/><path class="s" d="M58 95h104"/>`)}
    <circle class="f" cx="110" cy="112" r="4"/>
    <path d="M110 116v58M80 190l30-16 30 16"/>
    <path class="s" d="M96 140h28"/>
    <path class="g" d="M58 194h104"/>`),
  "router-wedge": withPorts(art("network", "Satellite router, back", kit("router", "wifi", "gen 3", "puertos", "ports", "reset", "ethernet"), 300, 180, `
    ${signal(150, 50, [10, 22, 34])}
    <path d="M24 60H276L258 168H42Z"/>
    <path class="s" d="M40 74H260"/>
    ${decor(`<path class="g" d="M110 92h80"/>`)}
    <rect class="s" x="92" y="118" width="116" height="38" rx="3"/>
    <path class="g" d="M126 118v38M180 118v38"/>
    ${port(1, socket(100, 128, 18, 15, "s"))}
    ${port(2, socket(133, 128, 18, 15, "s"))}
    ${port(3, socket(157, 128, 18, 15, "s"))}
    <circle class="g" cx="154" cy="124" r="1.6"/>
    ${port(4, `<circle class="s" cx="194" cy="137" r="7"/><circle class="s" cx="194" cy="137" r="2.5"/>`)}`, { x: 70, y: 80, w: 160, h: 28 }), 4),
  "router-ring": art("network", "Satellite router, top", kit("router", "wifi", "gen 3", "luz", "light ring", "mesh"), 240, 150, `
    ${signal(120, 30, [8, 18])}
    <rect x="20" y="44" width="200" height="74" rx="8"/>
    <circle cx="120" cy="81" r="22"/>
    <circle class="s" cx="120" cy="81" r="14"/>
    ${move("pulse", `<circle class="a" cx="120" cy="81" r="18"/>`)}
    <circle class="f" cx="120" cy="81" r="2.5"/>
    <path d="M40 118v8M200 118v8"/>`),
  "dish-cable": art("network", "Coiled dish cable", kit("cable", "dish cable", "cable de antena", "15 m", "75 ft", "conector"), 160, 260, `
    <rect x="40" y="40" width="80" height="170" rx="40"/>
    <rect class="s" x="48" y="48" width="64" height="154" rx="32"/>
    <rect class="g" x="56" y="56" width="48" height="138" rx="24"/>
    ${decor(`<path class="g" d="M72 116h16M72 126h16M72 136h16"/>`)}
    <path d="M40 80V26M120 170v62"/>
    <rect x="34" y="8" width="12" height="18" rx="2"/><path class="s" d="M37 12h6"/>
    <rect x="114" y="232" width="12" height="18" rx="2"/><path class="s" d="M117 246h6"/>
    ${[[40, 125], [80, 40], [120, 125], [80, 210]].map(([cx, cy], index) => move("pulse", `<circle class="f" cx="${cx}" cy="${cy}" r="3.5"/>`, r1(index * 0.5))).join("")}`, { x: 62, y: 96, w: 36, h: 58 }),
  "phone-alignment": art("network", "Dish alignment app", kit("app", "phone", "celular", "alineacion", "alignment", "brujula", "compass", "norte"), 160, 260, phone(`
    <path class="a" d="M80 96l-6 10h12Z"/>
    <ellipse class="s" cx="80" cy="140" rx="46" ry="18"/>
    ${move("sweep", `${pivot(82, 126, 22)}<path d="M64 120 96 112 100 130 68 138Z"/><path class="g" d="M70 128 94 122"/>`)}
    <path class="g" d="M52 176A30 10 0 0 0 108 176M102 170l6 6-8 2"/>
    <path class="g" d="M44 200h72M54 212h52"/>
    <circle class="s" cx="80" cy="232" r="8"/>`)),
  "phone-wifi": art("network", "Wi-Fi network on a phone", kit("app", "phone", "celular", "wifi", "red", "network", "ssid", "conectar"), 160, 260, phone(`
    <circle class="s" cx="46" cy="66" r="6"/><path class="s" d="${rays(46, 66, 6, 10, 8)}"/>
    <path class="g" d="M40 104h36"/><path d="M108 104l4 4 8-9"/>
    <path class="s" d="M36 124H124"/>
    ${move("pulse", `<path class="a" d="${arc(44, 160, 5)}${arc(44, 160, 10)}"/><circle class="f" cx="44" cy="159" r="1.5"/>`)}
    ${decor(`<path class="g" d="M60 154h36"/>`)}
    ${move("charge", `<path class="a" d="M108 152l4 4 8-9"/>`)}
    <path class="g" d="${arc(44, 194, 5)}${arc(44, 194, 10)}M60 190h32${arc(44, 222, 5)}${arc(44, 222, 10)}M60 218h26"/>`), { x: 58, y: 144, w: 48, h: 20 }),
  "dish-setup": art("network", "Satellite internet setup", kit("instalacion", "setup", "install", "dish", "router", "cable", "power", "fuente", "esquema"), 460, 170, `
    <path d="M20 118 120 60 190 94 90 152Z"/>
    <path class="s" d="M38 117 121 69 172 94 90 142Z"/>
    <path class="g" d="${panelLines([[38, 117], [121, 69], [172, 94], [90, 142]], 4, 3)}"/>
    <path d="M110 112 118 154M100 160h36"/>
    <path d="M118 140C126 156 150 156 180 156H300V140"/>
    ${signal(330, 56, [8, 18])}
    <path d="M280 70H380L370 140H290Z"/>
    <rect class="s" x="298" y="122" width="64" height="12" rx="2"/>
    <circle class="f" cx="306" cy="128" r="2"/>
    <rect x="398" y="64" width="52" height="22" rx="3"/>
    <path d="M424 86V156H354V134"/>
    <circle cx="424" cy="28" r="11"/>
    ${move("blink", `<path class="a" d="M426 20 420 29H427L422 37"/>`)}
    <path class="s" d="M424 39V64"/>
    ${[[170, 156], [240, 156], [424, 120]].map(([cx, cy], index) => move("pulse", `<circle class="f" cx="${cx}" cy="${cy}" r="3.5"/>`, r1(index * 0.5))).join("")}
    <path class="g" d="M10 164H450"/>`),
  "router-enterprise": withPorts(art("network", "Enterprise router", ["router", "cisco", "isr", "enterprise", "wan", "enrutador", "branch", "rack"], 250, 72, `
    <rect x="12" y="4" width="226" height="64" rx="3"/>
    <path d="M12 10H4V62H12M238 10H246V62H238"/>
    <circle class="g" cx="8" cy="18" r="1.5"/><circle class="g" cx="8" cy="54" r="1.5"/><circle class="g" cx="242" cy="18" r="1.5"/><circle class="g" cx="242" cy="54" r="1.5"/>
    <path class="g" d="${ticks(22, 52, 6, 16, 40)}"/>
    ${[66, 86, 106, 126].map((x, index) => port(index + 1, `${socket(x, 34, 16, 13, "s")}${index === 2 ? `<circle class="g" cx="${x + 8}" cy="25" r="2"/>` : move("blink", `<circle class="f" cx="${x + 8}" cy="25" r="2"/>`, [0, 0.5, 0, 1.1][index])}`)).join("")}
    <rect class="s" x="150" y="36" width="10" height="9" rx="1"/>
    <rect class="s" x="172" y="14" width="56" height="26" rx="2"/>
    ${decor(`<path class="g" d="M180 23h40M180 31h26"/>`)}
    <circle class="g" cx="208" cy="54" r="3"/>
    ${move("pulse", `<circle class="a" cx="222" cy="54" r="3"/>`)}`, { x: 172, y: 14, w: 56, h: 26 }), 4),
  "access-point": art("network", "Wi-Fi access point", ["access point", "ap", "ubiquiti", "unifi", "wifi", "punto de acceso", "poe", "wireless", "antena"], 200, 112, `
    ${signal(100, 44, [10, 22, 34])}
    <ellipse cx="100" cy="70" rx="86" ry="28"/>
    <path d="M14 70V80A86 28 0 0 0 186 80V70"/>
    <ellipse class="g" cx="100" cy="70" rx="60" ry="19"/>
    ${move("pulse", `<ellipse class="a" cx="100" cy="70" rx="14" ry="4.5"/>`)}`),
  "poe-injector": withPorts(art("network", "PoE injector", ["poe", "injector", "power over ethernet", "ubiquiti", "inyector", "802.3af", "802.3at"], 220, 94, `
    <rect x="20" y="12" width="180" height="70" rx="8"/>
    ${port(1, socket(36, 40, 26, 20, "s"))}
    ${port(2, socket(158, 40, 26, 20))}
    <path class="g" d="M68 50h22M130 50h22"/>
    ${move("pulse", `<path class="a" d="M114 24 100 48H112L106 68 122 42H110Z"/>`)}
    ${move("blink", `<circle class="f" cx="186" cy="24" r="3"/>`)}
    <path d="M40 82v6M180 82v6"/>`), 2),
  "switch-5": switchArt(5, "5-port switch", ["5", "desktop", "escritorio"]),
  "switch-8": switchArt(8, "8-port switch", ["8"]),
  "switch-poe-8": switchArt(8, "8-port PoE switch", ["8", "poe", "power over ethernet"], { poe: true }),
  "switch-16": switchArt(16, "16-port switch", ["16"]),
  "switch-24": switchArt(24, "24-port switch", ["24", "sfp", "uplink", "rack"]),
  "rj45": art("network", "Network cable connector", ["rj45", "ethernet", "connector", "conector", "cable de red", "cat6", "cat5e", "lan", "plug", "utp"], 140, 200, `
    <rect x="30" y="16" width="80" height="84" rx="3"/>
    ${move("pulse", `<path class="a" d="${ticks(42, 98, 8, 20, 16)}"/>`)}
    <path class="g" d="${Array.from({ length: 8 }, (_, index) => `M${42 + index * 8} 40L${r1(58 + index * 3.4)} 96`).join("")}"/>
    <path d="M36 100H104L96 140H44Z"/>
    ${decor(`<path class="g" d="M46 112h48M48 124h44"/>`)}
    <path d="M60 140V194M80 140V194"/>
    <path class="g" d="M60 194h20"/>`, { x: 44, y: 102, w: 52, h: 32 }),
  "patch-cable": art("network", "Patch cable", ["patch cord", "ethernet", "cable", "rj45", "cable de red", "utp", "lan", "cat6"], 300, 80, `
    <rect x="10" y="20" width="40" height="28" rx="2"/>
    <path d="M16 20 40 10"/>
    <path class="g" d="M14 26v16"/>
    <path d="M50 22H70L76 30V38L70 46H50"/>
    <path d="M76 34C120 34 120 70 150 70S180 34 224 34"/>
    <path d="M250 22H230L224 30V38L230 46H250"/>
    <rect x="250" y="20" width="40" height="28" rx="2"/>
    <path d="M284 20 260 10"/>
    <path class="g" d="M286 26v16"/>
    ${[[118, 52], [150, 70], [182, 52]].map(([cx, cy], index) => move("pulse", `<circle class="f" cx="${cx}" cy="${cy}" r="4"/>`, r1(index * 0.4))).join("")}`),
  "wall-jack": withPorts(art("network", "Network wall jack", ["wall jack", "network point", "punto de red", "keystone", "rj45", "roseta", "ethernet", "data outlet"], 150, 170, `
    <rect x="10" y="6" width="130" height="158" rx="10"/>
    <circle class="g" cx="75" cy="20" r="3"/><circle class="g" cx="75" cy="150" r="3"/>
    ${port(1, socket(28, 44, 40, 34, "s"))}
    ${port(2, move("pulse", socket(82, 44, 40, 34, "a")))}
    <rect class="s" x="28" y="98" width="94" height="30" rx="3"/>
    ${decor(`<path class="g" d="M48 113h54"/>`)}`, { x: 28, y: 98, w: 94, h: 30 }), 2),

  // --------------------------------------------------------------------- energy
  "building": art("energy", "Office building", ["building", "office", "tower", "edificio", "company"], 160, 244, `
    ${move("blink", `<circle class="a" cx="80" cy="6" r="3"/>`)}
    <path d="M80 9V20"/>
    <rect x="50" y="20" width="60" height="12" rx="1"/>
    <rect x="30" y="32" width="100" height="206" rx="1"/>
    ${Array.from({ length: 9 }, (_, row) => [40, 70, 100].map((x, column) => {
      const lit = { "2-1": 0, "6-2": 1.1, "4-0": 2.2 }[`${row}-${column}`];
      const pane = `<rect class="g" x="${x}" y="${44 + row * 18}" width="20" height="10"/>`;
      return lit === undefined ? pane : `${pane}${move("blink", `<rect class="f" x="${x}" y="${44 + row * 18}" width="20" height="10"/>`, lit)}`;
    }).join("")).join("")}
    <rect x="66" y="208" width="28" height="30"/>
    <path class="g" d="M6 238H154"/>`),
  "datacenter": art("energy", "Data center", ["datacenter", "building", "servers", "centro de datos", "cloud"], 260, 170, `
    <rect x="28" y="34" width="50" height="18" rx="2"/>
    <rect x="92" y="34" width="50" height="18" rx="2"/>
    ${[42, 64, 106, 128].map((cx) => `<circle class="g" cx="${cx}" cy="43" r="5"/>${move("spin", `${pivot(cx, 43, 5)}<path class="g" d="M${cx - 4} 43h8M${cx} 39v8"/>`)}`).join("")}
    <rect x="10" y="52" width="240" height="112" rx="2"/>
    ${[0, 1, 2].map((row) => {
      const y = 68 + row * 28;
      return `<rect class="s" x="26" y="${y}" width="150" height="18" rx="2"/><path class="g" d="${gridLines(26, y, 150, 18, 5, 1)}"/>${move("blink", `<circle class="f" cx="166" cy="${y + 9}" r="3"/>`, r1(row * 0.5))}`;
    }).join("")}
    <rect x="196" y="112" width="36" height="52" rx="1"/>
    <path class="g" d="M224 136v8M4 164h252"/>`),
  "sun": art("energy", "Sun", ["sun", "solar", "day", "sol", "weather"], 200, 200, `
    ${move("pulse", `<circle class="a" cx="100" cy="100" r="40"/>`)}
    <path class="g" d="M76 100a24 24 0 0 1 24-24"/>
    ${move("slow", `${pivot(100, 100, 80)}<path d="${rays(100, 100, 56, 80, 12)}"/>`)}`),
  "solar-panel": art("energy", "Solar panel", ["solar", "panel", "photovoltaic", "panel solar", "renewable"], 240, 200, `
    <path d="M24 46 206 22 226 118 44 142Z"/>
    <path class="g" d="${panelLines([[24, 46], [206, 22], [226, 118], [44, 142]], 6, 3)}"/>
    ${move("pulse", `<path class="f" d="M24 46 54.3 42 57.7 74 27.3 78.7Z"/>`)}
    ${move("pulse", `<path class="f" d="M84.7 38 115 34 118.3 66 88 70Z"/>`, 0.6)}
    <path d="M135 130V176"/>
    <path d="M105 192 135 172 165 192"/>
    <path class="g" d="M80 194h110"/>`),
  "plug": art("energy", "Plug", ["plug", "power", "enchufe", "cable", "electricity"], 160, 214, `
    <rect x="56" y="10" width="10" height="46" rx="5"/>
    <rect x="94" y="10" width="10" height="46" rx="5"/>
    <path d="M36 56H124V124Q124 150 98 154H62Q36 150 36 124Z"/>
    <path class="g" d="M52 74h56M52 84h56"/>
    ${move("pulse", `<path class="a" d="M86 98 74 116H88L78 134"/>`)}
    <path d="M70 154v10h20v-10"/>
    <path d="M80 164V180Q80 206 108 206H154"/>`),
  "outlet": art("energy", "Wall socket", ["socket", "outlet", "power", "enchufe", "toma de corriente"], 170, 170, `
    <rect x="10" y="10" width="150" height="150" rx="18"/>
    <circle class="s" cx="85" cy="85" r="52"/>
    <circle cx="64" cy="85" r="7"/>
    <circle cx="106" cy="85" r="7"/>
    <path d="M85 33v10M85 127v10"/>
    ${move("blink", `<circle class="f" cx="140" cy="30" r="3"/>`)}
    <circle class="g" cx="85" cy="149" r="3"/>`),
  "energy": art("energy", "Energy", ["energy", "power", "lightning", "electricity", "energia", "bolt"], 180, 180, `
    <circle cx="90" cy="90" r="82"/>
    ${move("pulse", `<circle class="g" cx="90" cy="90" r="70"/>`, 0.4)}
    ${move("pulse", `<path class="a" d="M102 24 54 102H88L76 158 128 78H94Z"/>`)}`),
  "battery": art("energy", "Battery", ["battery", "charge", "ups", "bateria", "power"], 230, 120, `
    <rect x="6" y="14" width="196" height="92" rx="12"/>
    <rect x="202" y="42" width="16" height="36" rx="4"/>
    ${decor([0, 1, 2, 3].map((index) => index < 3
      ? move("charge", `<rect class="f" x="${20 + index * 45}" y="28" width="37" height="64" rx="4"/>`, r1(index * 0.5))
      : `<rect class="g" x="${20 + index * 45}" y="28" width="37" height="64" rx="4"/>`).join(""))}`, { x: 14, y: 22, w: 180, h: 76 }),
  "moon": art("energy", "Crescent moon", ["moon", "luna", "media luna", "night", "noche", "crescent", "sleep", "dark mode", "modo oscuro", "weather"], 200, 200, `
    ${move("float", `<path d="M118 22A80 80 0 1 0 178 142A64 64 0 1 1 118 22Z"/>
    <circle class="g" cx="62" cy="110" r="9"/><circle class="g" cx="84" cy="150" r="5"/><circle class="g" cx="54" cy="70" r="4"/>`)}
    ${move("blink", `<path class="a" d="M156 36v16M148 44h16"/>`)}
    ${move("blink", `<path class="s" d="M182 82v10M177 87h10"/>`, 0.6)}
    ${move("blink", `<circle class="f" cx="150" cy="96" r="2.5"/>`, 1.2)}`),
  "light-bulb": art("energy", "Light bulb, lit", ["bulb", "light bulb", "ampolleta", "ampolleta encendida", "foco", "bombilla", "idea", "light", "luz", "lamp"], 200, 230, `
    <path d="M100 26C62 26 40 54 40 86C40 110 54 124 66 138C72 146 74 154 74 160H126C126 154 128 146 134 138C146 124 160 110 160 86C160 54 138 26 100 26Z"/>
    <path class="g" d="M66 86A34 34 0 0 1 90 54"/>
    <path class="s" d="M84 160V122M116 160V122"/>
    ${move("pulse", `<path class="a" d="M84 122L88 104L94 116L100 100L106 116L112 104L116 122"/>`)}
    <path d="M74 160H126V172H74ZM76 172V184H124V172M80 184V194H120V184"/>
    <path class="s" d="M90 194Q100 206 110 194"/>
    ${move("pulse", `<path class="a" d="${[200, 225, 250, 270, 290, 315, 340].map((deg) => { const a = (deg * Math.PI) / 180; return `M${r1(100 + 74 * Math.cos(a))} ${r1(86 + 74 * Math.sin(a))}L${r1(100 + 90 * Math.cos(a))} ${r1(86 + 90 * Math.sin(a))}`; }).join("")}"/>`, 0.3)}`),
  "light-bulb-burnt": art("energy", "Light bulb, burnt out", ["bulb", "light bulb", "ampolleta", "ampolleta quemada", "quemada", "foco", "bombilla", "burnt", "burned out", "fundida", "falla", "failure", "broken"], 200, 230, `
    <path d="M100 50C62 50 40 78 40 110C40 134 54 148 66 162C72 170 74 176 74 182H126C126 176 128 170 134 162C146 148 160 134 160 110C160 78 138 50 100 50Z"/>
    <path class="g" d="M64 84L72 96L66 104M136 92L128 100L134 110"/>
    <path class="g" d="M58 116q8-6 14 2t14-2M118 124q8-6 14 2"/>
    <path class="s" d="M84 182V146M116 182V146"/>
    <path class="g" d="M84 146L88 130L93 138M116 146L112 130L108 136"/>
    ${move("blink", `<circle class="f" cx="100" cy="136" r="2.5"/>`)}
    <path d="M74 182H126V192H74ZM76 192V202H124V192M80 202V212H120V202"/>
    <path class="s" d="M90 212Q100 224 110 212"/>
    ${move("float", `<path class="g" d="M92 44C82 34 100 28 90 16M110 40C102 30 118 26 110 12"/>`)}`),
  "phone-charger": art("energy", "Phone charger", ["charger", "cargador", "cargador de telefono", "phone charger", "usb", "usb-c", "cable", "charging", "cargando", "power adapter", "adaptador"], 240, 220, `
    <rect x="14" y="70" width="74" height="86" rx="12"/>
    <path d="M4 92h10M4 134h10"/>
    <rect class="g" x="38" y="148" width="26" height="8" rx="2"/>
    ${move("blink", `<circle class="f" cx="51" cy="88" r="3"/>`)}
    <path class="s" d="M51 156V178Q51 204 80 204H150Q176 204 176 186V196"/>
    <rect x="136" y="12" width="90" height="184" rx="16"/>
    <rect class="s" x="142" y="18" width="78" height="172" rx="11"/>
    <rect x="160" y="78" width="38" height="58" rx="6"/><rect x="172" y="72" width="14" height="6" rx="2"/>
    ${[0, 1, 2].map((index) => move("charge", `<rect class="f" x="166" y="${120 - index * 18}" width="26" height="12" rx="2"/>`, r1(index * 0.5))).join("")}
    ${move("pulse", `<path class="a" d="M184 150L172 166H184L176 180"/>`)}`),
  "ups": art("energy", "UPS backup battery", ["ups", "battery", "bateria", "respaldo", "backup", "power", "uninterruptible power supply", "sai", "corte de luz", "power outage", "energia"], 200, 240, `
    <rect x="22" y="8" width="156" height="224" rx="10"/>
    <rect class="s" x="40" y="26" width="120" height="56" rx="5"/>
    ${decor(`<rect x="52" y="38" width="72" height="32" rx="4"/><path d="M124 48h6v12h-6"/>
    ${[0, 1, 2].map((index) => move("charge", `<rect class="f" x="${57 + index * 22}" y="43" width="18" height="22" rx="2"/>`, r1(index * 0.5))).join("")}
    ${move("pulse", `<path class="a" d="M148 36L140 54H148L142 72"/>`)}`)}
    <circle cx="100" cy="114" r="12"/><path d="M100 106v8"/>
    ${move("blink", `<circle class="f" cx="64" cy="114" r="3"/>`)}
    <circle class="g" cx="136" cy="114" r="3"/>
    <path class="g" d="${[148, 160, 172, 184, 196].map((y) => `M46 ${y}H154`).join("")}"/>
    <path d="M40 232v-6M160 232v-6"/>`, { x: 44, y: 30, w: 112, h: 48 }),
  "power-tower": art("energy", "Power line tower", ["power", "transmission", "pylon", "torre", "electricity", "grid"], 200, 270, `
    <path d="M52 262 90 52M148 262 110 52M90 52 100 10 110 52"/>
    <path class="g" d="${line(Array.from({ length: 9 }, (_, index) => {
      const y = 256 - index * 24;
      const inset = ((262 - y) * 38) / 210;
      return [index % 2 ? 148 - inset : 52 + inset, y];
    }))}"/>
    <path d="M24 70H176M40 116H160"/>
    <path class="s" d="M30 70v12M170 70v12M46 116v12M154 116v12"/>
    ${move("pulse", `<path class="a" d="M30 82Q16 94 2 92M170 82Q184 94 198 92"/>`)}
    ${move("pulse", `<path class="a" d="M46 128Q24 142 2 140M154 128Q176 142 198 140"/>`, 0.7)}
    <path class="g" d="M20 264h160"/>`),

  // ------------------------------------------------------------------- security
  "virus": art("security", "Virus", ["virus", "malware", "infection", "threat", "amenaza", "infeccion", "ransomware"], 180, 180, `
    ${move("turn", `${pivot(90, 90, 76)}<path d="${rays(90, 90, 44, 64, 8)}"/>${Array.from({ length: 8 }, (_, index) => {
      const angle = (index * Math.PI) / 4;
      return `<circle class="a" cx="${r1(90 + 70 * Math.cos(angle))}" cy="${r1(90 + 70 * Math.sin(angle))}" r="6"/>`;
    }).join("")}`)}
    <circle cx="90" cy="90" r="44"/>
    ${move("pulse", `<circle class="g" cx="76" cy="80" r="8"/><circle class="g" cx="104" cy="98" r="11"/><circle class="g" cx="82" cy="110" r="5"/>`)}`),
  "antivirus": art("security", "Antivirus shield", ["antivirus", "defender", "security", "protection", "shield", "seguridad", "escudo", "endpoint", "scan"], 180, 200, `
    <path d="M90 8 160 34V96C160 140 130 172 90 192C50 172 20 140 20 96V34Z"/>
    <path class="s" d="M90 24 146 45V96C146 132 122 158 90 175C58 158 34 132 34 96V45Z"/>
    ${move("scan", `<path class="g" d="M46 100H134"/>`)}
    ${move("pulse", `<path class="a" d="M62 100 82 120 120 78"/>`)}`),
  "bug": art("security", "Software bug", ["bug", "error", "defect", "insect", "debug", "falla", "bicho", "glitch"], 180, 200, move("wiggle", `
    ${pivot(90, 110, 84)}
    <path d="M82 50 66 26M98 50 114 26"/>
    <circle class="f" cx="66" cy="22" r="4"/><circle class="f" cx="114" cy="22" r="4"/>
    <path d="M70 64C70 42 110 42 110 64"/>
    <circle class="f" cx="82" cy="56" r="2.5"/><circle class="f" cx="98" cy="56" r="2.5"/>
    <ellipse cx="90" cy="114" rx="44" ry="56"/>
    <path class="s" d="M90 64V170"/>
    <circle class="g" cx="70" cy="96" r="7"/><circle class="g" cx="110" cy="96" r="7"/><circle class="g" cx="72" cy="134" r="6"/><circle class="g" cx="108" cy="134" r="6"/>
    <path d="M50 90 26 78 20 62M46 114H20L10 126M51 140 28 154 24 172M130 90 154 78 160 62M134 114H160L170 126M129 140 152 154 156 172"/>`)),
  "error": art("security", "Error window", ["error", "fail", "crash", "failure", "falla", "alert", "404", "500"], 220, 190, `
    <rect x="10" y="8" width="200" height="172" rx="8"/>
    <path d="M10 36H210"/>
    <circle class="g" cx="26" cy="22" r="3"/><circle class="g" cx="38" cy="22" r="3"/><circle class="g" cx="50" cy="22" r="3"/>
    <circle cx="110" cy="88" r="34"/>
    ${move("blink", `<path class="a" d="M96 74 124 102M124 74 96 102"/>`)}
    ${decor(`<path class="g" d="M60 142h100M80 156h60"/>`)}`, { x: 30, y: 132, w: 160, h: 34 }),
  "warning": art("security", "Warning", ["warning", "alert", "caution", "advertencia", "alerta", "attention", "risk", "riesgo"], 200, 180, `
    <path d="M100 12 188 166H12Z"/>
    <path class="s" d="M100 38 164 152H36Z"/>
    ${move("blink", `<path class="a" d="M100 72V114"/><circle class="f" cx="100" cy="132" r="5"/>`)}`),
  "no-connection": art("security", "No connection", ["no connection", "offline", "disconnected", "sin conexion", "no conecta", "wifi off", "no internet", "sin internet"], 220, 140, `
    <path class="s" d="${arc(110, 112, 32, 45)}${arc(110, 112, 64, 45)}${arc(110, 112, 96, 45)}"/>
    <circle cx="110" cy="112" r="9"/>
    ${move("blink", `<path class="a" d="M48 10 172 130"/>`)}`),
  "cable-unplugged": art("security", "Unplugged cable", ["unplugged", "disconnected", "cable", "desconectado", "no conecta", "link down", "ethernet", "sin red"], 300, 120, `
    <path d="M6 60H50"/>
    <path d="M50 46H72L78 52V68L72 74H50Z"/>
    <rect x="78" y="44" width="44" height="32" rx="2"/>
    <path d="M84 44 108 34"/>
    <path class="g" d="M118 50v20"/>
    ${move("blink", `<path class="a" d="M138 46 150 54M136 60h16M138 74 150 66M184 46 172 54M186 60h-16M184 74 172 66"/>`)}
    <rect x="196" y="14" width="90" height="92" rx="8"/>
    ${socket(218, 44, 46, 32, "s")}`),
  "fire": art("security", "Fire", ["fire", "fuego", "incendio", "llama", "flame", "hot", "caliente", "emergency", "emergencia", "burn", "quemar", "hot topic"], 180, 230, `
    ${move("wiggle", `<path d="M90 12C100 48 142 66 142 124C142 172 120 204 90 210C60 204 38 172 38 124C38 96 56 78 64 56C68 76 76 86 84 90C86 62 82 36 90 12Z"/>`)}
    ${move("pulse", `<path class="f" d="M92 110C98 130 116 140 116 164C116 186 104 198 90 200C76 198 64 186 64 166C64 150 74 142 78 130C82 142 86 146 90 148C90 134 88 122 92 110Z"/>`)}
    ${move("float", `<circle class="s" cx="136" cy="46" r="3"/><circle class="g" cx="44" cy="40" r="2.5"/>`)}
    ${move("float", `<circle class="a" cx="150" cy="80" r="2"/>`, 1.2)}
    <path class="s" d="M30 222L150 204M30 204L150 222"/>`),
  "firewall": art("security", "Firewall", ["firewall", "cortafuegos", "security", "network security", "fortinet", "block", "seguridad"], 220, 176, `
    ${move("pulse", `<path class="a" d="M110 66C86 62 82 40 96 22C98 34 106 38 108 30C110 18 118 10 126 6C122 22 140 34 136 50C134 60 124 66 110 66Z"/>`)}
    ${move("pulse", `<path class="f" d="M110 60C100 58 100 48 106 40C108 46 112 46 114 42C120 48 120 58 110 60Z"/>`, 0.6)}
    <rect x="10" y="70" width="200" height="100" rx="2"/>
    <path class="s" d="M10 95H210M10 120H210M10 145H210M60 70V95M110 70V95M160 70V95M35 95V120M85 95V120M135 95V120M185 95V120M60 120V145M110 120V145M160 120V145M35 145V170M85 145V170M135 145V170M185 145V170"/>`),
  "phishing": art("security", "Phishing email", ["phishing", "scam", "email", "suplantacion", "fraud", "fraude", "correo malicioso", "hook"], 200, 186, `
    <path class="g" d="M100 4V30"/>
    ${move("float", `<path class="g" d="M100 30V50"/><path class="a" d="M100 50V76A12 12 0 0 1 76 76V68L84 74"/>`)}
    <rect x="20" y="96" width="160" height="86" rx="6"/>
    <path d="M20 102 100 148 180 102"/>
    ${move("blink", `<circle class="f" cx="170" cy="96" r="7"/>`, 0.6)}`),

  // ---------------------------------------------------------------------- data
  "server-tower": art("data", "Tower server", ["server", "servidor", "tower", "torre", "on premise", "file server", "servidor de archivos"], 130, 210, `
    <rect x="10" y="6" width="110" height="196" rx="5"/>
    <path class="g" d="M10 26H120"/>
    ${move("pulse", `<circle class="a" cx="102" cy="16" r="4"/>`)}
    ${[0, 1, 2, 3].map((index) => {
      const y = 38 + index * 28;
      const led = `<circle class="f" cx="100" cy="${y + 11}" r="3"/>`;
      return `<rect class="s" x="22" y="${y}" width="86" height="22" rx="2"/><path class="g" d="M32 ${y + 11}h40"/>${index === 2 ? `<circle class="g" cx="100" cy="${y + 11}" r="3"/>` : move("blink", led, r1(index * 0.5))}`;
    }).join("")}
    <path class="g" d="${ticks(30, 100, 10, 160, 26)}"/>
    <path d="M24 202v4M106 202v4"/>`, { x: 22, y: 152, w: 86, h: 40 }),
  "server-blade": art("data", "Blade server", ["server", "servidor", "blade", "chassis", "rack", "datacenter", "hiperconvergente"], 260, 140, `
    <rect x="14" y="14" width="232" height="112" rx="4"/>
    <path d="M14 26H6V114H14M246 26H254V114H246"/>
    <circle class="g" cx="10" cy="40" r="2"/><circle class="g" cx="10" cy="100" r="2"/><circle class="g" cx="250" cy="40" r="2"/><circle class="g" cx="250" cy="100" r="2"/>
    ${Array.from({ length: 8 }, (_, index) => {
      const x = 26 + index * 27.5;
      const led = `<circle class="f" cx="${r1(x + 10.5)}" cy="104" r="3"/>`;
      return `<rect class="s" x="${r1(x)}" y="26" width="21" height="88" rx="2"/><path class="g" d="M${r1(x + 6)} 38v40M${r1(x + 15)} 38v40"/>${index === 5 ? `<circle class="g" cx="${r1(x + 10.5)}" cy="104" r="3"/>` : move("blink", led, r1((index % 4) * 0.4))}`;
    }).join("")}`),
  "server-cloud": art("data", "Cloud server", ["cloud", "nube", "server", "servidor", "azure", "aws", "hosting", "iaas", "vps"], 240, 170, `
    <path d="M58 132H184C216 132 230 102 212 82C210 52 180 40 160 52C148 22 100 20 88 54C58 48 36 72 44 96C24 102 28 132 58 132Z"/>
    ${[0, 1].map((index) => {
      const y = 70 + index * 26;
      return `<rect class="s" x="78" y="${y}" width="84" height="18" rx="2"/><path class="g" d="M88 ${y + 9}h34"/>${move("blink", `<circle class="f" cx="150" cy="${y + 9}" r="3"/>`, r1(index * 0.6))}`;
    }).join("")}
    <path class="g" d="M120 132V150M84 158H156"/>
    ${move("pulse", `<circle class="a" cx="120" cy="158" r="5"/>`)}`),
  "database": art("data", "Database", ["database", "base de datos", "sql", "db", "storage", "datos", "sql server", "mysql", "postgresql", "oracle"], 160, 200, `
    ${cylinder(80, 32, 60, 18, 136, 2)}
    ${move("pulse", `<ellipse class="a" cx="80" cy="32" rx="30" ry="8"/>`)}
    ${move("blink", `<circle class="f" cx="122" cy="106" r="3.5"/>`)}
    ${move("blink", `<circle class="f" cx="122" cy="150" r="3.5"/>`, 0.7)}
    ${decor(`<path class="g" d="M38 106h44M38 150h56"/>`)}`, { x: 30, y: 96, w: 82, h: 22 }),
  "database-cluster": art("data", "Replicated databases", ["database", "base de datos", "replica", "replication", "cluster", "alta disponibilidad", "high availability", "sync", "sincronizacion"], 300, 180, `
    ${cylinder(150, 36, 46, 13, 110, 2)}
    ${cylinder(46, 70, 32, 9, 76, 1)}
    ${cylinder(254, 70, 32, 9, 76, 1)}
    ${move("pulse", `<ellipse class="a" cx="150" cy="36" rx="22" ry="5"/>`)}
    <path class="g" d="M104 100H78M196 100H222"/>
    ${move("pulse", `<circle class="f" cx="91" cy="100" r="3"/>`, 0.3)}
    ${move("pulse", `<circle class="f" cx="209" cy="100" r="3"/>`, 0.9)}`),
  "database-backup": art("data", "Database backup", ["backup", "respaldo", "copia de seguridad", "restore", "restaurar", "database", "base de datos", "veeam"], 220, 200, `
    ${cylinder(76, 36, 50, 15, 128, 2)}
    <circle cx="170" cy="144" r="36"/>
    ${move("spin", `${pivot(170, 144, 24)}<path class="a" d="M150 138A21 21 0 0 1 189 136M190 150A21 21 0 0 1 151 152M182 128 189 136 194 127M158 160 151 152 146 161"/>`)}
    ${move("blink", `<circle class="f" cx="112" cy="100" r="3.5"/>`)}`),
  "data-table": art("data", "Data table", ["table", "tabla", "sql", "rows", "filas", "columns", "columnas", "records", "registros", "primary key", "llave primaria"], 240, 160, `
    <rect x="10" y="10" width="220" height="140" rx="6"/>
    <path d="M10 40H230"/>
    <path class="g" d="M70 10V150M150 10V150M10 68H230M10 124H230"/>
    <circle class="a" cx="30" cy="25" r="5"/><path class="a" d="M35 25h20M49 25v5M44 25v4"/>
    <path class="s" d="M84 25h40M164 25h44"/>
    <path class="g" d="M22 54h30M84 54h50M164 54h40M22 138h26M84 138h44M164 138h50"/>
    ${move("pulse", `<rect class="a" x="14" y="72" width="212" height="48" rx="2"/>`)}
    <path class="s" d="M22 96h34M84 96h54M164 96h36"/>`),
  "code-file": fileArt("data", "Code file", ["code", "codigo", "programming", "programacion", "source", "script", "lenguaje", "python", "javascript", "typescript", "java", "c#", "csharp", "go", "rust", "php", "ruby", "kotlin", "swift", "c++", "sql", "html", "css", "powershell", "bash"], `
    ${move("pulse", `<path class="a" d="M52 64 34 84 52 104M88 64 106 84 88 104"/>`)}
    <path class="s" d="M78 58 62 110"/>`),
  "code-editor": art("data", "Code editor", ["code", "codigo", "editor", "ide", "vs code", "visual studio", "programming", "programacion", "developer", "desarrollador"], 260, 180, `
    <rect x="6" y="6" width="248" height="168" rx="8"/>
    <path d="M6 32H254"/>
    <circle class="g" cx="22" cy="19" r="3.5"/><circle class="g" cx="34" cy="19" r="3.5"/><circle class="g" cx="46" cy="19" r="3.5"/>
    <path class="g" d="M40 32V174"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((row) => `<path class="g" d="M18 ${50 + row * 17}h12"/>`).join("")}
    <path class="a" d="M52 50h34"/><path class="s" d="M92 50h50"/>
    <path class="s" d="M66 67h40M112 67h66"/>
    <path class="s" d="M80 84h56"/><path class="a" d="M142 84h28"/>
    <path class="s" d="M80 101h82"/>
    <path class="s" d="M66 118h30"/>
    <path class="a" d="M52 135h24"/><path class="s" d="M82 135h46"/>
    <path class="s" d="M66 152h20"/>
    ${move("blink", `<rect class="f" x="90" y="145" width="3" height="14"/>`)}`),
  "terminal": art("data", "Terminal", ["terminal", "consola", "console", "shell", "command line", "linea de comandos", "cmd", "powershell", "bash", "ssh", "cli"], 240, 160, `
    <rect x="6" y="6" width="228" height="148" rx="8"/>
    <path d="M6 30H234"/>
    <circle class="g" cx="22" cy="18" r="3.5"/><circle class="g" cx="34" cy="18" r="3.5"/><circle class="g" cx="46" cy="18" r="3.5"/>
    <path class="a" d="M22 50 32 58 22 66"/>
    <path class="s" d="M42 58h90"/>
    <path class="g" d="M22 80h120M22 96h150M22 112h96"/>
    <path class="a" d="M22 128 32 136 22 144"/>
    ${move("blink", `<rect class="f" x="42" y="130" width="12" height="12"/>`)}`, { x: 64, y: 124, w: 160, h: 24 }),
  "code-branch": art("data", "Code branches", ["git", "github", "gitlab", "branch", "rama", "merge", "commit", "version control", "control de versiones", "repositorio", "repository", "devops"], 200, 200, `
    <circle cx="60" cy="36" r="10"/>
    <circle cx="60" cy="100" r="10"/>
    <circle cx="60" cy="164" r="10"/>
    <path d="M60 46V90M60 110V154M60 174V194"/>
    <path class="s" d="M66 44C110 50 140 64 140 94M140 114C140 140 110 152 68 158"/>
    ${move("pulse", `<circle class="f" cx="140" cy="104" r="10"/>`)}
    <path class="g" d="M60 6V26"/>`),
  "api": art("data", "API", ["api", "rest", "json", "endpoint", "webhook", "integracion", "integration", "microservice", "microservicio", "graphql"], 240, 140, `
    <path d="M70 16C46 16 54 50 46 62C42 68 30 70 30 70C30 70 42 72 46 78C54 90 46 124 70 124"/>
    <path d="M170 16C194 16 186 50 194 62C198 68 210 70 210 70C210 70 198 72 194 78C186 90 194 124 170 124"/>
    ${[96, 120, 144].map((x, index) => move("pulse", `<circle class="f" cx="${x}" cy="70" r="7"/>`, r1(index * 0.35))).join("")}`),

  // --------------------------------------------------------------------- media
  "picture": art("media", "Picture", ["image", "imagen", "picture", "photo", "foto", "jpg", "png", "galeria", "gallery", "wallpaper", "fondo"], 220, 170, `
    <rect x="10" y="10" width="200" height="150" rx="6"/>
    <rect class="s" x="22" y="22" width="176" height="126" rx="2"/>
    <path d="M22 140 78 80 118 120 144 96 198 144"/>
    ${move("pulse", `<circle class="a" cx="160" cy="54" r="13"/>`)}
    ${move("float", `<path class="g" d="M48 50h24M56 60h28"/>`)}`),
  "photo-stack": art("media", "Photos", ["photos", "fotos", "picture", "imagen", "polaroid", "album", "galeria", "recuerdos", "camera roll"], 220, 210, `
    <rect class="g" x="46" y="26" width="128" height="156" rx="3" transform="rotate(-10 110 104)"/>
    <rect class="s" x="46" y="26" width="128" height="156" rx="3" transform="rotate(6 110 104)"/>
    ${move("float", `<rect x="46" y="28" width="128" height="156" rx="3"/>
    <rect class="s" x="56" y="38" width="108" height="104" rx="1"/>
    <path d="M56 134 92 98 116 120 132 106 164 136"/>
    <circle class="f" cx="140" cy="62" r="9"/>`)}`, { x: 56, y: 146, w: 108, h: 34 }),
  "video-player": art("media", "Video", ["video", "player", "reproductor", "youtube", "pelicula", "movie", "stream", "play", "clip"], 240, 170, `
    <rect x="8" y="8" width="224" height="154" rx="8"/>
    <rect class="s" x="18" y="18" width="204" height="110" rx="3"/>
    <circle cx="120" cy="73" r="28"/>
    ${move("pulse", `<path class="a" d="M112 60v26l22-13Z"/>`)}
    <path class="g" d="M20 146H220"/>
    ${move("charge", `<path class="a" d="M20 146H112"/>`)}
    <circle cx="112" cy="146" r="5"/>`),
  "film-strip": art("media", "Film strip", ["film", "pelicula", "cine", "movie", "video", "frames", "cuadros", "rollo", "editing", "edicion"], 280, 120, `
    <rect x="6" y="14" width="268" height="92" rx="4"/>
    <path class="g" d="${Array.from({ length: 12 }, (_, index) => `M${18 + index * 22} 21h10v8h-10ZM${18 + index * 22} 91h10v8h-10Z`).join("")}"/>
    ${[0, 1, 2].map((index) => {
      const frame = `<rect class="${index === 1 ? "a" : "s"}" x="${18 + index * 86}" y="36" width="72" height="48" rx="2"/>`;
      return move("blink", frame, r1(index * 0.6));
    }).join("")}
    <path class="g" d="M30 76 46 58 58 70 66 62 82 76M116 76 132 58 144 70 152 62 168 76M202 76 218 58 230 70 238 62 254 76"/>`),
  "camera": art("media", "Camera", ["camera", "camara", "camara de fotos", "photo", "foto", "dslr", "reflex", "mirrorless", "lens", "lente", "canon", "nikon", "sony"], 240, 180, `
    <path d="M20 52H74L86 32H154L166 52H220Q230 52 230 62V158Q230 168 220 168H20Q10 168 10 158V62Q10 52 20 52Z"/>
    <rect x="28" y="40" width="26" height="8" rx="2"/>
    <circle cx="120" cy="108" r="46"/>
    <circle class="s" cx="120" cy="108" r="34"/>
    ${move("turn", `${pivot(120, 108, 20)}<circle class="s" cx="120" cy="108" r="20"/><path class="g" d="${rays(120, 108, 8, 20, 6)}"/>`)}
    <circle class="a" cx="120" cy="108" r="6"/>
    ${move("blink", `<rect class="f" x="186" y="64" width="24" height="12" rx="2"/>`)}
    <path class="g" d="M18 76h26M18 84h26"/>`),
  "video-camera": art("media", "Video camera", ["video camera", "camara de video", "filmadora", "camcorder", "grabar", "record", "grabacion", "rec", "film"], 260, 150, `
    <rect x="18" y="34" width="150" height="96" rx="10"/>
    <rect x="34" y="16" width="56" height="18" rx="3"/>
    <path d="M168 56 236 30V134L168 108"/>
    <ellipse class="s" cx="236" cy="82" rx="10" ry="52"/>
    ${move("blink", `<circle class="f" cx="42" cy="56" r="6"/>`)}
    <path class="g" d="M58 56h40M36 112h110"/>
    <rect class="s" x="104" y="68" width="48" height="32" rx="3"/>
    ${move("charge", `<path class="a" d="M112 92h16"/>`)}`),
  "music": art("media", "Music", ["music", "musica", "song", "cancion", "notes", "notas", "audio", "spotify", "playlist", "sound", "sonido"], 200, 190, `
    ${move("float", `<path d="M66 142V44L146 28V126"/>
    <path class="a" d="M66 60 146 44"/>
    <ellipse cx="50" cy="144" rx="18" ry="13" transform="rotate(-18 50 144)"/>
    <ellipse cx="130" cy="128" rx="18" ry="13" transform="rotate(-18 130 128)"/>`)}
    ${move("pulse", `<path class="a" d="M168 70Q178 84 168 98"/>`)}
    ${move("pulse", `<path class="a" d="M180 60Q196 84 180 108"/>`, 0.4)}`),
  "mp3-file": fileArt("media", "Audio file", ["mp3", "audio", "wav", "flac", "m4a", "sound", "sonido", "music", "musica", "podcast", "grabacion"], `
    <path d="M58 106V60L94 52V98"/>
    <circle cx="51" cy="106" r="8"/>
    <circle cx="87" cy="98" r="8"/>
    ${move("pulse", `<path class="a" d="M58 70 94 62"/>`)}`),
  "mp4-file": fileArt("media", "Video file", ["mp4", "video", "mov", "avi", "mkv", "clip", "pelicula", "movie", "grabacion"], `
    <rect x="36" y="56" width="68" height="54" rx="4"/>
    <path class="g" d="M36 66h68M36 100h68"/>
    ${move("pulse", `<path class="a" d="M62 74v18l16-9Z"/>`)}`),
  "headphones": art("media", "Headphones", ["headphones", "audifonos", "headset", "auriculares", "music", "musica", "audio", "airpods", "audifono"], 220, 200, `
    <path d="M42 120V104A68 68 0 0 1 178 104V120"/>
    <path class="s" d="M52 104A58 58 0 0 1 168 104"/>
    <rect x="28" y="112" width="36" height="70" rx="14"/>
    <rect x="156" y="112" width="36" height="70" rx="14"/>
    <rect class="s" x="36" y="124" width="20" height="46" rx="8"/>
    <rect class="s" x="164" y="124" width="20" height="46" rx="8"/>
    ${move("pulse", `<path class="a" d="M16 132Q8 147 16 162M204 132Q212 147 204 162"/>`)}
    ${move("blink", `<circle class="f" cx="174" cy="176" r="2.5"/>`, 0.5)}`),
  "cd-disc": art("media", "CD", ["cd", "dvd", "disc", "disco", "blu-ray", "compact disc", "musica", "music", "backup"], 200, 200, `
    <circle cx="100" cy="100" r="88"/>
    ${move("spin", `${pivot(100, 100, 88)}<path class="a" d="M100 30A70 70 0 0 1 160 64"/><path class="s" d="M100 46A54 54 0 0 1 146 72M100 170A70 70 0 0 1 40 136M100 154A54 54 0 0 1 54 128"/>`)}
    <circle class="s" cx="100" cy="100" r="26"/>
    <circle cx="100" cy="100" r="9"/>`),
  "usb-drive": art("media", "USB drive", ["usb", "pendrive", "flash drive", "memoria usb", "memory stick", "pen drive", "almacenamiento", "storage"], 240, 110, `
    <rect x="70" y="20" width="156" height="70" rx="14"/>
    <rect x="14" y="30" width="56" height="50" rx="2"/>
    <rect class="g" x="26" y="44" width="12" height="9" rx="1"/>
    <rect class="g" x="46" y="44" width="12" height="9" rx="1"/>
    <path class="s" d="M70 32V78"/>
    ${move("blink", `<circle class="f" cx="204" cy="55" r="5"/>`)}
    ${decor(`<path class="g" d="M96 46h70M96 64h48"/>`)}`, { x: 84, y: 32, w: 104, h: 46 }),

  // --------------------------------------------------------------------- tools
  "screwdriver": art("tools", "Screwdriver", ["screwdriver", "atornillador", "destornillador", "desatornillador", "phillips", "paleta", "tool", "herramienta"], 260, 80, `
    <path d="M152 22H232Q248 22 248 40Q248 58 232 58H152Q144 58 144 50V30Q144 22 152 22Z"/>
    <path class="g" d="M172 30v20M188 30v20M204 30v20M220 30v20"/>
    <rect class="a" x="152" y="22" width="12" height="36" rx="2"/>
    <rect x="132" y="32" width="12" height="16" rx="2"/>
    <rect x="40" y="36" width="92" height="8" rx="2"/>
    <path d="M40 36 22 40 40 44"/>
    ${move("pulse", `<path class="a" d="M10 30 16 34M10 50 16 46M6 40h8"/>`)}`),
  "electric-screwdriver": art("tools", "Cordless drill", ["drill", "taladro", "atornillador electrico", "atornillador inalambrico", "cordless", "power tool", "herramienta electrica", "makita", "dewalt", "bosch"], 240, 210, `
    <path d="M70 26H196Q210 26 210 40V74Q210 88 196 88H70Z"/>
    <rect x="44" y="38" width="26" height="38" rx="4"/>
    <path class="g" d="M50 38v38M58 38v38"/>
    <path d="M10 57H44"/>
    ${move("pulse", `<path class="a" d="M22 40Q14 57 22 74M30 44Q24 57 30 70"/>`)}
    <path d="M120 88 108 172H162L172 88"/>
    <path class="a" d="M112 96Q100 104 106 120"/>
    <rect x="94" y="172" width="90" height="28" rx="5"/>
    ${[0, 1, 2].map((index) => move("charge", `<rect class="f" x="${150 + index * 9}" y="182" width="6" height="8" rx="1"/>`, r1(index * 0.3))).join("")}
    <path class="g" d="M150 40h44M150 48h44"/>`),
  "toolbox": art("tools", "Toolbox", ["toolbox", "caja de herramientas", "tools", "herramientas", "kit", "mantenimiento", "maintenance", "reparacion", "repair", "soporte en terreno"], 240, 190, `
    <rect x="50" y="34" width="12" height="28" rx="3"/>
    <path d="M56 62V84"/>
    <path d="M178 84V52M172 52A12 12 0 1 1 186 52"/>
    <path d="M84 84V64Q84 54 94 54H146Q156 54 156 64V84"/>
    <rect x="14" y="84" width="212" height="96" rx="6"/>
    <path d="M14 110H226"/>
    ${move("pulse", `<rect class="a" x="108" y="102" width="24" height="16" rx="3"/>`)}
    <path class="g" d="M30 180v4M210 180v4"/>`),
  "checklist": art("tools", "Checklist, ticked", ["checklist", "lista", "lista de verificacion", "check", "tick", "tareas", "tasks", "done", "listo", "completado", "completed", "to do", "clipboard", "portapapeles", "revision"], 200, 250, `
    <rect x="24" y="24" width="152" height="218" rx="10"/>
    <rect class="s" x="68" y="10" width="64" height="28" rx="7"/>
    <circle class="g" cx="100" cy="20" r="3"/>
    ${[64, 108, 152, 196].map((y, index) => `<rect x="44" y="${y}" width="24" height="24" rx="5"/>
    ${move("charge", `<path class="a" d="M49 ${y + 12}L55 ${y + 18}L64 ${y + 6}"/>`, r1(index * 0.6))}
    <path class="g" d="M82 ${y + 8}h74M82 ${y + 17}h48"/>`).join("")}`),
  "tools": art("tools", "Wrench and hammer", ["tools", "herramientas", "wrench", "llave", "hammer", "martillo", "mantenimiento", "maintenance", "reparacion", "repair", "settings"], 200, 200, `
    <g transform="rotate(45 100 100)"><rect x="34" y="94" width="104" height="12" rx="6"/><path d="M138 88H156L166 78H182V92H172V108H182V122H166L156 112H138Z"/><rect class="a" x="40" y="94" width="34" height="12" rx="6"/></g>
    ${move("sweep", `<g transform="rotate(-45 100 100)"><rect x="34" y="95" width="112" height="10" rx="5"/><path d="M146 76H170V124H146Z"/><path class="s" d="M146 84H134V96"/><rect class="a" x="40" y="95" width="34" height="10" rx="5"/></g>`)}`),
  "safety-helmet": art("tools", "Safety helmet", ["helmet", "casco", "casco de seguridad", "hard hat", "epp", "ppe", "seguridad", "safety", "obra", "construccion", "construction", "prevencion"], 240, 170, `
    <path d="M42 126C42 66 78 36 120 36C162 36 198 66 198 126"/>
    <path d="M104 37V126M136 37V126"/>
    <path class="s" d="M104 52C80 58 62 80 58 110M136 52C160 58 178 80 182 110"/>
    <path d="M16 126H224Q232 126 230 134L226 146H14L10 134Q8 126 16 126Z"/>
    ${move("pulse", `<path class="a" d="M48 112H192"/>`)}
    ${move("blink", `<rect class="f" x="112" y="70" width="16" height="12" rx="3"/>`, 0.4)}`),
  "electric-car": art("tools", "Electric car", ["car", "auto", "auto electrico", "electric car", "ev", "vehiculo", "vehicle", "sedan", "tesla", "model 3", "model s", "flota"], 340, 150, `
    <path d="M58 112H22Q16 112 16 104V96Q16 86 28 84L82 76Q112 46 150 42H208Q250 44 282 76L318 84Q328 86 328 98V104Q328 112 320 112H290M234 112H114"/>
    <path d="M58 112A28 28 0 0 1 114 112M234 112A28 28 0 0 1 290 112"/>
    <path class="s" d="M98 76Q124 54 150 52H176V76ZM186 52H208Q238 54 262 76H186Z"/>
    <path class="g" d="M182 80V108M130 92h12M228 92h12"/>
    ${wheel(86, 114, 23)}
    ${wheel(262, 114, 23)}
    ${move("pulse", `<path class="a" d="M304 88h18"/>`)}
    ${move("charge", `<path class="a" d="M42 88 36 96H44L38 104"/>`)}
    <path class="g" d="M6 140H334"/>`),
  "electric-pickup": art("tools", "Electric pickup truck", ["pickup", "camioneta", "camioneta electrica", "truck", "electric truck", "ev", "vehiculo", "vehicle", "cybertruck", "tesla", "flota"], 360, 150, `
    <path d="M16 108V88L28 80 168 34 344 74V108H316L306 88H254L244 108H120L110 88H62L52 108Z"/>
    <path class="s" d="M84 72 166 46 222 60V72Z"/>
    <path class="g" d="M222 60V104M232 74H340"/>
    ${wheel(86, 114, 22)}
    ${wheel(280, 114, 22)}
    ${move("pulse", `<path class="a" d="M22 84 80 66"/>`)}
    <path class="a" d="M336 80v16"/>
    <path class="g" d="M6 140H354"/>`),

  // --------------------------------------------------------------------- people
  "person": art("people", "Person", ["person", "user", "persona", "usuario", "employee", "colaborador", "people", "avatar"], 160, 190, `
    ${bust(80, 64, 40, { collar: "a" })}
    <path class="s" d="M46 50Q56 30 80 30Q104 30 114 50"/>
    ${decor(`<rect class="g" x="96" y="146" width="26" height="16" rx="3"/>`)}`, { x: 30, y: 144, w: 100, h: 30 }),
  "team": art("people", "Team", ["team", "people", "group", "equipo", "staff", "personas", "colaboradores", "department"], 300, 134, `
    ${bust(56, 40, 28, { delay: 1.3 })}
    ${bust(244, 40, 28, { delay: 2.2 })}
    ${bust(150, 36, 30, { collar: "a" })}`),
  "support-agent": art("people", "Support agent", ["support", "help desk", "mesa de ayuda", "soporte", "agent", "call center", "service desk", "headset", "tecnico"], 180, 200, `
    ${bust(90, 70, 40)}
    <path d="M44 72A46 46 0 0 1 136 72"/>
    <rect x="36" y="60" width="14" height="28" rx="5"/>
    <rect x="130" y="60" width="14" height="28" rx="5"/>
    <path d="M43 88C44 106 58 112 74 110"/>
    ${move("pulse", `<circle class="f" cx="78" cy="110" r="4.5"/>`)}
    ${decor(`<rect class="g" x="106" y="152" width="26" height="16" rx="3"/>`)}`, { x: 40, y: 150, w: 100, h: 30 }),
  "person-laptop": art("people", "Person at a laptop", ["user", "remote work", "teletrabajo", "laptop", "usuario", "home office", "employee", "working"], 240, 190, `
    ${bust(120, 50, 34, { bottom: 118 })}
    <path d="M56 118H184L176 176H64Z"/>
    ${move("pulse", `<circle class="a" cx="120" cy="146" r="8"/>`)}
    <path d="M44 176H196"/>
    <path class="g" d="M20 184H220"/>`),
  "photographer": art("people", "Person taking a photo", ["photographer", "fotografo", "sacando foto", "taking a photo", "camera", "camara", "foto", "photo", "evento", "event"], 220, 210, `
    <path d="M78.2 52A32 32 0 1 1 141.8 52"/>
    <path class="s" d="M86 34Q98 22 112 22Q128 22 136 32"/>
    <rect x="58" y="52" width="104" height="54" rx="7"/>
    <rect x="68" y="44" width="20" height="8" rx="2"/>
    <circle cx="110" cy="80" r="21"/>
    ${move("turn", `${pivot(110, 80, 12)}<circle class="s" cx="110" cy="80" r="12"/><path class="g" d="${rays(110, 80, 5, 12, 6)}"/>`)}
    ${move("blink", `<rect class="f" x="138" y="60" width="16" height="9" rx="2"/>`)}
    <path d="M100 106V132M120 106V132"/>
    <path d="M26 204V170C26 146 64 132 110 132C156 132 194 146 194 170V204"/>
    <path class="s" d="M52 162C44 136 48 112 62 106M168 162C176 136 172 112 158 106"/>
    <rect class="s" x="50" y="84" width="12" height="24" rx="5"/><rect class="s" x="158" y="84" width="12" height="24" rx="5"/>
    <path class="a" d="M96 132 110 146 124 132"/>`),

  // ----------------------------------------------------------------------- apps
  "office-suite": officeSuite(),
  "doc-app": app("Document app", ["word", "document", "documento", "text", "writer", "docx", "procesador de texto"], `
    <rect class="s" x="62" y="54" width="96" height="100" rx="2"/>
    <path d="M76 70h52"/>
    <path class="g" d="M76 84h68M76 94h68M76 104h56M76 114h68M76 124h40"/>
    ${move("blink", `<rect class="f" x="119" y="119" width="3" height="10"/>`)}`),
  "sheet-app": app("Spreadsheet app", ["excel", "spreadsheet", "hoja de calculo", "planilla", "xlsx", "cells", "celdas"], `
    <rect class="s" x="22" y="56" width="176" height="96" rx="2"/>
    <path class="g" d="${gridLines(22, 56, 176, 96, 6, 6)}"/>
    ${move("blink", `<rect class="f" x="84" y="91" width="23" height="10"/>`)}
    ${move("pulse", `<rect class="a" x="139.3" y="120" width="29.3" height="16"/>`, 0.9)}`),
  "slides-app": app("Presentation app", ["powerpoint", "presentation", "presentacion", "slides", "diapositivas", "pptx", "deck"], `
    <rect class="a" x="20" y="56" width="36" height="24" rx="2"/>
    <rect class="g" x="20" y="88" width="36" height="24" rx="2"/>
    <rect class="g" x="20" y="120" width="36" height="24" rx="2"/>
    <rect class="s" x="68" y="56" width="132" height="94" rx="2"/>
    <path d="M82 72h60"/>
    <path class="g" d="M82 136h100"/>
    ${[[88, 116, 20], [110, 100, 36], [132, 88, 48], [154, 106, 30]].map(([x, y, h], index) => move("charge", `<rect class="f" x="${x}" y="${y}" width="14" height="${h}"/>`, r1(index * 0.4))).join("")}`),
  "mail-app": app("Mail app", ["outlook", "mail", "email", "correo", "inbox", "bandeja", "calendar", "exchange"], `
    <path class="g" d="M22 62h36M22 76h28M22 90h36M22 104h24"/>
    <path class="s" d="M70 52V156"/>
    <rect x="86" y="64" width="104" height="70" rx="4"/>
    <path d="M86 70 138 104 190 70"/>
    ${move("blink", `<circle class="f" cx="190" cy="64" r="7"/>`)}`),
  "meeting-app": app("Meeting app", ["teams", "meeting", "reunion", "video call", "videollamada", "chat", "zoom", "conference"], `
    ${[[22, 52], [114, 52], [22, 96], [114, 96]].map(([x, y], index) => {
      const cx = x + 42;
      const tile = `<rect class="${index ? "s" : "a"}" x="${x}" y="${y}" width="84" height="38" rx="3"/>`;
      return `${index ? tile : move("pulse", tile)}<circle cx="${cx}" cy="${y + 14}" r="6"/><path d="M${cx - 12} ${y + 34}C${cx - 12} ${y + 23} ${cx + 12} ${y + 23} ${cx + 12} ${y + 34}"/>`;
    }).join("")}
    <circle class="g" cx="92" cy="148" r="5"/>
    ${move("pulse", `<circle class="a" cx="110" cy="148" r="5"/>`, 0.6)}
    <circle class="g" cx="128" cy="148" r="5"/>`),
  "cloud-drive": app("Cloud drive", ["onedrive", "cloud", "nube", "sync", "sincronizar", "storage", "drive", "archivos"], `
    <path d="M74 140H150C166 140 178 128 178 113C178 98 166 88 151 90C147 74 133 64 116 66C101 68 91 79 89 92C75 91 62 102 62 116C62 129 70 140 74 140Z"/>
    ${move("spin", `${pivot(120, 114, 17)}<path class="a" d="M107 110A13 13 0 0 1 132 108M133 118A13 13 0 0 1 108 120M126 104 132 108 134 101M114 124 108 120 106 127"/>`)}`),
  "intranet-app": app("Intranet site", ["sharepoint", "intranet", "site", "sitio", "portal", "collaboration", "colaboracion", "documents", "news"], `
    <rect class="s" x="22" y="54" width="176" height="36" rx="2"/>
    <path class="g" d="M32 68h60M32 78h40"/>
    ${move("pulse", `<path class="a" d="M150 72 171 63M150 72 171 81"/><circle class="a" cx="150" cy="72" r="5"/><circle class="a" cx="175" cy="61" r="4"/><circle class="a" cx="175" cy="83" r="4"/>`)}
    ${[22, 83, 144].map((x) => `<rect class="s" x="${x}" y="98" width="54" height="52" rx="2"/><path class="g" d="M${x + 8} 110h38M${x + 8} 120h28M${x + 8} 130h34"/>`).join("")}`),
  "notebook-app": app("Notebook app", ["onenote", "notes", "notas", "notebook", "cuaderno", "apuntes"], `
    <rect class="s" x="44" y="54" width="116" height="98" rx="3"/>
    ${[66, 82, 98, 114, 130].map((y) => `<circle class="g" cx="44" cy="${y}" r="4"/>`).join("")}
    <rect class="a" x="160" y="60" width="14" height="20" rx="2"/>
    <rect class="g" x="160" y="84" width="14" height="20" rx="2"/>
    <rect class="g" x="160" y="108" width="14" height="20" rx="2"/>
    <path class="g" d="M60 72h84M60 86h84M60 100h60"/>
    ${move("float", `<path d="M112 142 146 108 154 116 120 150 108 154Z"/><path class="g" d="M140 114 148 122"/>`)}`),
  "database-app": app("Database app", ["access", "database", "base de datos", "tables", "tablas", "sql", "relations"], `
    ${[24, 126].map((x) => `<rect class="s" x="${x}" y="56" width="70" height="92" rx="2"/><path d="M${x} 74H${x + 70}"/><path class="g" d="M${x} 92H${x + 70}M${x} 110H${x + 70}M${x} 128H${x + 70}"/>`).join("")}
    <rect class="f" x="30" y="61" width="8" height="8" rx="1"/>
    ${move("pulse", `<path class="a" d="M94 101H110V119H126"/><circle class="f" cx="94" cy="101" r="3"/><circle class="f" cx="126" cy="119" r="3"/>`)}`),
  "form-app": app("Form app", ["forms", "survey", "encuesta", "formulario", "quiz", "poll", "questionnaire"], `
    <path d="M30 64h110"/>
    ${[82, 102, 122].map((y) => `<circle class="s" cx="36" cy="${y}" r="6"/><path class="g" d="M50 ${y}h${y === 102 ? 76 : 60}"/>`).join("")}
    ${move("blink", `<circle class="f" cx="36" cy="102" r="3"/>`)}
    ${move("pulse", `<rect class="a" x="146" y="132" width="50" height="20" rx="10"/>`, 0.5)}`),
  "board-app": app("Task board", ["planner", "kanban", "tasks", "tareas", "board", "tablero", "trello", "jira"], `
    <path d="M26 60h30M88 60h30M150 60h30"/>
    <path class="g" d="M80 54V152M142 54V152"/>
    ${[[26, 70], [26, 98], [26, 126], [88, 70], [150, 70], [150, 98]].map(([x, y]) => `<rect class="s" x="${x}" y="${y}" width="46" height="22" rx="3"/>`).join("")}
    ${move("float", `<rect class="a" x="88" y="100" width="46" height="22" rx="3"/>`)}`),
  "todo-app": app("Checklist app", ["to do", "lists", "checklist", "lista", "tareas", "todo", "pendientes", "tasks"], `
    ${[64, 90, 116, 142].map((y, index) => {
      const check = `<path class="a" d="M31 ${y} 35 ${y + 4} 41 ${y - 4}"/>`;
      return `<rect class="s" x="28" y="${y - 8}" width="16" height="16" rx="3"/><path class="g" d="M56 ${y}h${[110, 90, 120, 80][index]}"/>${index < 2 ? check : index === 2 ? move("blink", check) : ""}`;
    }).join("")}`),
  "dashboard-app": app("Dashboard app", ["power bi", "dashboard", "report", "reporte", "bi", "analytics", "charts", "graficos", "kpi"], `
    ${[[28, 30], [46, 52], [64, 40], [82, 70]].map(([x, h], index) => move("charge", `<rect class="f" x="${x}" y="${146 - h}" width="12" height="${h}"/>`, r1(index * 0.4))).join("")}
    <path class="g" d="M24 146H100M106 54V152"/>
    <rect class="s" x="114" y="56" width="84" height="26" rx="2"/>
    <path d="M122 69h40"/>
    ${move("pulse", `<path class="a" d="M114 138 132 118 150 126 170 100 196 90"/>`, 0.4)}
    <path class="g" d="M114 146H198"/>`),
  "flow-app": app("Automation app", ["power automate", "flow", "automation", "automatizacion", "workflow", "flujo", "rpa"], `
    ${[24, 88, 152].map((x) => `<rect class="s" x="${x}" y="60" width="44" height="30" rx="4"/>`).join("")}
    <rect class="s" x="88" y="116" width="44" height="30" rx="4"/>
    <path class="a" d="M50 66 42 76H50L44 85"/>
    <path class="g" d="M68 75H88M132 75H152M110 90V116"/>
    ${[[78, 75], [142, 75], [110, 103]].map(([cx, cy], index) => move("pulse", `<circle class="f" cx="${cx}" cy="${cy}" r="3.5"/>`, r1(index * 0.4))).join("")}`),
  "diagram-app": app("Diagram app", ["visio", "diagram", "diagrama", "flowchart", "draw.io", "shapes", "formas"], `
    <rect class="s" x="24" y="60" width="50" height="30" rx="2"/>
    <path class="s" d="M118 56 146 75 118 94 90 75Z"/>
    <rect class="s" x="24" y="116" width="50" height="30" rx="2"/>
    <circle class="s" cx="172" cy="131" r="17"/>
    <path class="g" d="M49 90V116M146 75H172V114M74 131H155"/>
    ${move("pulse", `<path class="a" d="M74 75H90"/>`)}`),
  "gantt-app": app("Project timeline", ["project", "gantt", "proyecto", "timeline", "cronograma", "schedule", "planning", "hitos"], `
    <path class="g" d="M22 64H198M66 54V152M110 54V152M154 54V152"/>
    <rect class="s" x="30" y="74" width="60" height="12" rx="2"/>
    ${move("charge", `<rect class="f" x="33" y="77" width="34" height="6"/>`)}
    <rect class="s" x="70" y="94" width="70" height="12" rx="2"/>
    <rect class="s" x="120" y="114" width="50" height="12" rx="2"/>
    <path class="f" d="M182 128 188 134 182 140 176 134Z"/>
    ${move("pulse", `<path class="a" d="M134 54V152"/>`, 0.5)}`),
  "booking-app": app("Booking calendar", ["bookings", "calendar", "calendario", "agenda", "appointment", "cita", "reserva", "schedule"], `
    <rect class="s" x="24" y="56" width="110" height="94" rx="3"/>
    <path d="M24 74H134"/>
    <path d="M48 50v12M110 50v12"/>
    <path class="g" d="${gridLines(24, 74, 110, 76, 5, 4)}"/>
    ${move("blink", `<rect class="f" x="71" y="96" width="16" height="13"/>`)}
    <circle cx="172" cy="112" r="22"/>
    <path d="M172 112h10"/>
    ${move("turn", `${pivot(172, 112, 22)}<path class="a" d="M172 112V96"/>`)}`),
  "video-app": app("Video app", ["stream", "video", "clipchamp", "player", "reproductor", "recording", "grabacion"], `
    <rect class="s" x="22" y="54" width="176" height="74" rx="3"/>
    ${move("pulse", `<path class="a" d="M100 74V108L128 91Z"/>`)}
    <path class="g" d="M22 142H198"/>
    <path class="a" d="M22 142H92"/>
    <circle class="f" cx="92" cy="142" r="4.5"/>`),
  "whiteboard-app": app("Whiteboard app", ["whiteboard", "pizarra", "brainstorm", "sketch", "loop", "ideas"], `
    <path class="s" d="M28 120C44 72 64 140 84 96S120 70 136 108"/>
    <rect class="a" x="150" y="56" width="42" height="36" rx="2"/>
    <rect class="g" x="156" y="100" width="36" height="32" rx="2"/>
    ${move("float", `<path d="M66 140 100 106 110 116 76 150 60 154Z"/><path class="g" d="M94 112 104 122"/>`)}`),
  "assistant-app": app("AI assistant", ["copilot", "ai", "assistant", "asistente", "ia", "chat", "bot", "sparkle"], `
    <rect class="s" x="104" y="54" width="94" height="26" rx="12"/>
    <path class="g" d="M116 67h60"/>
    <rect class="s" x="22" y="88" width="120" height="40" rx="12"/>
    <path class="g" d="M36 102h90M36 114h56"/>
    ${move("pulse", `<path class="a" d="M172 102C174 116 178 120 192 122C178 124 174 128 172 142C170 128 166 124 152 122C166 120 170 116 172 102Z"/>`)}
    ${move("pulse", `<path class="f" d="M38 136C39 141 40 142 45 143C40 144 39 145 38 150C37 145 36 144 31 143C36 142 37 141 38 136Z"/>`, 0.8)}`),
  "device-app": app("Device management", ["intune", "device management", "mdm", "gestion de dispositivos", "endpoint", "politicas", "policies", "inventory"], `
    <rect class="s" x="28" y="60" width="80" height="52" rx="3"/>
    <path d="M20 114H116L112 122H24Z"/>
    <rect class="s" x="124" y="62" width="28" height="54" rx="5"/>
    <path class="g" d="M134 110h8"/>
    <circle class="a" cx="174" cy="128" r="6"/>
    ${move("turn", `${pivot(174, 128, 20)}<circle class="a" cx="174" cy="128" r="13"/><path class="a" d="${rays(174, 128, 13, 19, 8)}"/>`)}`),
  "identity-app": app("Identity and access", ["entra", "azure ad", "active directory", "identity", "identidad", "login", "sso", "credenciales", "mfa"], `
    <rect class="s" x="24" y="58" width="112" height="78" rx="6"/>
    <circle cx="54" cy="88" r="11"/>
    <path d="M38 120C38 106 70 106 70 120"/>
    <path class="g" d="M84 82h40M84 94h30M84 106h36"/>
    ${move("pulse", `<circle class="a" cx="168" cy="82" r="13"/><path class="a" d="M168 95V142M168 120h11M168 132h8"/>`)}`),
  "app-builder": app("App builder", ["power apps", "low code", "app builder", "aplicaciones", "no code", "constructor"], `
    <rect class="s" x="118" y="52" width="56" height="104" rx="8"/>
    <path class="g" d="M138 60h16"/>
    <rect class="g" x="128" y="70" width="36" height="16" rx="2"/>
    <rect class="g" x="128" y="92" width="36" height="16" rx="2"/>
    <rect class="g" x="128" y="114" width="36" height="16" rx="2"/>
    <path class="g" d="M84 107h28M106 102 112 107 106 112"/>
    ${move("float", `<rect class="a" x="36" y="96" width="44" height="22" rx="3"/>`)}`),

  // ---------------------------------------------------------------- app icons
  "tile-docs": tile("Documents icon", ["word", "documento", "texto", "procesador de texto", "docs"], `
    <path d="M38 28h32l14 14v50H38Z"/><path class="s" d="M70 28v14h14"/>
    <path class="s" d="M46 52h30M46 60h30M46 68h30M46 76h18"/>
    ${move("blink", `<path class="a" d="M68 71v10"/>`)}`),
  "tile-sheets": tile("Spreadsheet icon", ["excel", "hoja de calculo", "planilla", "tabla", "sheets"], `
    <rect x="32" y="32" width="56" height="56" rx="4"/>
    <path class="g" d="${gridLines(32, 32, 56, 56, 4, 4)}"/><path class="s" d="M32 46H88"/>
    ${move("pulse", `<rect class="f" x="47" y="49" width="10" height="10" rx="1"/>`)}
    ${move("pulse", `<rect class="f" x="61" y="63" width="10" height="10" rx="1"/>`, 1.2)}`),
  "tile-slides": tile("Presentation icon", ["powerpoint", "presentacion", "diapositivas", "slides", "exposicion"], `
    <rect x="28" y="32" width="64" height="42" rx="3"/>
    <path class="s" d="M60 74v10M48 90l12-6 12 6"/>
    <path class="s" d="M40 66v-8M50 66v-14M60 66v-10"/>
    ${move("charge", `<path class="a" d="M70 66v-22"/>`)}
    ${move("pulse", `<circle class="f" cx="82" cy="44" r="2.5"/>`, 0.8)}`),
  "tile-mail": tile("Mail icon", ["outlook", "correo", "email", "mail", "bandeja de entrada"], `
    ${move("float", `<rect x="30" y="42" width="60" height="40" rx="4"/><path class="s" d="M30 46 60 66 90 46"/>`)}
    ${move("blink", `<circle class="f" cx="88" cy="38" r="6"/>`)}`),
  "tile-chat": tile("Chat and meetings icon", ["teams", "chat", "reuniones", "videollamada", "mensajes", "llamada"], `
    <path d="M36 32h36a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H50l-10 9v-9h-4a6 6 0 0 1-6-6V38a6 6 0 0 1 6-6Z"/>
    <path class="s" d="M84 50a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6h-2v8l-9-8H64a6 6 0 0 1-6-6v-2"/>
    ${move("blink", `<circle class="f" cx="44" cy="48" r="2.5"/>`)}
    ${move("blink", `<circle class="f" cx="54" cy="48" r="2.5"/>`, 0.3)}
    ${move("blink", `<circle class="f" cx="64" cy="48" r="2.5"/>`, 0.6)}`),
  "tile-cloud": tile("Cloud files icon", ["onedrive", "nube", "archivos", "sincronizar", "almacenamiento", "drive"], `
    <path d="M42 80H80C92 80 94 62 82 60C80 46 63 42 57 54C46 51 34 62 38 74C39 78 40 80 42 80Z"/>
    ${move("float", `<path class="a" d="M62 74V60M55 66l7-7 7 7"/>`)}`),
  "tile-sites": tile("Team sites icon", ["sharepoint", "intranet", "sitio", "portal", "sitios de equipo"], `
    <circle cx="60" cy="40" r="9"/><circle cx="40" cy="76" r="9"/><circle cx="80" cy="76" r="9"/>
    <path class="s" d="M55 48 45 68M65 48 75 68M49 76h22"/>
    ${move("pulse", `<circle class="f" cx="60" cy="40" r="3"/>`)}
    ${move("pulse", `<circle class="f" cx="40" cy="76" r="3"/>`, 0.8)}
    ${move("pulse", `<circle class="f" cx="80" cy="76" r="3"/>`, 1.6)}`),
  "tile-notes": tile("Notebook icon", ["onenote", "notas", "cuaderno", "apuntes", "notebook"], `
    <rect x="34" y="28" width="44" height="64" rx="4"/>
    <path class="s" d="M34 40h-5M34 52h-5M34 64h-5M34 76h-5"/>
    <path class="g" d="M44 44h24M44 54h24M44 64h16"/>
    ${move("wiggle", `<path class="a" d="M90 46l6 6-24 24-9 3 3-9Z"/>`)}`),
  "tile-planner": tile("Task board icon", ["planner", "tareas", "kanban", "plan", "tablero"], `
    <rect class="g" x="28" y="32" width="18" height="56" rx="3"/><rect class="g" x="51" y="32" width="18" height="56" rx="3"/><rect class="g" x="74" y="32" width="18" height="56" rx="3"/>
    <rect x="31" y="36" width="12" height="10" rx="2"/><rect x="31" y="50" width="12" height="10" rx="2"/><rect x="31" y="64" width="12" height="10" rx="2"/>
    <rect x="54" y="36" width="12" height="10" rx="2"/>
    <rect x="77" y="36" width="12" height="10" rx="2"/><rect x="77" y="50" width="12" height="10" rx="2"/>
    ${move("float", `<rect class="a" x="54" y="52" width="12" height="10" rx="2"/>`)}`),
  "tile-forms": tile("Forms icon", ["forms", "formulario", "encuesta", "votacion", "quiz"], `
    <rect x="30" y="28" width="60" height="64" rx="4"/>
    <circle class="s" cx="42" cy="46" r="5"/><circle cx="42" cy="62" r="5"/><circle class="s" cx="42" cy="78" r="5"/>
    <path class="g" d="M52 46h28M52 62h28M52 78h20"/>
    ${move("blink", `<circle class="f" cx="42" cy="62" r="2.2"/>`)}`),
  "tile-reports": tile("Reports icon", ["power bi", "informes", "reportes", "dashboard", "kpi", "graficos"], `
    <path class="s" d="M32 30v56h58"/>
    <path d="M44 84v-18M56 84v-30M68 84v-22"/>
    ${move("charge", `<path class="a" d="M80 84v-42"/>`)}
    <path class="g" d="M44 58 56 46 68 52 80 36"/>`),
  "tile-flows": tile("Automation icon", ["power automate", "flujo", "automatizacion", "workflow", "proceso"], `
    <rect x="26" y="52" width="18" height="18" rx="4"/><circle cx="60" cy="61" r="9"/><rect x="76" y="52" width="18" height="18" rx="4"/>
    <path class="s" d="M44 61h7M69 61h7"/>
    <path class="a" d="M62 30 55 42h9l-7 11"/>
    ${move("pulse", `<circle class="f" cx="35" cy="61" r="3"/>`)}
    ${move("pulse", `<circle class="f" cx="60" cy="61" r="3"/>`, 0.6)}
    ${move("pulse", `<circle class="f" cx="85" cy="61" r="3"/>`, 1.2)}
    <path class="s" d="M35 70v12h50V70"/>`),
  "tile-security": tile("Security icon", ["defender", "seguridad", "proteccion", "antivirus", "amenazas"], `
    <path d="M60 28 84 37V56C84 72 73 84 60 90 47 84 36 72 36 56V37Z"/>
    <path class="a" d="M49 58l7 7 14-15"/>
    ${move("scan", `<path class="g" d="M46 60h28"/>`)}`),
  "tile-assistant": tile("AI assistant icon", ["copilot", "asistente", "ia", "inteligencia artificial", "ai", "chat ia"], `
    <path d="M58 30C60 48 64 54 82 58 64 62 60 68 58 86 56 68 52 62 34 58 52 54 56 48 58 30Z"/>
    ${move("blink", `<path class="a" d="M84 30C85 36 86 37 92 38 86 39 85 40 84 46 83 40 82 39 76 38 82 37 83 36 84 30Z"/>`)}
    ${move("blink", `<path class="a" d="M84 74C85 78 86 79 90 80 86 81 85 82 84 86 83 82 82 81 78 80 82 79 83 78 84 74Z"/>`, 0.9)}`),
  "tile-calendar": tile("Bookings icon", ["bookings", "calendario", "agenda", "reservas", "citas", "turnos"], `
    <rect x="30" y="36" width="60" height="52" rx="4"/><path d="M30 50H90"/>
    <path class="s" d="M44 30v12M76 30v12"/>
    <path class="g" d="${gridLines(30, 50, 60, 38, 4, 3)}"/>
    ${move("pulse", `<rect class="f" x="62" y="64" width="11" height="8" rx="1.5"/>`)}`),
  "tile-tasks": tile("To-do icon", ["to do", "pendientes", "checklist", "lista de tareas", "recordatorios"], `
    <rect x="32" y="34" width="12" height="12" rx="3"/><rect x="32" y="54" width="12" height="12" rx="3"/><rect x="32" y="74" width="12" height="12" rx="3"/>
    <path d="M35 40l3 3 5-6M35 60l3 3 5-6"/>
    <path class="g" d="M52 40h34M52 60h28M52 80h32"/>
    ${move("charge", `<path class="a" d="M35 80l3 3 5-6"/>`)}`),
  "tile-whiteboard": tile("Whiteboard icon", ["whiteboard", "pizarra", "lluvia de ideas", "brainstorming", "dibujo"], `
    <rect x="24" y="32" width="72" height="48" rx="3"/>
    <path class="s" d="M40 80l-6 12M80 80l6 12"/>
    <path class="s" d="M32 66c6-12 12 6 18-6s10 4 14-2"/>
    ${move("float", `<rect class="a" x="72" y="40" width="16" height="16" rx="2"/><path class="a" d="M76 47h8M76 51h5"/>`)}`),
  "tile-video": tile("Video icon", ["stream", "clipchamp", "video", "grabacion", "editor de video"], `
    <rect x="26" y="32" width="68" height="50" rx="6"/>
    ${move("pulse", `<path class="a" d="M54 44v20l16-10Z"/>`)}
    <path class="g" d="M34 74h52"/>
    ${move("charge", `<path class="a" d="M34 74h22"/>`, 0.4)}`),
  "tile-devices": tile("Device management icon", ["intune", "dispositivos", "mdm", "endpoint", "gestion de equipos"], `
    <rect x="26" y="38" width="46" height="30" rx="2"/><path d="M20 72h58"/>
    <rect x="78" y="46" width="18" height="32" rx="3"/>
    ${move("turn", `${pivot(49, 53, 11)}<path class="s" d="${rays(49, 53, 6, 10, 8)}"/><circle class="s" cx="49" cy="53" r="6"/>`)}
    ${move("blink", `<circle class="f" cx="87" cy="72" r="2"/>`)}`),
  "tile-browser": tile("Browser icon", ["edge", "navegador", "internet", "web", "chrome"], `
    <circle cx="58" cy="58" r="26"/>
    <ellipse class="s" cx="58" cy="58" rx="11" ry="26"/>
    <path class="s" d="M32 58h52M36 45h44M36 71h44"/>
    ${move("float", `<path class="a" d="M76 70v18l5-5 4 8 3-1.5-4-8h7Z"/>`)}`),
};

export const illustrationNames = Object.keys(illustrationRegistry);

/** Illustrations of one category, in catalogue order. */
export const illustrationsIn = (category) => illustrationNames.filter((name) => illustrationRegistry[name].category === category);

/** Illustrations that can carry text on the drawing. */
export const illustrationsWithText = illustrationNames.filter((name) => illustrationRegistry[name].slot);

/** Illustrations with moving parts. */
export const illustrationsWithMotion = illustrationNames.filter((name) => /class="m-/.test(illustrationRegistry[name].body));

/** Drawings with numbered RJ45 ports (switches, router, PoE injector, wall jack). */
export const illustrationsWithPorts = illustrationNames.filter((name) => illustrationRegistry[name].ports);

/** Port count and layout of a drawing (`{ count, rows, columns }`), or null. Two-row switches put odd ports on top. */
export const illustrationPorts = (name) => (illustrationRegistry[name] || {}).ports || null;

const PORT = /<!--p:(\d+)-->([\s\S]*?)<!--\/p-->/g;
const SHAPE = /<(path|rect|circle)\b([^>]*?)\/>/g;
const unwrap = (inner) => inner.replace(/<g class="m-[a-z]+"(?: data-d="[\d.]+")?>([\s\S]*?)<\/g>/g, "$1");

/** Lights the chosen ports (lime, blinking when live) and dims the rest; no choice keeps the drawing as it is. */
function markPorts(source, chosen) {
  const picked = new Set((Array.isArray(chosen) ? chosen : []).map(Number).filter(Number.isInteger));
  return source.replace(PORT, (_, number, inner) => {
    if (!picked.size) return inner;
    const still = unwrap(inner);
    if (!picked.has(Number(number))) return still.replace(/class="a"/g, 'class="s"').replace(/class="f"/g, 'class="g"');
    const lit = still.replace(SHAPE, (__, tag, rest) => `<${tag} class="${tag === "circle" ? "f" : "a"}"${rest.replace(/\sclass="[sgafn]"/, "")}/>`);
    return `<g class="m-blink">${lit}</g>`;
  });
}

/** Names whose id, label or keywords contain the query. */
export function findIllustrations(query = "") {
  const words = String(query).toLowerCase().trim();
  if (!words) return illustrationNames;
  return illustrationNames.filter((name) => {
    const entry = illustrationRegistry[name];
    return [name, entry.label, ...entry.keywords].some((value) => value.toLowerCase().includes(words));
  });
}

const ELEMENT = /<(path|rect|circle|ellipse|line|polyline|polygon)\b([^>]*?)\s*\/>/g;
const MOVING = /<g class="m-([a-z]+)"(?: data-d="([\d.]+)")?>/g;

/**
 * One illustration scaled into a box, centred, with its proportions kept.
 * `accent` draws the main line in lime. `draw` traces every line in turn and
 * lights the accent fills at the end (it plays once and holds; reduced motion
 * shows the finished drawing). `live` sets the moving parts going (fans turn,
 * lights blink, signals pulse) until the page stops motion. `text` is written
 * on the drawing's slot, if it has one, in place of its decoration.
 */
export function illustration(name, x, y, width, height, {
  accent = false,
  title = null,
  text: inner = null,
  draw = false,
  live = false,
  delay = 0,
  duration = 1.8,
  ports = null,
} = {}) {
  const entry = illustrationRegistry[name];
  const w = Math.max(8, toNumber(width, 120));
  const h = Math.max(8, toNumber(height, 120));
  if (!entry) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${theme.line}" stroke-width="1.5" stroke-dasharray="6 5"/>`;
  }
  const scale = Math.min(w / entry.w, h / entry.h);
  const ox = r1(x + (w - entry.w * scale) / 2);
  const oy = r1(y + (h - entry.h * scale) / 2);
  const stroke = r1(clamp(Math.min(entry.w, entry.h) * scale / 80, 1.2, 2.6));
  const words = inner === null || inner === undefined ? "" : String(inner).trim();
  const withText = Boolean(words && entry.slot);
  const marked = markPorts(entry.body, ports);
  const source = withText ? marked.replace(/<!--d-->[\s\S]*?<!--\/d-->/g, "") : marked.replace(/<!--\/?d-->/g, "");
  const elements = [...source.matchAll(ELEMENT)].filter((match) => !/\sclass="n"/.test(match[2]));
  const step = elements.length > 1 ? Math.min(0.12, (toNumber(duration, 1.8) * 0.55) / elements.length) : 0;
  const lineTime = Math.max(0.3, toNumber(duration, 1.8) * 0.45);
  let index = 0;
  const body = source.replace(ELEMENT, (_, tag, rest) => {
    const kind = (rest.match(/\sclass="([sgafn])"/) || [])[1] || "";
    const attributes = rest.replace(/\sclass="[sgafn]"/, "");
    if (kind === "n") return `<${tag}${attributes} fill="none" stroke="none"/>`;
    const paint = kind === "f"
      ? `fill="${theme.accent}" stroke="none"`
      : `stroke="${kind === "a" ? theme.accent : kind === "s" ? theme.lineStrong : kind === "g" ? theme.line : accent ? theme.accent : theme.text}"${kind === "g" ? ` stroke-opacity="0.7"` : ""}`;
    let motion = "";
    if (draw) {
      const start = r1(toNumber(delay) + index * step);
      motion = kind === "f"
        ? ` class="dt-anim-appear" style="animation-delay:${r1(start + lineTime)}s"`
        : ` pathLength="100" class="dt-anim-draw" style="animation-duration:${lineTime}s;animation-delay:${start}s"`;
      index += 1;
    }
    return `<${tag}${attributes} ${paint} vector-effect="non-scaling-stroke"${motion}/>`;
  }).replace(MOVING, (_, kind, offset) => {
    if (!live || !artMotions.includes(kind)) return "<g>";
    // Loops start after the drawing is traced, so the two do not overlap.
    const start = r1(toNumber(offset, 0) + (draw ? toNumber(delay) + toNumber(duration, 1.8) : 0));
    return `<g class="dt-anim-art-${kind}"${start ? ` style="animation-delay:${start}s"` : ""}>`;
  }).replace(/\s*\n\s*/g, "");
  let label = "";
  if (withText) {
    const slot = entry.slot;
    const sw = slot.w * scale;
    const sh = slot.h * scale;
    const size = r1(clamp(Math.min(sh * 0.42, (sw * 0.9) / Math.max(1, words.length * 0.62)), 7, 64));
    label = text(r1(ox + (slot.x + slot.w / 2) * scale), r1(oy + (slot.y + slot.h / 2) * scale + size * 0.35), words, {
      size, weight: 600, family: "var(--dt-font-display)", anchor: "middle", fill: theme.text,
    });
    if (draw) label = `<g class="dt-anim-appear" style="animation-delay:${r1(toNumber(delay) + toNumber(duration, 1.8) * 0.8)}s">${label}</g>`;
  }
  return `<g class="dt-illustration" data-art="${escapeXml(name)}">${title ? `<title>${escapeXml(title)}</title>` : ""}<g transform="translate(${ox} ${oy}) scale(${Number(scale.toFixed(4))})" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</g>${label}</g>`;
}
