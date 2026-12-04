// Animated GIF writer: palette, LZW and the file, read back by a small decoder.
import test from "node:test";
import assert from "node:assert/strict";
import { createGif, gifLzw, gifPalette } from "../src/generator/gif.js";

/** GIF LZW decoder, the reference the encoder must agree with. */
function unlzw(bytes, minCodeSize) {
  let pos = 0;
  let bit = 0;
  const read = (n) => {
    let value = 0;
    for (let i = 0; i < n; i += 1) {
      value |= ((bytes[pos] >> bit) & 1) << i;
      bit += 1;
      if (bit === 8) {
        bit = 0;
        pos += 1;
      }
    }
    return value;
  };
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let size;
  let dict;
  const reset = () => {
    dict = Array.from({ length: clear }, (_, i) => [i]);
    dict.push(null, null);
    size = minCodeSize + 1;
  };
  reset();
  let prev = null;
  const out = [];
  while (pos < bytes.length) {
    const code = read(size);
    if (code === clear) {
      reset();
      prev = null;
      continue;
    }
    if (code === eoi) break;
    let entry;
    if (code < dict.length && dict[code]) entry = dict[code];
    else if (code === dict.length && prev) entry = [...prev, prev[0]];
    else throw new Error(`bad code ${code}`);
    out.push(...entry);
    if (prev) dict.push([...prev, entry[0]]);
    if (dict.length === 1 << size && size < 12) size += 1;
    prev = entry;
  }
  return out;
}

/** Splits a GIF into its frames: rectangle, delay and decoded indexes. */
function readGif(bytes) {
  assert.equal(String.fromCharCode(...bytes.subarray(0, 6)), "GIF89a");
  const u16 = (at) => bytes[at] | (bytes[at + 1] << 8);
  const info = { width: u16(6), height: u16(8), loop: null, frames: [] };
  let at = 13 + 768;
  let delay = 0;
  while (bytes[at] !== 0x3b) {
    if (bytes[at] === 0x21) {
      const label = bytes[at + 1];
      if (label === 0xf9) delay = u16(at + 4);
      if (label === 0xff) info.loop = u16(at + 16);
      at += 2;
      while (bytes[at]) at += bytes[at] + 1;
      at += 1;
    } else if (bytes[at] === 0x2c) {
      const frame = { x: u16(at + 1), y: u16(at + 3), w: u16(at + 5), h: u16(at + 7), delay };
      const min = bytes[at + 10];
      at += 11;
      const data = [];
      while (bytes[at]) {
        data.push(...bytes.subarray(at + 1, at + 1 + bytes[at]));
        at += bytes[at] + 1;
      }
      at += 1;
      frame.indexes = unlzw(Uint8Array.from(data), min);
      info.frames.push(frame);
    } else {
      throw new Error(`unexpected byte ${bytes[at]} at ${at}`);
    }
  }
  return info;
}

test("GIF LZW round-trips long runs, noise and a full code table", () => {
  const noise = Uint8Array.from({ length: 40000 }, (_, i) => (i * 2654435761) >>> 24);
  const runs = Uint8Array.from({ length: 30000 }, (_, i) => Math.floor(i / 300) % 7);
  for (const data of [noise, runs, Uint8Array.of(5), new Uint8Array(0)]) {
    assert.deepEqual(unlzw(gifLzw(data, 8), 8), [...data]);
  }
});

test("the palette keeps the main colours and finds the nearest one", () => {
  const pixels = new Uint8ClampedArray(4 * 300);
  for (let i = 0; i < 300; i += 1) {
    const color = i < 200 ? [16, 18, 20] : i < 280 ? [243, 245, 245] : [185, 242, 29];
    pixels.set([...color, 255], i * 4);
  }
  const quant = gifPalette([pixels]);
  assert.equal(quant.colors, 3);
  const dark = quant.index(16, 18, 20);
  const lime = quant.index(185, 242, 29);
  assert.notEqual(dark, lime);
  assert.equal(quant.index(180, 240, 40), lime, "a close shade maps to the lime");
  const frame = quant.indexes(pixels);
  assert.equal(frame.length, 300);
  assert.equal(frame[0], dark);
});

test("an animated GIF stores only what changed, holds equal frames and loops", () => {
  const width = 40;
  const height = 30;
  const palette = new Uint8Array(768);
  const first = new Uint8Array(width * height);
  const second = first.slice();
  for (let y = 10; y < 14; y += 1) for (let x = 5; x < 12; x += 1) second[y * width + x] = 2;
  const gif = createGif(width, height, palette);
  gif.add(first, 10);
  gif.add(second, 10);
  gif.add(second.slice(), 10);
  gif.hold(150);
  const info = readGif(gif.finish());
  assert.equal(info.width, 40);
  assert.equal(info.height, 30);
  assert.equal(info.loop, 0, "repeats forever");
  assert.equal(info.frames.length, 2);
  assert.deepEqual(info.frames[0].indexes, [...first]);
  assert.deepEqual([info.frames[1].x, info.frames[1].y, info.frames[1].w, info.frames[1].h], [5, 10, 7, 4]);
  assert.ok(info.frames[1].indexes.every((value) => value === 2));
  assert.equal(info.frames[1].delay, 170, "the equal frame and the hold lengthen the last one");
});
