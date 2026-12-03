// Line illustrations of hardware, networks, buildings and energy.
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
  { id: "computers", label: "Computers", description: "Monitors, desktop towers, laptops, phones and peripherals." },
  { id: "components", label: "Components", description: "Processors, graphics cards, memory, boards, drives and power." },
  { id: "network", label: "Network and space", description: "Routers, server racks, satellite dishes and satellites." },
  { id: "energy", label: "Buildings and energy", description: "Buildings, sun, solar panels, plugs, batteries and power lines." },
];

/** Moving parts of `live` illustrations. They loop, and stop under reduced motion or a still presentation. */
export const artMotions = ["spin", "slow", "blink", "pulse", "float", "sweep", "charge"];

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
 * `w` × `h` is the art's own grid. `slot`, when present, is where the node's
 * subtitle is written on the drawing (a model name on a card, a size on a drive).
 */
const art = (category, label, keywords, w, h, body, slot = null) => ({ category, label, keywords, w, h, body, slot });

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
};

export const illustrationNames = Object.keys(illustrationRegistry);

/** Illustrations of one category, in catalogue order. */
export const illustrationsIn = (category) => illustrationNames.filter((name) => illustrationRegistry[name].category === category);

/** Illustrations that can carry text on the drawing. */
export const illustrationsWithText = illustrationNames.filter((name) => illustrationRegistry[name].slot);

/** Illustrations with moving parts. */
export const illustrationsWithMotion = illustrationNames.filter((name) => /class="m-/.test(illustrationRegistry[name].body));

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
  const source = withText ? entry.body.replace(/<!--d-->[\s\S]*?<!--\/d-->/g, "") : entry.body.replace(/<!--\/?d-->/g, "");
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
