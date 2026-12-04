import { text, theme, svg } from "./components.js";
import { icon } from "./icons.js";
import { logoAccent, logoGlyph, logoLight, logoSize } from "./logo.js";

const round = (value) => Number(Number(value).toFixed(4));

/**
 * The GreenSystems logo: framed outlined GREEN in the accent and a solid
 * SYSTEMS in the light text colour, `width` units wide from its top-left
 * corner. Drawn as paths, so it needs no font and follows the palette.
 */
export function brandLogo(x, y, width = 320, {
  accent = theme.accent,
  color = theme.text,
} = {}) {
  const scale = round(width / logoSize.width);
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="${logoAccent}" fill="${accent}" fill-rule="evenodd"/><path d="${logoLight}" fill="${color}" fill-rule="evenodd"/></g>`;
}

/** Height of the logo drawn `width` units wide. */
export const brandLogoHeight = (width = 320) => (width * logoSize.height) / logoSize.width;

/**
 * The square mark: the logo's outlined G inside technical corner brackets,
 * for favicons, avatars and corners. The G is drawn a little heavier so it
 * still reads at 16 px. `color` is kept for older calls and not used.
 */
export function brandMark(x, y, size = 64, {
  color = theme.text,
  accent = theme.accent,
  frameColor = theme.line,
  stroke = 2.4,
  frame = true,
} = {}) {
  const scale = size / 64;
  const glyph = 40 / logoGlyph.width;
  const top = 32 - (logoGlyph.height * glyph) / 2;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${frame ? `<path d="M10 22V10h12M42 10h12v12M54 42v12H42M22 54H10V42" fill="none" stroke="${frameColor}" stroke-width="${stroke * 0.75}" stroke-linecap="square"/>` : ""}
    <path transform="translate(12 ${round(top)}) scale(${round(glyph)})" d="${logoGlyph.d}" fill="${accent}" fill-rule="evenodd" stroke="${accent}" stroke-width="${round((stroke / 2.4) * 4.5)}" stroke-linejoin="miter"/>
  </g>`;
}

/** The logo standing in for a wordmark: `y` is the baseline of a `size` px line. */
export function wordmark(x, y, {
  size = 22,
  color = theme.text,
  accent = theme.accent,
} = {}) {
  const width = size * 11;
  return brandLogo(x, y - brandLogoHeight(width) * 0.68, width, { accent, color });
}

/** The logo with the tagline under it. `markSize` is kept for older calls. */
export function brandLockup(x, y, {
  scale = 1,
  tagline = true,
  markSize = 52,
} = {}) {
  const width = 320 * scale;
  const below = y + brandLogoHeight(width) + 18 * scale;
  return `<g>${brandLogo(x, y, width)}${tagline ? text(x + 6 * scale, below, "DESIGN SYSTEM FOR TECHNICAL CLARITY", { size: 8.5 * scale, fill: theme.textMuted, family: "var(--dt-font-mono)", "letter-spacing": "0.16em" }) : ""}</g>`;
}

/** Small decorative corner brackets used on posters and social cards. */
export function cornerBrackets(x, y, width, height, {
  color = theme.line,
  length = 16,
  stroke = 1.2,
} = {}) {
  return `<g fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="square">
    <path d="M${x} ${y + length}V${y}h${length}"/>
    <path d="M${x + width - length} ${y}h${length}v${length}"/>
    <path d="M${x + width} ${y + height - length}v${length}h-${length}"/>
    <path d="M${x + length} ${y + height}h-${length}v-${length}"/>
  </g>`;
}

export function brandBoard({
  width = 1280,
  height = 720,
  title = "GreenSystems — Brand board",
  description = "Mark, wordmark, palette, typography and iconography",
  fontFace = "",
} = {}) {
  const content = `
    <rect x="0" y="0" width="${width}" height="${height}" fill="${theme.canvas}"/>
    <g opacity=".5">${Array.from({ length: 17 }, (_, index) => `<line x1="${index * 80}" y1="0" x2="${index * 80}" y2="${height}" stroke="${theme.line}" stroke-width="1" opacity=".18"/>`).join("")}${Array.from({ length: 10 }, (_, index) => `<line x1="0" y1="${index * 80}" x2="${width}" y2="${index * 80}" stroke="${theme.line}" stroke-width="1" opacity=".18"/>`).join("")}</g>
    ${cornerBrackets(40, 40, width - 80, height - 80)}
    <g transform="translate(80 96)">
      ${brandMark(0, 0, 96)}
      ${brandLogo(124, 4, 560)}
      <text x="0" y="140" fill="${theme.textMuted}" font-size="12" font-family="var(--dt-font-mono)" letter-spacing="0.18em">DIAGRAMS · ORG CHARTS · ICONS · TECHNICAL CHARTS</text>
    </g>
    <g transform="translate(80 330)">
      <text x="0" y="0" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)" letter-spacing="0.16em">PALETTE / 65 · 20 · 8 · 7</text>
      ${[["#101214", "CARBON BLACK"], ["#171A1C", "GRAPHITE"], ["#252A2D", "DARK STEEL"], ["#62696D", "TECHNICAL GREY"], ["#C7CCCE", "SILVER"], ["#F3F5F5", "TECHNICAL WHITE"], ["#B9F21D", "ELECTRIC LIME"], ["#8DBB18", "LIME DARK"]].map(([color, label], index) => `<g transform="translate(${index * 142} 30)"><rect width="126" height="72" rx="8" fill="${color}" stroke="${theme.line}" stroke-width="1"/><text x="0" y="92" fill="${theme.textMuted}" font-size="9" font-family="var(--dt-font-mono)">${label}</text><text x="0" y="108" fill="${theme.textMuted}" font-size="9" font-family="var(--dt-font-mono)" opacity=".6">${color}</text></g>`).join("")}
    </g>
    <g transform="translate(80 500)">
      <text x="0" y="0" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)" letter-spacing="0.16em">ICONOGRAPHY / 24 PX GRID</text>
      ${["database", "cloud", "shield", "git-branch", "sparkles", "network", "chart-bar", "cpu", "workflow", "user"].map((name, index) => `<g transform="translate(${index * 72} 28)"><rect width="56" height="56" rx="10" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>${icon(name, { x: 14, y: 14, size: 28 })}</g>`).join("")}
    </g>
    <g transform="translate(80 630)">
      <text x="0" y="0" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)" letter-spacing="0.16em">TYPE / DISPLAY + BODY + MONO</text>
      <text x="0" y="38" fill="${theme.text}" font-size="24" font-weight="600" font-family="var(--dt-font-display)" letter-spacing="0.08em">CHAKRA PETCH / SPACE GROTESK</text>
      <text x="620" y="38" fill="${theme.textMuted}" font-size="13" font-family="var(--dt-font-body)">Inter for reading · IBM Plex Mono for metadata</text>
    </g>
    <text x="${width - 80}" y="${height - 54}" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)" text-anchor="end">GREENSYSTEMS · V2.0.0</text>
  `;
  return svg(content, { width, height, title, description, background: "transparent", fontFace });
}
