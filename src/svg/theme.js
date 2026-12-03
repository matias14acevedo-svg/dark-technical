// Custom palettes for one diagram.
//
// A specification may carry `theme`: new values for the eight colours of the
// main palette (and `textMuted`). Every component already paints with the
// palette's CSS variables, so a theme recolours shapes, lines, text, icons,
// charts and tables at once, inside that diagram only.
//
// `extractPalette` finds the main colours of an image (RGBA pixels), and
// `harmonize` builds a full, legible theme from one or two of them: neutrals
// take a faint tint of the accent's hue and every accent is kept readable on
// the background.

/** Theme keys: the eight palette colours, plus the muted text extra. */
export const themeKeys = ["canvas", "surface", "surfaceRaised", "line", "lineStrong", "text", "accent", "accentSecondary", "textMuted"];
export const themeModes = ["dark", "light"];
export const hexPattern = /^#[0-9a-f]{6}$/i;

const tokenOf = (key) => `--dt-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function hexToRgb(hex) {
  const value = String(hex).replace("#", "");
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((channel) => Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export function rgbToHsl([r, g, b]) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === R) h = (G - B) / d + (G < B ? 6 : 0);
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  return [h * 60, s, l];
}

export function hslToRgb([h, s, l]) {
  const hue = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [channel(hue + 1 / 3) * 255, channel(hue) * 255, channel(hue - 1 / 3) * 255];
}

const hsl = (h, s, l) => rgbToHex(hslToRgb([h, clamp(s, 0, 1), clamp(l, 0, 1)]));

/** WCAG relative luminance of a hex colour. */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours (1 to 21). */
export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** True for whites, blacks and greys: colours with no usable hue. */
export function isNeutral(hex) {
  const [, s, l] = rgbToHsl(hexToRgb(hex));
  return s < 0.18 || l > 0.94 || l < 0.08;
}

/** Only the valid keys of a theme, with upper-case hex values. */
export function cleanTheme(theme) {
  if (!isObject(theme)) return null;
  const out = {};
  for (const key of themeKeys) if (typeof theme[key] === "string" && hexPattern.test(theme[key])) out[key] = theme[key].toUpperCase();
  if (themeModes.includes(theme.mode)) out.mode = theme.mode;
  return Object.keys(out).some((key) => key !== "mode") ? out : null;
}

/** CSS custom properties for a theme, as `--dt-accent:#…;…`. */
export function themeVariables(theme) {
  const clean = cleanTheme(theme);
  if (!clean) return "";
  return themeKeys.filter((key) => clean[key]).map((key) => `${tokenOf(key)}:${clean[key]}`).join(";");
}

/**
 * The main colours of an image. `data` is RGBA bytes (ImageData.data);
 * transparent pixels are skipped. Returns up to `count` colours, most common
 * first, as `{ hex, share }` with `share` from 0 to 1.
 */
export function extractPalette(data, { count = 6, samples = 40000 } = {}) {
  const pixels = Math.floor((data && data.length ? data.length : 0) / 4);
  if (!pixels) return [];
  const stride = Math.max(1, Math.floor(pixels / samples));
  const buckets = new Map();
  let total = 0;
  for (let index = 0; index < pixels; index += stride) {
    const at = index * 4;
    if (data[at + 3] < 128) continue;
    const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    bucket.n += 1;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
    total += 1;
  }
  if (!total) return [];
  // Merge buckets that look alike, biggest first, so anti-aliased edges join
  // their colour instead of showing up as colours of their own.
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const clusters = [];
  for (const bucket of sorted) {
    const rgb = [bucket.r / bucket.n, bucket.g / bucket.n, bucket.b / bucket.n];
    const near = clusters.find((cluster) => distance(cluster.rgb, rgb) < 48);
    if (near) {
      const n = near.n + bucket.n;
      near.rgb = near.rgb.map((channel, index) => (channel * near.n + rgb[index] * bucket.n) / n);
      near.n = n;
    } else {
      clusters.push({ rgb, n: bucket.n });
    }
  }
  return clusters
    .sort((a, b) => b.n - a.n)
    .filter((cluster) => cluster.n / total >= 0.004)
    .slice(0, count)
    .map((cluster) => ({ hex: rgbToHex(cluster.rgb), share: Math.round((cluster.n / total) * 1000) / 1000 }));
}

// A rough perceptual distance: green counts most, blue least.
function distance(a, b) {
  const mean = (a[0] + b[0]) / 2;
  const [dr, dg, db] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  return Math.sqrt((2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db) / 3;
}

/** Lighten (on dark) or darken (on light) a colour until it reads on `background`. */
function readable(hex, background, ratio, mode) {
  let [h, s, l] = rgbToHsl(hexToRgb(hex));
  if (s >= 0.05) s = Math.max(s, 0.35);
  let out = hsl(h, s, l);
  for (let step = 0; step < 60 && contrast(out, background) < ratio; step += 1) {
    l = mode === "dark" ? l + 0.015 : l - 0.015;
    out = hsl(h, s, l);
  }
  return out;
}

/**
 * A full theme from one or two colours. `colors` are hex values in order of
 * preference (as `extractPalette` gives them, or picked by hand). `accent` and
 * `secondary` choose which of them lead; otherwise the most common colour with
 * a hue leads and the next distinct hue follows. `mode` is "dark" or "light".
 */
export function harmonize(colors = [], { mode = "dark", accent = null, secondary = null } = {}) {
  const list = colors.map((color) => (typeof color === "string" ? color : color && color.hex)).filter((hex) => hexPattern.test(hex || ""));
  const hued = list.filter((hex) => !isNeutral(hex));
  const lead = accent && hexPattern.test(accent) ? accent : hued[0] || list[0] || "#B9F21D";
  const [leadHue] = rgbToHsl(hexToRgb(lead));
  const hueGap = (hex) => {
    const gap = Math.abs(rgbToHsl(hexToRgb(hex))[0] - leadHue) % 360;
    return Math.min(gap, 360 - gap);
  };
  const follow = secondary && hexPattern.test(secondary)
    ? secondary
    : hued.find((hex) => hex.toUpperCase() !== lead.toUpperCase() && hueGap(hex) > 24) || null;
  const dark = mode !== "light";
  const tint = Math.min(0.22, Math.max(0.06, rgbToHsl(hexToRgb(lead))[1] * 0.25));
  const base = dark
    ? {
      canvas: hsl(leadHue, tint, 0.07),
      surface: hsl(leadHue, tint * 0.9, 0.1),
      surfaceRaised: hsl(leadHue, tint * 0.7, 0.16),
      line: hsl(leadHue, tint * 0.4, 0.42),
      lineStrong: hsl(leadHue, tint * 0.35, 0.8),
      text: hsl(leadHue, tint * 0.4, 0.96),
      textMuted: hsl(leadHue, tint * 0.3, 0.62),
    }
    : {
      canvas: hsl(leadHue, tint * 0.8, 0.96),
      surface: hsl(leadHue, tint * 0.5, 0.995),
      surfaceRaised: hsl(leadHue, tint * 0.6, 0.89),
      line: hsl(leadHue, tint * 0.4, 0.6),
      lineStrong: hsl(leadHue, tint * 0.45, 0.3),
      text: hsl(leadHue, tint * 0.5, 0.1),
      textMuted: hsl(leadHue, tint * 0.3, 0.4),
    };
  const main = readable(lead, base.canvas, 4.5, dark ? "dark" : "light");
  let second;
  if (follow) {
    second = readable(follow, base.canvas, 3, dark ? "dark" : "light");
  } else {
    const [h, s, l] = rgbToHsl(hexToRgb(main));
    second = readable(hsl(h, s * 0.85, dark ? l - 0.14 : l + 0.12), base.canvas, 3, dark ? "dark" : "light");
  }
  return { mode: dark ? "dark" : "light", ...base, accent: main, accentSecondary: second };
}

/**
 * Ready-made palettes. Each has a dark and a light version that keep the given
 * colours exact; only the neutrals around them are derived.
 *
 * "blue-gold": deep blue #0A327A and gold #EAB424. Dark: blue panels on a
 * darker blue background with gold as the accent. Light: the blue is the
 * accent and the gold the second accent; at 1.8:1 on the light background the
 * gold suits fills and highlights, not thin lines or small text.
 */
export const themePresets = [
  {
    id: "blue-gold",
    colors: ["#0A327A", "#EAB424"],
    dark: { mode: "dark", canvas: "#061A40", surface: "#0A327A", surfaceRaised: "#1A438C", line: "#6F84AD", lineStrong: "#C9D3E6", text: "#F5F7FB", textMuted: "#9DADCB", accent: "#EAB424", accentSecondary: "#F3D27A" },
    light: { mode: "light", canvas: "#F4F6FA", surface: "#FFFFFF", surfaceRaised: "#E2E8F2", line: "#7A88A3", lineStrong: "#33425F", text: "#0B1733", textMuted: "#56637D", accent: "#0A327A", accentSecondary: "#EAB424" },
  },
];

/** The preset a theme is exactly, as `{ preset, mode }`, or null. */
export function presetOf(theme) {
  const own = cleanTheme(theme);
  if (!own) return null;
  for (const preset of themePresets) {
    for (const mode of themeModes) {
      const version = preset[mode];
      if (themeKeys.every((key) => own[key] === version[key])) return { preset, mode };
    }
  }
  return null;
}

/** Mix two hex colours; `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a, b, amount = 0.5) {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex(x.map((channel, index) => channel + (y[index] - channel) * amount));
}

/** Whether a theme is light: its own `mode`, or a light background. */
export function isLightTheme(theme) {
  const own = cleanTheme(theme);
  if (!own) return false;
  if (own.mode) return own.mode === "light";
  return own.canvas ? luminance(own.canvas) > 0.4 : false;
}

/**
 * Colours for the page around a diagram (bars, panels, menus) from a theme,
 * so an exported page wears the diagram's palette. Keys missing from the theme
 * fall back to the main palette. Returns null without a theme.
 */
export function pageColors(theme) {
  const own = cleanTheme(theme);
  if (!own) return null;
  const light = isLightTheme(own);
  const base = light
    ? { canvas: "#F4F6FA", surface: "#FFFFFF", surfaceRaised: "#E2E8F2", line: "#7A88A3", lineStrong: "#33425F", text: "#0B1733", textMuted: "#56637D", accent: "#0A327A", accentSecondary: "#EAB424" }
    : { canvas: "#101214", surface: "#171A1C", surfaceRaised: "#252A2D", line: "#62696D", lineStrong: "#C7CCCE", text: "#F3F5F5", textMuted: "#92999D", accent: "#B9F21D", accentSecondary: "#8DBB18" };
  const c = { ...base, ...own };
  const [h, s, l] = rgbToHsl(hexToRgb(c.accent));
  return {
    scheme: light ? "light" : "dark",
    canvas: c.canvas,
    surface: c.surface,
    raised: c.surfaceRaised,
    subtle: mix(c.surfaceRaised, c.line, 0.25),
    line: c.line,
    lineStrong: c.lineStrong,
    text: c.text,
    muted: c.textMuted,
    accent: c.accent,
    accentSecondary: c.accentSecondary,
    hover: hsl(h, s, light ? l - 0.08 : l + 0.08),
    bar: `${c.canvas}EB`,
    veil: `${c.canvas}B8`,
    grid: `${c.line}17`,
    shadow: light ? "rgba(11,23,51,.14)" : "rgba(0,0,0,.45)",
  };
}
