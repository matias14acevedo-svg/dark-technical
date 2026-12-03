import { text, theme, svg } from "./components.js";
import { icon } from "./icons.js";

/**
 * Geometric N mark inside technical corner brackets.
 * Drawn as geometry so it remains portable without the display font.
 */
export function brandMark(x, y, size = 64, {
  color = theme.text,
  accent = theme.accent,
  frameColor = theme.line,
  stroke = 2.4,
  frame = true,
} = {}) {
  const scale = size / 64;
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke-linecap="square" stroke-linejoin="miter">
    ${frame ? `<path d="M10 22V10h12M42 10h12v12M54 42v12H42M22 54H10V42" stroke="${frameColor}" stroke-width="${stroke * 0.75}"/>` : ""}
    <path d="M22 44V20l20 24" stroke="${color}" stroke-width="${stroke}"/>
    <path d="M42 44V20" stroke="${accent}" stroke-width="${stroke}"/>
  </g>`;
}

export function wordmark(x, y, {
  size = 22,
  color = theme.text,
  accent = theme.accent,
  tracking = "0.18em",
  family = "var(--dt-font-display)",
} = {}) {
  return `<g>${text(x, y, "DARK", { size, fill: color, weight: 600, family, "letter-spacing": tracking })}${text(x + size * 3.15, y, "TECHNICAL", { size, fill: accent, weight: 600, family, "letter-spacing": tracking })}</g>`;
}

export function brandLockup(x, y, {
  scale = 1,
  tagline = true,
  markSize = 52,
} = {}) {
  const titleSize = 20 * scale;
  return `<g>${brandMark(x, y, markSize * scale)}${text(x + markSize * scale + 16 * scale, y + 22 * scale, "DARK", { size: titleSize, weight: 600, family: "var(--dt-font-display)", "letter-spacing": "0.18em" })}${text(x + markSize * scale + 16 * scale + titleSize * 3.15, y + 22 * scale, "TECHNICAL", { size: titleSize, weight: 600, family: "var(--dt-font-display)", "letter-spacing": "0.18em", fill: theme.accent })}${tagline ? text(x + markSize * scale + 16 * scale, y + 40 * scale, "DESIGN SYSTEM FOR TECHNICAL CLARITY", { size: 8.5 * scale, fill: theme.textMuted, family: "var(--dt-font-mono)", "letter-spacing": "0.16em" }) : ""}</g>`;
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
  title = "Dark Technical — Brand board",
  description = "Mark, wordmark, palette, typography and iconography",
  fontFace = "",
} = {}) {
  const content = `
    <rect x="0" y="0" width="${width}" height="${height}" fill="${theme.canvas}"/>
    <g opacity=".5">${Array.from({ length: 17 }, (_, index) => `<line x1="${index * 80}" y1="0" x2="${index * 80}" y2="${height}" stroke="${theme.line}" stroke-width="1" opacity=".18"/>`).join("")}${Array.from({ length: 10 }, (_, index) => `<line x1="0" y1="${index * 80}" x2="${width}" y2="${index * 80}" stroke="${theme.line}" stroke-width="1" opacity=".18"/>`).join("")}</g>
    ${cornerBrackets(40, 40, width - 80, height - 80)}
    <g transform="translate(80 96)">
      ${brandMark(0, 0, 96)}
      <text x="124" y="44" fill="${theme.text}" font-size="44" font-weight="600" font-family="var(--dt-font-display)" letter-spacing="0.14em">DARK</text>
      <text x="124" y="88" fill="${theme.accent}" font-size="44" font-weight="600" font-family="var(--dt-font-display)" letter-spacing="0.14em">TECHNICAL</text>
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
    <text x="${width - 80}" y="${height - 54}" fill="${theme.textMuted}" font-size="10" font-family="var(--dt-font-mono)" text-anchor="end">DARK TECHNICAL · V1.6.0</text>
  `;
  return svg(content, { width, height, title, description, background: "transparent", fontFace });
}
