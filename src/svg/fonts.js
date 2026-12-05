// Font catalogue for GreenSystems.
// Pure data and string helpers: no file access, so it also runs in a browser.
// `src/generator/fonts.js` turns catalogue entries into embedded @font-face rules.

/** Typographic roles and the CSS variable each one drives. */
export const fontRoles = {
  display: { variable: "--dt-font-display", fallback: '"Chakra Petch","Space Grotesk",Arial,sans-serif' },
  tech: { variable: "--dt-font-tech", fallback: '"Lazenby Computer Smooth","Chakra Petch","Space Grotesk",Arial,sans-serif' },
  sans: { variable: "--dt-font-sans", fallback: '"Space Grotesk",Inter,Arial,sans-serif' },
  body: { variable: "--dt-font-body", fallback: "Inter,Arial,sans-serif" },
  mono: { variable: "--dt-font-mono", fallback: '"IBM Plex Mono",Consolas,monospace' },
  brand: { variable: "--dt-font-brand", fallback: '"GreenSystems","Chakra Petch","Space Grotesk",Arial,sans-serif' },
  brandOutline: { variable: "--dt-font-brand-outline", fallback: '"GreenSystems Outline","GreenSystems","Chakra Petch",Arial,sans-serif' },
};

/**
 * Faces a role brings into a standalone file when the drawing uses that role's
 * variable and the document does not choose another face for it.
 */
export const roleFaces = {
  tech: "lazenby-computer-smooth",
  brand: "greensystems",
  brandOutline: "greensystems-outline",
};

/** Catalogue ids an exported drawing needs: the display face, the faces the
 * document picks, and the default face of every role its markup uses. */
export function fontsFor(markup = "", fonts = null) {
  const chosen = fonts && typeof fonts === "object" ? fonts : {};
  const ids = ["chakra-petch", ...Object.values(chosen)];
  for (const [role, id] of Object.entries(roleFaces)) {
    if (!chosen[role] && String(markup).includes(`var(${fontRoles[role].variable})`)) ids.push(id);
  }
  return [...new Set(ids)];
}

/**
 * Every typeface the system knows about.
 *
 * `bundled: true`  — the file ships in this repository under a licence that
 *                    allows redistribution.
 * `bundled: false` — a local-only face. Its file lives in `assets/fonts/local/`,
 *                    which is ignored by git, because its licence does not grant
 *                    redistribution. It is never embedded in committed assets.
 * `accents: false` — the face has no ñ, á, é, í, ó, ú, ¿ or ¡. Those characters
 *                    fall back to the next family in the stack.
 */
export const fontCatalog = [
  {
    id: "greensystems",
    family: "GreenSystems",
    label: "GreenSystems",
    role: "brand",
    weight: 400,
    author: "matias14acevedo-svg",
    license: "PolyForm-Noncommercial-1.0.0",
    bundled: true,
    accents: true,
    file: "assets/fonts/greensystems/greensystems-solid.woff2",
    format: "woff2",
    usage: "The logo's letters: wide capitals, small capitals for lowercase.",
  },
  {
    id: "greensystems-outline",
    family: "GreenSystems Outline",
    label: "GreenSystems Outline",
    role: "brandOutline",
    weight: 400,
    author: "matias14acevedo-svg",
    license: "PolyForm-Noncommercial-1.0.0",
    bundled: true,
    accents: true,
    file: "assets/fonts/greensystems/greensystems-outline.woff2",
    format: "woff2",
    usage: "Outlined cut, like GREEN in the logo. Large titles only.",
  },
  {
    id: "chakra-petch",
    family: "Chakra Petch",
    label: "Chakra Petch",
    role: "display",
    weight: 600,
    author: "Cadson Demak",
    license: "OFL-1.1",
    bundled: true,
    accents: true,
    file: "assets/fonts/chakra-petch/chakra-petch-600-latin.woff2",
    format: "woff2",
    usage: "Hero titles, posters and section numbers.",
  },
  {
    id: "lazenby-computer-smooth",
    family: "Lazenby Computer Smooth",
    label: "Lazenby Computer Smooth",
    role: "tech",
    weight: 400,
    author: "Andrew Young",
    license: "CC-BY-SA-4.0",
    bundled: true,
    accents: true,
    file: "assets/fonts/lazenby-computer/LazenbyCompSmooth.ttf",
    format: "truetype",
    usage: "Window titles, terminal banners, HUD labels and numerals.",
  },
  {
    id: "lazenby-computer-liquid",
    family: "Lazenby Computer Liquid",
    label: "Lazenby Computer Liquid",
    role: "tech",
    weight: 400,
    author: "Andrew Young",
    license: "CC-BY-SA-4.0",
    bundled: true,
    accents: true,
    file: "assets/fonts/lazenby-computer/LazenbyCompLiquid.ttf",
    format: "truetype",
    usage: "Softer alternate of the tech face for short labels.",
  },
  {
    id: "terminator-real-nfi",
    family: "Terminator Real NFI",
    label: "Terminator Real NFI",
    role: "display",
    weight: 400,
    author: "Thomas W. Otto / Norfok",
    license: "Freeware — no redistribution grant",
    bundled: false,
    accents: false,
    file: "assets/fonts/local/terminator-real-nfi.ttf",
    format: "truetype",
    usage: "Local only. Wide uppercase titles without accents.",
  },
  {
    id: "tourner",
    family: "Tourner",
    label: "Tourner",
    role: "display",
    weight: 400,
    author: "Vladimir Nikolic",
    license: "All rights reserved — preview and print embedding only",
    bundled: false,
    accents: false,
    file: "assets/fonts/local/tourner.ttf",
    format: "truetype",
    usage: "Local only. Short textured titles without accents.",
  },
  {
    id: "futuristic-armour",
    family: "Futuristic Armour",
    label: "Futuristic Armour",
    role: "display",
    weight: 400,
    author: "Chequered Ink",
    license: "All rights reserved — no licence in the file",
    bundled: false,
    accents: false,
    file: "assets/fonts/local/futuristic-armour.otf",
    format: "opentype",
    usage: "Local only. Thin uppercase titles without accents.",
  },
];

export const fontIds = fontCatalog.map((font) => font.id);

export function getFont(id) {
  return fontCatalog.find((font) => font.id === id) || null;
}

/** CSS `font-family` value that puts a catalogue face ahead of a role's stack. */
export function fontStack(id, role = null) {
  const font = getFont(id);
  const target = fontRoles[role || (font && font.role)] || fontRoles.display;
  if (!font) return target.fallback;
  const quoted = `"${font.family}"`;
  return target.fallback.startsWith(quoted) ? target.fallback : `${quoted},${target.fallback}`;
}

/** `@font-face` rule for a catalogue face. `source` is a URL or a data URI. */
export function fontFaceRule(id, source) {
  const font = getFont(id);
  if (!font || !source) return "";
  return `@font-face{font-family:"${font.family}";font-style:normal;font-weight:${font.weight};font-display:swap;src:url(${source}) format("${font.format}")}`;
}

/**
 * Custom-property overrides for `{ display: "tourner", tech: "lazenby-computer-liquid" }`.
 * Unknown roles and unknown ids are ignored, so a typo never breaks a document.
 */
export function fontVariables(fonts = null) {
  if (!fonts || typeof fonts !== "object") return "";
  return Object.entries(fonts)
    .filter(([role, id]) => fontRoles[role] && getFont(id))
    .map(([role, id]) => `${fontRoles[role].variable}:${fontStack(id, role)};`)
    .join("");
}

/** True when `text` only uses characters every catalogue face can draw. */
export function fontCovers(id, text = "") {
  const font = getFont(id);
  if (!font || font.accents) return true;
  return !/[^\x20-\x7E]/.test(String(text));
}
