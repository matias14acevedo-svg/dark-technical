// Turn a glyph drawn as overlapping convex pieces into clean contours.
//
// The pieces are filled on a grid of one font unit per pixel, with exact
// horizontal coverage and four samples per pixel row; the union is traced with
// marching squares at half coverage, simplified, and its corners sharpened
// again. The outline style removes, from that union, the union of every piece
// moved inwards by the line width: where pieces overlap the hollows join, and
// inner corners stay sharp, as in the GREEN half of the logo.

const SAMPLES = 4;

const area = (points) => points.reduce((sum, [x, y], index) => {
  const [nx, ny] = points[(index + 1) % points.length];
  return sum + x * ny - nx * y;
}, 0) / 2;

export const counterClockwise = (points) => (area(points) < 0 ? [...points].reverse() : points);

// Move every edge of a convex polygon inwards by t: the intersection of the
// half-planes behind each moved edge, so short edges (a chamfer that takes
// almost the whole stroke) simply disappear. Returns null when the piece is
// too thin to keep a hollow; it then stays solid in the outline style.
export function inset(points, t, minimum = 24) {
  const poly = counterClockwise(points);
  let result = poly;
  for (let index = 0; index < poly.length && result.length; index += 1) {
    const [ax, ay] = poly[index];
    const [bx, by] = poly[(index + 1) % poly.length];
    const length = Math.hypot(bx - ax, by - ay);
    if (length < 1e-9) continue;
    const nx = -(by - ay) / length;
    const ny = (bx - ax) / length;
    // Signed distance in front of the moved edge; keep the side >= 0.
    const side = ([x, y]) => (x - ax) * nx + (y - ay) * ny - t;
    const next = [];
    for (let i = 0; i < result.length; i += 1) {
      const p = result[i];
      const q = result[(i + 1) % result.length];
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) next.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const u = sp / (sp - sq);
        next.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
      }
    }
    result = next;
  }
  if (result.length < 3) return null;
  const size = area(result);
  const perimeter = result.reduce((sum, [x, y], index) => {
    const [nx, ny] = result[(index + 1) % result.length];
    return sum + Math.hypot(nx - x, ny - y);
  }, 0);
  return size > 0 && (2 * size) / perimeter >= minimum / 2 ? result : null;
}

function spanOf(points, y) {
  let low = Infinity;
  let high = -Infinity;
  for (let index = 0; index < points.length; index += 1) {
    const [ax, ay] = points[index];
    const [bx, by] = points[(index + 1) % points.length];
    if ((ay <= y && y < by) || (by <= y && y < ay)) {
      const x = ax + ((y - ay) * (bx - ax)) / (by - ay);
      low = Math.min(low, x);
      high = Math.max(high, x);
    }
  }
  return low < high ? [low, high] : null;
}

function union(spans) {
  spans.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const span of spans) {
    const last = out[out.length - 1];
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
    else out.push([...span]);
  }
  return out;
}

function subtract(spans, holes) {
  let out = spans;
  for (const [a, b] of holes) {
    const next = [];
    for (const [x, y] of out) {
      if (b <= x || a >= y) { next.push([x, y]); continue; }
      if (a > x) next.push([x, a]);
      if (b < y) next.push([b, y]);
    }
    out = next;
  }
  return out;
}

function rasterize(parts, hollows) {
  const all = parts.flat();
  const x0 = Math.floor(Math.min(...all.map((p) => p[0]))) - 2;
  const y0 = Math.floor(Math.min(...all.map((p) => p[1]))) - 2;
  const width = Math.ceil(Math.max(...all.map((p) => p[0]))) - x0 + 3;
  const height = Math.ceil(Math.max(...all.map((p) => p[1]))) - y0 + 3;
  const cover = new Float32Array(width * height);
  for (let row = 0; row < height; row += 1) {
    for (let sample = 0; sample < SAMPLES; sample += 1) {
      const y = y0 + row + (sample + 0.5) / SAMPLES;
      const solid = union(parts.map((part) => spanOf(part, y)).filter(Boolean));
      const holes = union(hollows.map((part) => spanOf(part, y)).filter(Boolean));
      for (const [a, b] of subtract(solid, holes)) {
        const left = a - x0;
        const right = b - x0;
        for (let column = Math.floor(left); column < Math.ceil(right); column += 1) {
          const overlap = Math.min(right, column + 1) - Math.max(left, column);
          if (overlap > 0) cover[row * width + column] += overlap / SAMPLES;
        }
      }
    }
  }
  return { cover, width, height, x0, y0 };
}

// Marching squares on pixel centres, inside on the left of every segment, so
// outer contours run counter-clockwise and holes clockwise.
function trace({ cover, width, height, x0, y0 }) {
  const at = (i, j) => cover[j * width + i];
  const crossing = (key, i, j, horizontal) => {
    const a = at(i, j);
    const b = horizontal ? at(i + 1, j) : at(i, j + 1);
    const t = (0.5 - a) / (b - a);
    return horizontal ? [x0 + i + t + 0.5, y0 + j + 0.5] : [x0 + i + 0.5, y0 + j + t + 0.5];
  };
  const segments = new Map();
  for (let j = 0; j < height - 1; j += 1) {
    for (let i = 0; i < width - 1; i += 1) {
      const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const inside = corners.map(([ci, cj]) => at(ci, cj) >= 0.5);
      if (inside.every(Boolean) || !inside.some(Boolean)) continue;
      const edges = [
        { key: `h${i},${j}`, at: [i, j, true] },
        { key: `v${i + 1},${j}`, at: [i + 1, j, false] },
        { key: `h${i},${j + 1}`, at: [i, j + 1, true] },
        { key: `v${i},${j}`, at: [i, j, false] },
      ];
      const marks = [];
      edges.forEach((edge, index) => {
        const p = inside[index];
        const q = inside[(index + 1) % 4];
        if (p !== q) marks.push({ key: edge.key, point: crossing(edge.key, ...edge.at), exit: p });
      });
      const connected = (at(i, j) + at(i + 1, j) + at(i + 1, j + 1) + at(i, j + 1)) / 4 >= 0.5;
      marks.forEach((mark, index) => {
        if (!mark.exit) return;
        const step = marks.length === 2 || connected ? 1 : -1;
        const entry = marks[(index + step + marks.length) % marks.length];
        segments.set(mark.key, { from: mark.key, to: entry.key, point: mark.point });
      });
    }
  }
  const loops = [];
  const used = new Set();
  for (const start of segments.keys()) {
    if (used.has(start)) continue;
    const loop = [];
    let key = start;
    while (!used.has(key)) {
      used.add(key);
      const segment = segments.get(key);
      loop.push(segment.point);
      key = segment.to;
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}

function distanceToLine([px, py], [ax, ay], [bx, by]) {
  const length = Math.hypot(bx - ax, by - ay);
  if (!length) return Math.hypot(px - ax, py - ay);
  return Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length;
}

function douglasPeucker(points, epsilon) {
  if (points.length < 3) return points;
  let index = 0;
  let worst = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const distance = distanceToLine(points[i], points[0], points[points.length - 1]);
    if (distance > worst) { worst = distance; index = i; }
  }
  if (worst <= epsilon) return [points[0], points[points.length - 1]];
  const left = douglasPeucker(points.slice(0, index + 1), epsilon);
  return [...left.slice(0, -1), ...douglasPeucker(points.slice(index), epsilon)];
}

function simplifyLoop(loop) {
  // Split the closed loop at its two most distant points.
  let far = 0;
  let best = 0;
  loop.forEach((point, index) => {
    const distance = Math.hypot(point[0] - loop[0][0], point[1] - loop[0][1]);
    if (distance > best) { best = distance; far = index; }
  });
  const first = douglasPeucker(loop.slice(0, far + 1), 0.3);
  const second = douglasPeucker([...loop.slice(far), loop[0]], 0.3);
  let points = [...first.slice(0, -1), ...second.slice(0, -1)];
  points = sharpen(points);
  points = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
  return cleanup(points);
}

const intersect = ([a, b], [c, d]) => {
  const r = [b[0] - a[0], b[1] - a[1]];
  const s = [d[0] - c[0], d[1] - c[1]];
  const cross = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(cross) < 1e-9) return null;
  const u = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / cross;
  return [a[0] + r[0] * u, a[1] + r[1] * u];
};

// Anti-aliasing shaves a sharp corner into a short bevel: put the corner back
// where the two long edges around it meet.
function sharpen(points) {
  let changed = true;
  let out = points;
  while (changed && out.length > 3) {
    changed = false;
    const n = out.length;
    const length = (i) => Math.hypot(out[(i + 1) % n][0] - out[i][0], out[(i + 1) % n][1] - out[i][1]);
    for (let i = 0; i < n; i += 1) {
      const short = length(i);
      if (short >= 2.5) continue;
      const prev = (i - 1 + n) % n;
      const next = (i + 1) % n;
      if (length(prev) < 4 || length(next) < 4) continue;
      const corner = intersect([out[prev], out[i]], [out[next], out[(next + 1) % n]]);
      if (!corner) continue;
      const mid = [(out[i][0] + out[next][0]) / 2, (out[i][1] + out[next][1]) / 2];
      if (Math.hypot(corner[0] - mid[0], corner[1] - mid[1]) > 3) continue;
      const copy = [...out];
      copy[i] = corner;
      copy.splice(next, 1);
      out = copy;
      changed = true;
      break;
    }
  }
  return out;
}

function cleanup(points) {
  let out = points;
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length; i += 1) {
      const a = out[(i - 1 + out.length) % out.length];
      const b = out[i];
      const c = out[(i + 1) % out.length];
      const same = a[0] === b[0] && a[1] === b[1];
      if (same || distanceToLine(b, a, c) < 0.6) {
        out = out.filter((_, index) => index !== i);
        changed = true;
        break;
      }
    }
  }
  return out;
}

// Contours of a glyph, in font units, from pieces already in font units.
export function contours(parts, line = 0) {
  if (!parts.length) return [];
  const pieces = parts.map(counterClockwise);
  const hollows = line ? pieces.map((part) => inset(part, line)).filter(Boolean) : [];
  return trace(rasterize(pieces, hollows)).map(simplifyLoop).filter((loop) => loop.length > 2 && Math.abs(area(loop)) > 4);
}
