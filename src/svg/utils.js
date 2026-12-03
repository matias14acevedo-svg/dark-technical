// Shared, dependency-free helpers for SVG generation.

export const escapeXml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[character]));

export const esc = escapeXml;

export function attrs(values = {}) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== null && value !== false)
    .map(([key, value]) => `${key}="${escapeXml(value)}"`)
    .join(" ");
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function compact(markup = "") {
  return String(markup).replace(/\s+/g, " ").replace(/>\s+</g, "><").trim();
}

/**
 * Wrap a label on word boundaries using an approximate character budget.
 * SVG has no layout engine, so `maxChars` should be tuned to the node width.
 */
export function wrapText(label, { maxChars = 24, maxLines = 3, ellipsis = "…" } = {}) {
  const text = String(label ?? "").trim();
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if ([...candidate].length <= maxChars) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);

  if (lines.length === maxLines) {
    const consumed = lines.join(" ").split(/\s+/).length;
    const remaining = words.slice(consumed).join(" ");
    if (remaining) {
      let last = lines[maxLines - 1];
      while ([...`${last} ${ellipsis}`].length > maxChars && last.length) {
        last = last.replace(/\s*\S+$/, "");
      }
      lines[maxLines - 1] = `${last}${last.endsWith(ellipsis) ? "" : ellipsis}`;
    }
  }

  return lines.length ? lines : [text];
}

export function estimateTextWidth(label, fontSize = 14) {
  return [...String(label)].length * fontSize * 0.56;
}

let documentSequence = 0;

export function uniquePrefix(seed = "dt") {
  documentSequence += 1;
  const safeSeed = String(seed || "dt").toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  return `${safeSeed}-${documentSequence.toString(36)}`;
}

/**
 * Image sources a diagram may embed: a base64 data URI of a PNG, JPEG, GIF,
 * WebP or SVG image, or an https link.
 */
export const imageSourcePattern = /^(?:data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+)$/;
