// Animated GIF writer, with no dependencies: a palette of up to 256 colours
// taken from sample frames, LZW-compressed frames, and only the part of each
// frame that changed. Runs in Node (tests) and in the browser (the editor's
// GIF export). GIF plays in mail, chat and intranet pages where video does not.

const key15 = (r, g, b) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

/**
 * A palette for RGBA `samples` (Uint8ClampedArray or Uint8Array, 4 bytes a
 * pixel): the most used colours, averaged in 15-bit bins. `index(r, g, b)`
 * returns the nearest palette entry.
 */
export function gifPalette(samples, max = 256) {
  const count = new Uint32Array(32768);
  const sums = new Float64Array(32768 * 3);
  for (const data of samples) {
    for (let i = 0; i < data.length; i += 4) {
      const k = key15(data[i], data[i + 1], data[i + 2]);
      count[k] += 1;
      sums[k * 3] += data[i];
      sums[k * 3 + 1] += data[i + 1];
      sums[k * 3 + 2] += data[i + 2];
    }
  }
  const used = [];
  for (let k = 0; k < 32768; k += 1) if (count[k]) used.push(k);
  used.sort((a, b) => count[b] - count[a]);
  const chosen = used.slice(0, Math.max(1, Math.min(256, max)));
  if (!chosen.length) chosen.push(0);
  const palette = new Uint8Array(256 * 3);
  chosen.forEach((k, index) => {
    const n = count[k] || 1;
    for (let c = 0; c < 3; c += 1) palette[index * 3 + c] = Math.round(sums[k * 3 + c] / n);
  });
  const colors = chosen.length;
  const cache = new Int16Array(32768).fill(-1);
  function nearest(k) {
    if (cache[k] >= 0) return cache[k];
    const r = ((k >> 10) & 31) * 8 + 4;
    const g = ((k >> 5) & 31) * 8 + 4;
    const b = (k & 31) * 8 + 4;
    let best = 0;
    let bestDistance = Infinity;
    for (let index = 0; index < colors; index += 1) {
      const dr = palette[index * 3] - r;
      const dg = palette[index * 3 + 1] - g;
      const db = palette[index * 3 + 2] - b;
      const distance = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    }
    cache[k] = best;
    return best;
  }
  return {
    palette,
    colors,
    index: (r, g, b) => nearest(key15(r, g, b)),
    /** Palette indexes for a whole RGBA frame. */
    indexes(data) {
      const out = new Uint8Array(data.length / 4);
      for (let i = 0, p = 0; i < data.length; i += 4, p += 1) out[p] = nearest(key15(data[i], data[i + 1], data[i + 2]));
      return out;
    },
  };
}

/** GIF's variable-length LZW for one frame of palette indexes. */
export function gifLzw(indexes, minCodeSize = 8) {
  const out = [];
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  let table = new Map();
  let buffer = 0;
  let bits = 0;
  const emit = (code) => {
    buffer |= code << bits;
    bits += codeSize;
    while (bits >= 8) {
      out.push(buffer & 255);
      buffer >>>= 8;
      bits -= 8;
    }
  };
  emit(clear);
  if (!indexes.length) {
    emit(eoi);
    if (bits > 0) out.push(buffer & 255);
    return Uint8Array.from(out);
  }
  let prefix = indexes[0];
  for (let i = 1; i < indexes.length; i += 1) {
    const k = indexes[i];
    const key = (prefix << 8) | k;
    const found = table.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(clear);
      next = eoi + 1;
      codeSize = minCodeSize + 1;
      table = new Map();
    } else {
      if (next >= 1 << codeSize) codeSize += 1;
      table.set(key, next);
      next += 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) out.push(buffer & 255);
  return Uint8Array.from(out);
}

/**
 * An animated GIF of `width` × `height` with one global `palette` (256 × RGB).
 * `add(indexes, delay)` takes a whole frame of palette indexes and a delay in
 * hundredths of a second; only the rectangle that changed is stored, and a
 * frame equal to the last one just lengthens it. `finish()` returns the bytes.
 * `loop: 0` repeats forever.
 */
export function createGif(width, height, palette, { loop = 0 } = {}) {
  const frames = [];
  let previous = null;
  return {
    get frameCount() {
      return frames.length;
    },
    add(indexes, delay = 10) {
      let x0 = 0;
      let y0 = 0;
      let x1 = width - 1;
      let y1 = height - 1;
      if (previous) {
        x0 = width;
        y0 = height;
        x1 = -1;
        y1 = -1;
        for (let y = 0; y < height; y += 1) {
          const row = y * width;
          for (let x = 0; x < width; x += 1) {
            if (indexes[row + x] === previous[row + x]) continue;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
        if (x1 < 0) {
          frames[frames.length - 1].delay += delay;
          return;
        }
      }
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      const part = new Uint8Array(w * h);
      for (let y = 0; y < h; y += 1) part.set(indexes.subarray((y0 + y) * width + x0, (y0 + y) * width + x0 + w), y * w);
      frames.push({ x: x0, y: y0, w, h, data: gifLzw(part, 8), delay: Math.max(2, Math.round(delay)) });
      previous = indexes;
    },
    /** Lengthens the last frame, for example to hold the end before the loop. */
    hold(delay) {
      if (frames.length) frames[frames.length - 1].delay += Math.round(delay);
    },
    finish() {
      const parts = [];
      let bytes = [];
      const flush = () => {
        if (bytes.length) parts.push(Uint8Array.from(bytes));
        bytes = [];
      };
      const u16 = (value) => bytes.push(value & 255, (value >> 8) & 255);
      const ascii = (text) => { for (const char of text) bytes.push(char.charCodeAt(0)); };
      ascii("GIF89a");
      u16(width);
      u16(height);
      bytes.push(0xf7, 0, 0); // global table of 256 colours, 8 bits a channel
      for (let i = 0; i < 768; i += 1) bytes.push(palette[i] || 0);
      bytes.push(0x21, 0xff, 0x0b);
      ascii("NETSCAPE2.0");
      bytes.push(0x03, 0x01);
      u16(loop);
      bytes.push(0);
      for (const frame of frames) {
        bytes.push(0x21, 0xf9, 0x04, 0x04); // keep the previous frame under this one
        u16(Math.min(65535, frame.delay));
        bytes.push(0, 0);
        bytes.push(0x2c);
        u16(frame.x);
        u16(frame.y);
        u16(frame.w);
        u16(frame.h);
        bytes.push(0, 8);
        for (let i = 0; i < frame.data.length; i += 255) {
          const block = frame.data.subarray(i, i + 255);
          bytes.push(block.length);
          flush();
          parts.push(block);
        }
        bytes.push(0);
      }
      bytes.push(0x3b);
      flush();
      const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
      let at = 0;
      for (const part of parts) {
        out.set(part, at);
        at += part.length;
      }
      return out;
    },
  };
}
