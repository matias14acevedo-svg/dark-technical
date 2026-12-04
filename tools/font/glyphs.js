// GreenSystems typeface: the letters of the logo, measured and redrawn on a
// grid, and the rest of the alphabet drawn with the same rules.
//
// Measured on the traced logo (SYSTEMS, cap height 89): horizontal bars 20-21,
// stems 22, outer corner chamfers 16-18, free bar ends cut on a "/" slant
// (T, the middle arm of E, the bar of G), wide letters (E 106, M 112, S 125).
// GREEN is the same drawing, heavier, hollowed out with a line of about 6.
//
// Every glyph is a list of convex polygons in a design grid where capitals are
// 90 high, y up, baseline at 0. The solid style fills their union; the outline
// style keeps only a band of `line` inside it (see tools/font/outline.js).
// Pieces that join must overlap, never only touch, so the hollow runs through.
//
// Rules: a corner where two strokes meet is chamfered; a stroke end is square
// or cut on the slant. Letters built on a bowl (B, D, P, R) keep the square
// left corners of the logo's R.

export const styles = {
  solid: {
    caps: { H: 90, b: 20, v: 22, c: 16, s: 12, d: 30, ws: 1 },
    small: { H: 72, b: 17, v: 19, c: 13, s: 10, d: 26, ws: 0.88 },
  },
  outline: {
    line: 5.5,
    caps: { H: 90, b: 23, v: 25, c: 16, s: 12, d: 33, ws: 1.02 },
    small: { H: 72, b: 19, v: 21, c: 13, s: 10, d: 28, ws: 0.9 },
  },
};

// Keep the part of a convex polygon where a*x + b*y <= c.
function clip(points, a, b, c) {
  const out = [];
  points.forEach((p, index) => {
    const q = points[(index + 1) % points.length];
    const sp = c - (a * p[0] + b * p[1]);
    const sq = c - (a * q[0] + b * q[1]);
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) {
      const u = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
    }
  });
  return out;
}

// Rectangle with its corners cut at 45 degrees, counter-clockwise. A chamfer
// is measured from the corner of this rectangle along both sides, so pieces
// that share a corner share the same diagonal even when the chamfer is wider
// than one of them.
export function R(x0, y0, x1, y1, ch = {}) {
  const { tl = 0, tr = 0, br = 0, bl = 0 } = ch;
  let points = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (bl) points = clip(points, -1, -1, -(x0 + y0 + bl));
  if (br) points = clip(points, 1, -1, x1 - y0 - br);
  if (tr) points = clip(points, 1, 1, x1 + y1 - tr);
  if (tl) points = clip(points, -1, 1, -x0 + y1 - tl);
  return points;
}
// A stroke between two horizontal ends: x0..x0+w at y0 and x1..x1+w at y1.
export const diag = (x0, y0, x1, y1, w) => [[x0, y0], [x0 + w, y0], [x1 + w, y1], [x1, y1]];
// Bars whose free end is cut on the "/" slant: the upper edge reaches further.
const cutRight = (x0, y0, x1, y1, s) => [[x0, y0], [x1 - s, y0], [x1, y1], [x0, y1]];
const cutLeft = (x0, y0, x1, y1, s) => [[x0, y0], [x1, y0], [x1, y1], [x0 + s, y1]];
const ring = (x0, y0, x1, y1, t) => [R(x0, y0, x0 + t, y1), R(x1 - t, y0, x1, y1), R(x0, y1 - t, x1, y1), R(x0, y0, x1, y0 + t)];
const mirrorX = (parts, W) => parts.map((part) => part.map(([x, y]) => [W - x, y]));
const turn = (parts, W, H) => parts.map((part) => part.map(([x, y]) => [W - x, H - y]));
const move = (parts, dx, dy = 0) => parts.map((part) => part.map(([x, y]) => [x + dx, y + dy]));
// The V of M (or, upside down, of W): two arms from the stems to the middle,
// and, where they meet, the triangle under the notch, so that the outline
// style runs through the joint.
function vee(x, half, H, dip, tv) {
  const e = (tv * (half - x)) / dip;
  const arm = [[x, H - tv], [half, H - dip - tv], [half, H - dip], [x, H]];
  const joint = [[half, H - dip - tv], [half + e, H - dip], [half - e, H - dip]];
  return [arm, joint, ...mirrorX([arm], 2 * half)];
}
const flipY = (parts, H) => parts.map((part) => part.map(([x, y]) => [x, H - y]));
const chevron = (x, W, yc, spread, t) => [
  [[x, yc - t / 2], [x + W, yc - t / 2 + spread], [x + W, yc + t / 2 + spread], [x, yc + t / 2]],
  [[x, yc - t / 2], [x + W, yc - t / 2 - spread], [x + W, yc + t / 2 - spread], [x, yc + t / 2]],
];
const zigzag = (x, y, W, h, t) => {
  const step = (W - t) / 3;
  return [diag(x, y, x + step, y + h, t), diag(x + 2 * step, y, x + step, y + h, t), diag(x + 2 * step, y, x + 3 * step, y + h, t)];
};

// Letters, as functions of the metrics: { W, parts }.
const letters = {
  A(m) {
    const { H, b, v, c } = m; const W = m.w(108); const C = c * 1.5;
    return { W, parts: [R(0, 0, v, H, { tl: C }), R(W - v, 0, W, H, { tr: C }), R(0, H - b, W, H, { tl: C, tr: C }), R(0, m.m0, W, m.m1)] };
  },
  B(m) {
    const { H, b, v, c } = m; const W = m.w(108); const U = W - m.w(6);
    return { W, parts: [R(0, 0, v, H), R(0, H - b, U, H, { tr: c }), R(U - v, m.m0, U, H, { tr: c }), R(0, m.m0, W, m.m1, { tr: c }), R(W - v, 0, W, m.m1, { tr: c, br: c }), R(0, 0, W, b, { br: c })] };
  },
  C(m) {
    const { H, b, v, c } = m; const W = m.w(106);
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(0, H - b, W, H, { tl: c }), R(0, 0, W, b, { bl: c })] };
  },
  D(m) {
    const { H, b, v, c } = m; const W = m.w(110); const C = c * 1.5;
    return { W, parts: [R(0, 0, v, H), R(0, H - b, W, H, { tr: C }), R(W - v, 0, W, H, { tr: C, br: C }), R(0, 0, W, b, { br: C })] };
  },
  E(m) {
    const { H, b, v, c, s } = m; const W = m.w(104);
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(0, H - b, W, H, { tl: c }), cutRight(0, m.m0, W - m.w(6), m.m1, s), R(0, 0, W, b, { bl: c })] };
  },
  F(m) {
    const { H, b, v, c, s } = m; const W = m.w(100);
    return { W, parts: [R(0, 0, v, H, { tl: c }), R(0, H - b, W, H, { tl: c }), cutRight(0, m.m0, W - m.w(8), m.m1, s)] };
  },
  G(m) {
    const { H, b, v, c, s } = m; const W = m.w(114); const C = c * 1.5;
    return { W, parts: [R(0, 0, v, H, { tl: C, bl: c }), R(0, H - b, W, H, { tl: C }), R(0, 0, W, b, { bl: c, br: c }), R(W - v, 0, W, m.m1, { br: c }), cutLeft(W * 0.48, m.m0, W, m.m1, s)] };
  },
  H(m) {
    const { H, v } = m; const W = m.w(108);
    return { W, parts: [R(0, 0, v, H), R(W - v, 0, W, H), R(0, m.m0, W, m.m1)] };
  },
  I(m) {
    return { W: m.v, parts: [R(0, 0, m.v, m.H)] };
  },
  J(m) {
    const { H, b, v, c } = m; const W = m.w(98);
    return { W, parts: [R(W - v, 0, W, H, { br: c }), R(0, 0, W, b, { bl: c, br: c }), R(0, 0, v, H * 0.45, { bl: c })] };
  },
  K(m) {
    const { H, v, d } = m; const W = m.w(106); const x = v * 0.3;
    return { W, parts: [R(0, 0, v, H), R(0, m.m0, x + d, m.m1), diag(x, m.m0, W - d, H, d), diag(W - d, 0, x, m.m1, d)] };
  },
  L(m) {
    const { H, b, v, c } = m; const W = m.w(96);
    return { W, parts: [R(0, 0, v, H, { bl: c }), R(0, 0, W, b, { bl: c })] };
  },
  M(m) {
    const { H, b, v, c } = m; const W = m.w(118); const half = W / 2;
    const dip = (half - v) * 0.95; const tv = b * 1.5;
    return { W, parts: [R(0, 0, v, H, { tl: c }), R(W - v, 0, W, H, { tr: c }), ...vee(v - 4, half, H, dip, tv)] };
  },
  N(m) {
    const { H, v, c, d } = m; const W = m.w(110); const n = d + 2;
    return { W, parts: [R(0, 0, v, H, { tl: c }), R(W - v, 0, W, H, { br: c }), diag(W - c - n, 0, c, H, n)] };
  },
  O(m) {
    const { H, b, v, c } = m; const W = m.w(112);
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(W - v, 0, W, H, { tr: c, br: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(0, 0, W, b, { bl: c, br: c })] };
  },
  P(m) {
    const { H, b, v, c } = m; const W = m.w(106);
    return { W, parts: [R(0, 0, v, H), R(0, H - b, W, H, { tr: c }), R(W - v, m.m0, W, H, { tr: c, br: c }), R(0, m.m0, W, m.m1, { br: c })] };
  },
  Q(m) {
    const { H, b, v, c } = m; const W = m.w(112); const tail = m.w(14);
    return { W: W + tail, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(W - v, 0, W, H, { tr: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(0, 0, W + tail, b, { bl: c })] };
  },
  R(m) {
    const { H, b, v, c, d } = m; const W = m.w(110); const U = W - m.w(4); const n = d + 2;
    return { W, parts: [R(0, 0, v, H), R(0, H - b, U, H, { tr: c }), R(U - v, m.m0, U, H, { tr: c, br: c }), R(0, m.m0, U, m.m1, { br: c }), diag(W - n, 0, U * 0.4, m.m1, n)] };
  },
  S(m) {
    const { H, b, v, c } = m; const W = m.w(112); const k = c * 0.875;
    return { W, parts: [R(0, H - b, W - m.w(6), H, { tl: c }), R(0, m.m0 + k, v, H, { tl: c }), R(0, m.m0, W, m.m1, { bl: k, tr: c }), R(W - v, 0, W, m.m1, { tr: c, br: c }), R(0, 0, W, b, { br: c })] };
  },
  T(m) {
    const { H, b, v, s } = m; const W = m.w(106); const x = (W - s - v) / 2;
    return { W, parts: [cutRight(0, H - b, W, H, s), R(x, 0, x + v, H)] };
  },
  U(m) {
    const { H, b, v, c } = m; const W = m.w(108);
    return { W, parts: [R(0, 0, v, H, { bl: c }), R(W - v, 0, W, H, { br: c }), R(0, 0, W, b, { bl: c, br: c })] };
  },
  V(m) {
    const { H, d } = m; const W = m.w(112); const n = d + 4;
    return { W, parts: [diag(W / 2 - n / 2, 0, 0, H, n), diag(W / 2 - n / 2, 0, W - n, H, n)] };
  },
  W(m) {
    const { H, b, v, c } = m; const W = m.w(140); const half = W / 2;
    const dip = (half - v) * 0.95; const tv = b * 1.5;
    return { W, parts: [R(0, 0, v, H, { bl: c }), R(W - v, 0, W, H, { br: c }), ...flipY(vee(v - 4, half, H, dip, tv), H)] };
  },
  X(m) {
    const { H, d } = m; const W = m.w(112); const n = d + 4;
    return { W, parts: [diag(W - n, 0, 0, H, n), diag(0, 0, W - n, H, n)] };
  },
  Y(m) {
    const { H, d } = m; const W = m.w(116); const n = d + 2; const a = d - 2;
    const x0 = W * 0.17; const yb = H * 0.4;
    const centre = x0 + n / 2 + (W - n - x0) * (yb / H);
    return { W, parts: [diag(x0, 0, W - n, H, n), diag(centre - a / 2, yb, 0, H, a)] };
  },
  Z(m) {
    const { H, b, d } = m; const W = m.w(106); const n = d + 6;
    return { W, parts: [R(0, H - b, W, H), R(0, 0, W, b), diag(0, 0, W - n, H, n)] };
  },
};

const digits = {
  0(m) {
    const { H, b, v, c } = m; const W = m.w(100); const t = v * 0.62;
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(W - v, 0, W, H, { tr: c, br: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(0, 0, W, b, { bl: c, br: c }), diag(W / 2 - t, b + 10, W / 2, H - b - 10, t)] };
  },
  1(m) {
    const { H, b, v, s } = m; const W = m.w(56);
    return { W, parts: [R(W - v, 0, W, H), cutLeft(0, H - b, W, H, s)] };
  },
  2(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, H - b, W, H, { tr: c }), R(W - v, m.m0, W, H, { tr: c, br: c }), R(0, m.m0, W, m.m1, { tl: c, br: c }), R(0, 0, v, m.m1, { tl: c, bl: c }), R(0, 0, W, b, { bl: c })] };
  },
  3(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, H - b, W, H, { tr: c }), R(W - v, 0, W, H, { tr: c, br: c }), R(W * 0.3, m.m0, W, m.m1), R(0, 0, W, b, { br: c })] };
  },
  4(m) {
    const { H, v, c } = m; const W = m.w(104); const x = W - v - m.w(10);
    return { W, parts: [R(0, m.m0 + c, v, H), R(0, m.m0, W, m.m1, { bl: c }), R(x, 0, x + v, H)] };
  },
  5(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, H - b, W, H, { tl: c }), R(0, m.m0, v, H, { tl: c }), R(0, m.m0, W, m.m1, { tr: c }), R(W - v, 0, W, m.m1, { tr: c, br: c }), R(0, 0, W, b, { br: c })] };
  },
  6(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(0, H - b, W, H, { tl: c }), R(0, m.m0, W, m.m1, { tr: c }), R(W - v, 0, W, m.m1, { tr: c, br: c }), R(0, 0, W, b, { bl: c, br: c })] };
  },
  7(m) {
    const { H, b, v, c } = m; const W = m.w(96);
    return { W, parts: [R(0, H - b, W, H, { tr: c }), R(W - v, 0, W, H, { tr: c })] };
  },
  8(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(W - v, 0, W, H, { tr: c, br: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(0, m.m0, W, m.m1), R(0, 0, W, b, { bl: c, br: c })] };
  },
  9(m) {
    const { H, b, v, c } = m; const W = m.w(100);
    return { W, parts: [R(0, m.m0, v, H, { tl: c, bl: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(W - v, 0, W, H, { tr: c, br: c }), R(0, m.m0, W, m.m1, { bl: c }), R(0, 0, W, b, { br: c })] };
  },
};

// Signs, drawn once on the capital metrics.
const signs = {
  " ": () => ({ W: 34, parts: [] }),
  ".": (m) => ({ W: m.v, parts: [R(0, 0, m.v, m.b)] }),
  ",": (m) => ({ W: m.v, parts: [comma(m)] }),
  ":": (m) => ({ W: m.v, parts: [R(0, 0, m.v, m.b), R(0, 46, m.v, 46 + m.b)] }),
  ";": (m) => ({ W: m.v, parts: [comma(m), R(0, 46, m.v, 46 + m.b)] }),
  "!": (m) => ({ W: m.v, parts: [R(0, m.b + 10, m.v, m.H), R(0, 0, m.v, m.b)] }),
  "¡": (m) => ({ W: m.v, parts: turn([R(0, m.b + 10, m.v, m.H), R(0, 0, m.v, m.b)], m.v, m.H) }),
  "?": (m) => question(m),
  "¿": (m) => { const q = question(m); return { W: q.W, parts: turn(q.parts, q.W, m.H) }; },
  "-": (m) => ({ W: 46, parts: [R(0, m.m0, 46, m.m1)] }),
  "–": (m) => ({ W: 72, parts: [R(0, m.m0, 72, m.m1)] }),
  "—": (m) => ({ W: 124, parts: [R(0, m.m0, 124, m.m1)] }),
  _: (m) => ({ W: 90, parts: [R(0, -24, 90, -24 + m.b * 0.75)] }),
  "'": (m) => ({ W: 16, parts: [R(0, m.H - 30, 16, m.H)] }),
  '"': (m) => ({ W: 42, parts: [R(0, m.H - 30, 16, m.H), R(26, m.H - 30, 42, m.H)] }),
  "’": (m) => ({ W: 26, parts: [diag(0, m.H - 32, 10, m.H, 16)] }),
  "‘": (m) => ({ W: 26, parts: [diag(10, m.H - 32, 0, m.H, 16)] }),
  "”": (m) => ({ W: 60, parts: [diag(0, m.H - 32, 10, m.H, 16), diag(34, m.H - 32, 44, m.H, 16)] }),
  "“": (m) => ({ W: 60, parts: [diag(10, m.H - 32, 0, m.H, 16), diag(44, m.H - 32, 34, m.H, 16)] }),
  "(": (m) => ({ W: 30, parts: paren(m) }),
  ")": (m) => ({ W: 30, parts: mirrorX(paren(m), 30) }),
  "[": (m) => ({ W: 28, parts: bracket(m) }),
  "]": (m) => ({ W: 28, parts: mirrorX(bracket(m), 28) }),
  "{": (m) => ({ W: 34, parts: brace(m) }),
  "}": (m) => ({ W: 34, parts: mirrorX(brace(m), 34) }),
  "/": (m) => ({ W: 52, parts: [diag(0, -10, 34, m.H + 10, 18)] }),
  "\\": (m) => ({ W: 52, parts: [diag(34, -10, 0, m.H + 10, 18)] }),
  "|": (m) => ({ W: 14, parts: [R(0, -20, 14, m.H + 20)] }),
  "+": (m) => ({ W: 64, parts: [R(0, m.m0 + 1, 64, m.m1 - 1), R(23, m.m0 - 22, 41, m.m1 + 22)] }),
  "=": () => ({ W: 64, parts: [R(0, 24, 64, 40), R(0, 50, 64, 66)] }),
  "<": () => ({ W: 56, parts: chevron(0, 56, 45, 28, 18) }),
  ">": () => ({ W: 56, parts: mirrorX(chevron(0, 56, 45, 28, 18), 56) }),
  "«": () => ({ W: 70, parts: [...chevron(0, 32, 45, 20, 18), ...chevron(38, 32, 45, 20, 18)] }),
  "»": () => ({ W: 70, parts: mirrorX([...chevron(0, 32, 45, 20, 18), ...chevron(38, 32, 45, 20, 18)], 70) }),
  "*": (m) => ({ W: 52, parts: [R(19, m.H - 42, 33, m.H), diag(0, m.H - 38, 38, m.H - 6, 14), diag(38, m.H - 38, 0, m.H - 6, 14)] }),
  "#": (m) => ({ W: 96, parts: [R(24, 0, 40, m.H), R(56, 0, 72, m.H), R(0, 24, 96, 40), R(0, 50, 96, 66)] }),
  $: (m) => { const s = letters.S(m); return { W: s.W, parts: [...s.parts, R(s.W / 2 - 7, -12, s.W / 2 + 7, m.H + 12)] }; },
  "%": (m) => ({ W: 100, parts: [...ring(0, 50, 36, m.H, 10), ...ring(64, 0, 100, 40, 10), diag(12, 0, 70, m.H, 18)] }),
  "&": (m) => {
    const { H, b, v, c } = m; const W = 112; const u = W - 34;
    return { W, parts: [R(0, 0, v, m.m1, { bl: c }), R(0, 0, W - 16, b, { bl: c, br: c }), R(W - 16 - v, 0, W - 16, m.m1, { br: c }), R(0, m.m0, W, m.m1), R(10, m.m0, 10 + v, H, { tl: c }), R(10, H - b, u, H, { tl: c, tr: c }), R(u - v, m.m0, u, H, { tr: c })] };
  },
  "@": (m) => {
    const { H, b, v, c } = m; const W = 120; const t = 12;
    return { W, parts: [R(0, 0, v, H, { tl: c, bl: c }), R(0, H - b, W, H, { tl: c, tr: c }), R(W - v, 22, W, H, { tr: c }), R(0, 0, W - 22, b, { bl: c }), R(42, 22, 42 + t, 66), R(42, 66 - t, W - v + 2, 66), R(42, 22, W, 22 + t)] };
  },
  "^": (m) => ({ W: 56, parts: [diag(0, m.H - 40, 19, m.H, 18), diag(38, m.H - 40, 19, m.H, 18)] }),
  "`": (m) => ({ W: 30, parts: [diag(14, m.H - 24, 0, m.H, 16)] }),
  "~": (m) => ({ W: 64, parts: zigzag(0, m.m0 - 2, 64, 24, 14) }),
  "·": (m) => ({ W: m.v, parts: [R(0, m.m0, m.v, m.m1)] }),
  "°": (m) => ({ W: 36, parts: ring(0, m.H - 36, 36, m.H, 10) }),
  "€": (m) => { const C = letters.C(m); return { W: C.W + 8, parts: [...move(C.parts, 8), R(0, 50, 72, 61), R(0, 29, 72, 40)] }; },
};

function comma(m) {
  return [[2, -18], [12, -18], [m.v, 6], [m.v, m.b], [0, m.b]];
}
function question(m) {
  const { H, b, v, c } = m; const W = 88; const x = W / 2 - v / 2 - 6;
  return { W, parts: [R(0, H - b, W, H, { tr: c }), R(W - v, m.m0, W, H, { tr: c, br: c }), R(x, m.m0, W, m.m1, { br: c }), R(x, b + 10, x + v, m.m1), R(x, 0, x + v, b)] };
}
function paren(m) {
  return [R(0, 0, 16, m.H), diag(0, m.H - 8, 14, m.H + 12, 16), diag(14, -12, 0, 8, 16)];
}
function bracket(m) {
  return [R(0, -12, 15, m.H + 12), R(0, m.H - 3, 28, m.H + 12), R(0, -12, 28, 3)];
}
function brace(m) {
  return [R(8, -12, 23, m.H + 12, { tl: 8, bl: 8 }), R(8, m.H - 3, 34, m.H + 12, { tl: 8 }), R(8, -12, 34, 3, { bl: 8 }), R(0, m.m0 + 3, 23, m.m1 - 3)];
}

// Marks, centred on cx, sitting `gap` above the letter.
const marks = {
  acute: (cx, y) => [diag(cx - 15, y, cx - 1, y + 14, 16)],
  grave: (cx, y) => [diag(cx - 1, y, cx - 15, y + 14, 16)],
  dieresis: (cx, y) => [R(cx - 24, y, cx - 8, y + 14), R(cx + 8, y, cx + 24, y + 14)],
  tilde: (cx, y) => zigzag(cx - 30, y, 60, 14, 14),
};
const accented = {
  "Á": ["A", "acute"], "É": ["E", "acute"], "Í": ["I", "acute"], "Ó": ["O", "acute"], "Ú": ["U", "acute"],
  "Ü": ["U", "dieresis"], "Ñ": ["N", "tilde"],
};

function metrics(base) {
  const { H, b, ws } = base;
  return { ...base, m0: (H - b) / 2, m1: (H + b) / 2, w: (n) => n * ws };
}

// Every glyph of a style: [{ char, W, parts }], design units.
export function designGlyphs(styleName) {
  const style = styles[styleName];
  const caps = metrics(style.caps);
  const small = metrics(style.small);
  const out = [];
  const add = (char, glyph) => out.push({ char, W: glyph.W, parts: glyph.parts });
  for (const [char, draw] of Object.entries(signs)) add(char, draw(caps));
  for (const [char, draw] of Object.entries(digits)) add(char, draw(caps));
  for (const [char, draw] of Object.entries(letters)) {
    add(char, draw(caps));
    add(char.toLowerCase(), draw(small));
  }
  for (const [char, [base, mark]] of Object.entries(accented)) {
    for (const [target, m] of [[char, caps], [char.toLowerCase(), small]]) {
      const glyph = letters[base](m);
      // A narrow letter (I) widens to carry its mark without touching the next.
      const W = Math.max(glyph.W, 34);
      const parts = move(glyph.parts, (W - glyph.W) / 2);
      add(target, { W, parts: [...parts, ...marks[mark](W / 2, m.H + 8)] });
    }
  }
  return out;
}
