// Rich text blocks: colour and weight per word or per sentence, and text that
// appears word by word, sentence by sentence, line by line or letter by letter.
// Colours come only from the main palette; motion is plain CSS and stops under
// `prefers-reduced-motion`.
import { palette, text as plainText, theme } from "./components.js";
import { escapeXml, toNumber } from "./utils.js";

/** Typeface roles a text block can use. */
export const textFonts = {
  display: "var(--dt-font-display)",
  sans: "var(--dt-font-sans)",
  body: "var(--dt-font-body)",
  mono: "var(--dt-font-mono)",
  tech: "var(--dt-font-tech)",
};

/**
 * A typeface the user added from a file, written as `file:Family name`. Only
 * letters, digits, spaces, dots, dashes and underscores, so the name is always
 * safe inside a font-family attribute. The text falls back to the body face
 * wherever that file is not loaded.
 */
export const fileFontPattern = /^file:([A-Za-z0-9 ._-]{1,64})$/;
export function fileFontFamily(font) {
  const match = fileFontPattern.exec(String(font ?? ""));
  return match && match[1].trim() ? match[1].trim() : null;
}

/** Palette ids usable as text colours: the eight main colours, by id. */
export const textColors = Object.fromEntries(palette.map((item) => [item.id, `var(${item.token})`]));
export const textColorIds = Object.keys(textColors);
export const textWeights = [400, 500, 600, 700];
export const textAligns = ["start", "middle", "end"];
export const textValigns = ["top", "middle", "bottom"];

/** Units a mark or an appear animation can address. */
export const textMarkUnits = ["word", "sentence"];
export const textMotionUnits = ["word", "sentence", "line", "letter"];

/** Appear effects for text. */
export const textEffects = [
  { id: "fade", label: "Fade", meaning: "Each unit fades in", usage: "Default. Calm reading pace for any text." },
  { id: "rise", label: "Rise", meaning: "Lines lift into place while their words fade in", usage: "Headlines and short statements." },
  { id: "ink", label: "Ink", meaning: "Each unit turns from grey to its colour", usage: "Highlighting a key phrase as it is read." },
  { id: "type", label: "Type", meaning: "Each unit appears at once, typewriter style", usage: "Letter by letter, for commands and quotes." },
];
export const textEffectIds = textEffects.map((effect) => effect.id);

const DEFAULT_STEP = { word: 0.12, sentence: 0.7, line: 0.4, letter: 0.035 };
const DEFAULT_DURATION = { fade: 0.5, rise: 0.6, ink: 0.8, type: 0.01 };
const SENTENCE_END = /[.!?…]["'”’»)\]]*$/;
const round = (value) => Number(toNumber(value).toFixed(2));
const seconds = (value) => `${round(value)}s`;

/**
 * Split text into words, each tagged with its paragraph and sentence.
 * A sentence ends after `.`, `!`, `?` or `…`, and at every line break.
 */
export function textWords(label) {
  const words = [];
  let sentence = 0;
  let open = false;
  String(label ?? "").split(/\r?\n/).forEach((paragraph, paragraphIndex) => {
    if (open) {
      sentence += 1;
      open = false;
    }
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      words.push({ text: word, index: words.length, paragraph: paragraphIndex, sentence });
      open = true;
      if (SENTENCE_END.test(word)) {
        sentence += 1;
        open = false;
      }
    }
  });
  // Renumber sentences so they are contiguous from 0.
  const order = new Map();
  for (const word of words) if (!order.has(word.sentence)) order.set(word.sentence, order.size);
  for (const word of words) word.sentence = order.get(word.sentence);
  return words;
}

/** The sentences of a text, as strings, in order. */
export function textSentences(label) {
  const sentences = [];
  for (const word of textWords(label)) {
    sentences[word.sentence] = sentences[word.sentence] ? `${sentences[word.sentence]} ${word.text}` : word.text;
  }
  return sentences;
}

const bare = (word) => word.toLocaleLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Indexes of the words that a `match` mark covers (a word or a phrase). */
function matchedWords(words, match) {
  const target = String(match ?? "").split(/\s+/).map(bare).filter(Boolean);
  const hits = new Set();
  if (!target.length) return hits;
  for (let start = 0; start + target.length <= words.length; start += 1) {
    if (target.every((part, offset) => bare(words[start + offset].text) === part)) {
      for (let offset = 0; offset < target.length; offset += 1) hits.add(start + offset);
    }
  }
  return hits;
}

/** Resolve marks to one `{ color, weight }` per word. Later marks win. */
export function resolveMarks(words, marks = []) {
  const styles = words.map(() => ({}));
  for (const mark of Array.isArray(marks) ? marks : []) {
    if (!mark || typeof mark !== "object") continue;
    const style = {};
    if (textColors[mark.color]) style.color = mark.color;
    if (textWeights.includes(mark.weight)) style.weight = mark.weight;
    if (!Object.keys(style).length) continue;
    let covered;
    if (mark.match !== undefined) covered = matchedWords(words, mark.match);
    else if (mark.unit === "sentence") covered = new Set(words.filter((word) => word.sentence === mark.index).map((word) => word.index));
    else covered = new Set([mark.index]);
    for (const index of covered) if (styles[index]) Object.assign(styles[index], style);
  }
  return styles;
}

/** Normalise `textMotion` (a unit name or an object) to full timing, or null. */
export function textMotionOptions(motion) {
  if (!motion) return null;
  const value = typeof motion === "string" ? { by: motion } : motion;
  if (typeof value !== "object" || !textMotionUnits.includes(value.by)) return null;
  const effect = textEffectIds.includes(value.effect) ? value.effect : value.by === "letter" ? "type" : "fade";
  return {
    by: value.by,
    effect,
    step: Math.max(0.01, toNumber(value.step, DEFAULT_STEP[value.by])),
    delay: Math.max(0, toNumber(value.delay, 0)),
    duration: Math.max(0.01, toNumber(value.duration, DEFAULT_DURATION[effect])),
  };
}

const glyphFactor = (font, uppercase) => (font === "mono" ? 0.61 : uppercase ? 0.66 : font === "display" || font === "tech" ? 0.55 : 0.53);

/** Greedy word wrap with the same width estimate the rest of the library uses. */
function wrapWords(words, maxWidth, size, { font = "body", uppercase = false, tracking = 0 } = {}) {
  const per = size * (glyphFactor(font, uppercase) + tracking);
  const width = (characters) => characters * per;
  const lines = [];
  let line = [];
  let used = 0;
  let paragraph = words.length ? words[0].paragraph : 0;
  for (const word of words) {
    const length = [...word.text].length;
    const extra = line.length ? length + 1 : length;
    if (line.length && (word.paragraph !== paragraph || width(used + extra) > maxWidth)) {
      lines.push(line);
      line = [];
      used = 0;
    }
    // Blank paragraphs keep their empty line.
    while (word.paragraph > paragraph + 1) {
      paragraph += 1;
      lines.push([]);
    }
    paragraph = word.paragraph;
    line.push(word);
    used += line.length > 1 ? length + 1 : length;
  }
  if (line.length) lines.push(line);
  return lines;
}

/**
 * A wrapped text block inside a box. Options:
 * `size`, `weight`, `font` (display, sans, body, mono, tech), `color` (palette id),
 * `align` (start, middle, end), `valign` (top, middle, bottom), `lineHeight`
 * (multiple of the size), `tracking` (em), `uppercase`, `marks` and `motion`.
 *
 * Marks are `{ unit: "word" | "sentence", index, color, weight }` or
 * `{ match: "phrase", color, weight }`. Motion is `textMotion` (see
 * `textMotionOptions`); `baseDelay` shifts it, for build sequences.
 */
export function richText(x, y, width, height, label, {
  size = 18,
  weight = 500,
  font = "body",
  color = "text",
  align = "start",
  valign = "top",
  lineHeight = 1.3,
  tracking = 0,
  uppercase = false,
  marks = [],
  motion = null,
  baseDelay = 0,
} = {}) {
  const fontSize = Math.max(6, toNumber(size, 18));
  const fileFamily = fileFontFamily(font);
  const family = fileFamily ? `'${fileFamily}',${textFonts.body}` : textFonts[font] || textFonts.body;
  const words = textWords(uppercase ? String(label ?? "").toLocaleUpperCase() : label);
  if (!words.length) return "";
  const styles = resolveMarks(words, marks);
  const lines = wrapWords(words, Math.max(fontSize, toNumber(width, 200)), fontSize, { font, uppercase, tracking: toNumber(tracking, 0) });
  const leading = fontSize * Math.max(0.8, toNumber(lineHeight, 1.3));
  const blockHeight = fontSize + leading * (lines.length - 1);
  const free = toNumber(height, blockHeight) - blockHeight;
  const top = y + (valign === "middle" ? free / 2 : valign === "bottom" ? free : 0);
  const anchor = textAligns.includes(align) ? align : "start";
  const ax = anchor === "middle" ? x + width / 2 : anchor === "end" ? x + width : x;
  const timing = textMotionOptions(motion);
  const base = toNumber(baseDelay, 0) + (timing ? timing.delay : 0);
  const fill = textColors[color] || theme.text;

  // Order of appearance: unit index per word (or per letter, below).
  let letters = 0;
  const unitOf = (word, lineIndex) => (timing.by === "word" ? word.index : timing.by === "sentence" ? word.sentence : lineIndex);
  const delayOf = (order) => round(base + order * timing.step);
  const animate = (order) => `class="dt-anim-text dt-anim-text-${timing.effect === "rise" ? "fade" : timing.effect}" style="animation-duration:${seconds(timing.duration)};animation-delay:${seconds(delayOf(order))}"`;

  const out = lines.map((line, lineIndex) => {
    if (!line.length) return "";
    const baseline = round(top + fontSize * 0.86 + lineIndex * leading);
    const spans = line.map((word, position) => {
      const style = styles[word.index];
      const paint = [];
      if (style.color) paint.push(`fill="${textColors[style.color]}"`);
      if (style.weight) paint.push(`font-weight="${style.weight}"`);
      const gap = position ? " " : "";
      if (!timing) {
        return paint.length ? `${gap}<tspan ${paint.join(" ")}>${escapeXml(word.text)}</tspan>` : `${gap}${escapeXml(word.text)}`;
      }
      if (timing.by === "letter") {
        const glyphs = [...word.text].map((glyph) => `<tspan ${animate(letters++)}>${escapeXml(glyph)}</tspan>`).join("");
        letters += 1; // the space counts as a beat
        return `${gap}<tspan${paint.length ? ` ${paint.join(" ")}` : ""}>${glyphs}</tspan>`;
      }
      return `${gap}<tspan ${[...paint, animate(unitOf(word, lineIndex))].join(" ")}>${escapeXml(word.text)}</tspan>`;
    }).join("");
    let lift = "";
    if (timing && timing.effect === "rise") {
      const first = timing.by === "letter" ? letters - [...line.map((word) => word.text).join(" ")].length - 1 : unitOf(line[0], lineIndex);
      lift = ` class="dt-anim-text-rise" style="animation-duration:${seconds(Math.max(0.3, timing.duration))};animation-delay:${seconds(delayOf(Math.max(0, first)))}"`;
    }
    return `<text x="${round(ax)}" y="${baseline}" fill="${fill}" font-size="${fontSize}" font-weight="${toNumber(weight, 500)}" font-family="${family}" text-anchor="${anchor}"${tracking ? ` letter-spacing="${round(tracking)}em"` : ""}${lift}>${spans}</text>`;
  }).join("");
  return `<g class="dt-rich-text">${out}</g>`;
}

/** Seconds until the last unit of a text block has appeared, or 0 without motion. */
export function textMotionDuration(label, motion) {
  const timing = textMotionOptions(motion);
  if (!timing) return 0;
  const words = textWords(label);
  if (!words.length) return 0;
  const units = timing.by === "word" ? words.length
    : timing.by === "sentence" ? words[words.length - 1].sentence + 1
      : timing.by === "letter" ? words.reduce((sum, word) => sum + [...word.text].length + 1, 0)
        : Math.max(1, words[words.length - 1].paragraph + 1);
  return round(timing.delay + (units - 1) * timing.step + timing.duration);
}

/** A single caption line, for icon and chart nodes. */
export const caption = (x, y, label, options = {}) => plainText(x, y, label, {
  size: 10,
  fill: theme.lineStrong,
  family: "var(--dt-font-mono)",
  anchor: "middle",
  "letter-spacing": "0.06em",
  ...options,
});
