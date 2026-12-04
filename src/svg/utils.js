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

/**
 * Draws every text in `markup` `scale` times its size, keeping its anchor and
 * the middle of its line where they were: tables, charts and windows lay out
 * their text for one size, and this lets a node ask for larger or smaller
 * letters without changing its layout. Line steps (tspan dy) follow the scale.
 */
export function scaleText(markup, scale) {
  const k = Number(scale);
  if (!Number.isFinite(k) || k <= 0 || Math.abs(k - 1) < 0.001) return markup;
  const fixed = (value) => Number(value.toFixed(2));
  return String(markup).replace(/<(text|tspan)\b([^>]*)>/g, (tag, name, attrs) => {
    const size = Number((attrs.match(/\sfont-size="(-?[\d.]+)"/) || [])[1]);
    let next = attrs;
    if (size > 0) {
      next = next.replace(/\sfont-size="(-?[\d.]+)"/, ` font-size="${fixed(size * k)}"`);
      if (name === "text") next = next.replace(/\sy="(-?[\d.]+)"/, (_, y) => ` y="${fixed(Number(y) + size * 0.35 * (k - 1))}"`);
    }
    next = next.replace(/\sdy="(-?[\d.]+)"/, (_, dy) => ` dy="${fixed(Number(dy) * k)}"`);
    return `<${name}${next}>`;
  });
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
