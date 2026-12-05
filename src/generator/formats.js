// Output formats: fixed aspect ratios for slides, posts and stories.
// A diagram of any size is scaled to fit the frame and centred on the canvas,
// so nothing is cropped and nothing is stretched.
import { toNumber } from "../svg/utils.js";

export const exportFormats = [
  { id: "1:1", width: 1080, height: 1080, label: "Square", usage: "Feed posts and thumbnails." },
  { id: "16:9", width: 1920, height: 1080, label: "Landscape", usage: "Slides, video and screens." },
  { id: "9:16", width: 1080, height: 1920, label: "Vertical", usage: "Stories, reels and phone screens." },
  { id: "3:4", width: 1080, height: 1440, label: "Portrait 3:4", usage: "Documents and tablets." },
  { id: "4:5", width: 1080, height: 1350, label: "Portrait 4:5", usage: "Portrait feed posts." },
];
export const formatIds = exportFormats.map((format) => format.id);

/**
 * Vertical video for Instagram: 9:16 at 1080 × 1920 px, 30 frames per second,
 * MP4 (H.264, with AAC sound when the sheet has sound on). `inset` keeps the
 * diagram clear of the bands where the app draws its own name bar, buttons
 * and caption over the video (output pixels; a design margin, not a rule of
 * the app). `maxSeconds` caps the length.
 */
export const socialFormats = [
  { id: "reels", label: "Instagram Reels", format: "9:16", maxSeconds: 120, inset: { top: 220, right: 140, bottom: 420, left: 60 }, usage: "Reels: clear of the caption and the button column." },
  { id: "story", label: "Instagram Story", format: "9:16", maxSeconds: 60, inset: { top: 250, right: 60, bottom: 250, left: 60 }, usage: "Stories: clear of the name bar and the reply field." },
];
export const socialFormatIds = socialFormats.map((format) => format.id);
export const getSocialFormat = (id) => socialFormats.find((format) => format.id === id) || null;

export const getFormat = (id) => exportFormats.find((format) => format.id === id) || null;

/** The `1x1`-style suffix used in file names. */
export const formatSlug = (id) => String(id).replace(":", "x");

/**
 * Placement of a `width` × `height` diagram in a format frame.
 * `padding` is in output pixels; by default 4 % of the shorter side.
 */
export function fitToFormat(width, height, id, { padding = null, inset = null } = {}) {
  const format = getFormat(id);
  if (!format) return null;
  const pad = padding === null ? Math.round(Math.min(format.width, format.height) * 0.04) : Math.max(0, toNumber(padding, 0));
  // `inset` ({ top, right, bottom, left }) replaces the even margin, for
  // frames where some edges are covered (see `socialFormats`).
  const side = (name) => (inset ? Math.max(0, toNumber(inset[name], pad)) : pad);
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map(side);
  const w = Math.max(1, toNumber(width, 1));
  const h = Math.max(1, toNumber(height, 1));
  const room = { width: Math.max(1, format.width - left - right), height: Math.max(1, format.height - top - bottom) };
  // Round the scale down so the diagram never crosses the margin, then centre with that scale.
  const scale = Math.max(0.001, Math.floor(Math.min(room.width / w, room.height / h) * 1000) / 1000);
  const round = (value) => Number(value.toFixed(3));
  return {
    width: format.width,
    height: format.height,
    scale,
    x: round(left + (room.width - w * scale) / 2),
    y: round(top + (room.height - h * scale) / 2),
  };
}
