// Node-side font loading: reads catalogue faces from disk and returns
// embedded @font-face rules for standalone SVG and HTML output.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fontCatalog, fontFaceRule, getFont } from "../svg/fonts.js";

const repositoryRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const mimeTypes = { woff2: "font/woff2", woff: "font/woff", truetype: "font/ttf", opentype: "font/otf" };

/** Absolute path of a catalogue face, whether or not the file is present. */
export function fontPath(id, { root = repositoryRoot } = {}) {
  const font = getFont(id);
  return font ? path.join(root, ...font.file.split("/")) : null;
}

/** True when the face's file is on disk (local-only faces are optional). */
export function fontAvailable(id, options = {}) {
  const file = fontPath(id, options);
  return Boolean(file && fs.existsSync(file));
}

/**
 * Embedded @font-face rules for the requested faces.
 * Returns `{ css, embedded, missing }` so callers can report what happened.
 */
export function embedFonts(ids = [], { root = repositoryRoot } = {}) {
  const embedded = [];
  const missing = [];
  const rules = [];
  for (const id of [...new Set(ids)]) {
    const font = getFont(id);
    if (!font) {
      missing.push(id);
      continue;
    }
    const file = fontPath(id, { root });
    if (!fs.existsSync(file)) {
      missing.push(id);
      continue;
    }
    const data = fs.readFileSync(file).toString("base64");
    rules.push(fontFaceRule(id, `data:${mimeTypes[font.format]};base64,${data}`));
    embedded.push(id);
  }
  return { css: rules.join(""), embedded, missing };
}

/** Catalogue ids whose files are present, bundled faces first. */
export function availableFonts(options = {}) {
  return fontCatalog.filter((font) => fontAvailable(font.id, options)).map((font) => font.id);
}
