// A small OpenType writer for fonts made only of straight contours: CFF
// outlines (.otf) and the same tables in WOFF2 (Brotli from node:zlib).
import zlib from "node:zlib";

class Bytes {
  constructor() { this.parts = []; this.length = 0; }
  push(buffer) { this.parts.push(buffer); this.length += buffer.length; return this; }
  u8(v) { const b = Buffer.alloc(1); b.writeUInt8(v); return this.push(b); }
  u16(v) { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xffff); return this.push(b); }
  i16(v) { const b = Buffer.alloc(2); b.writeInt16BE(v); return this.push(b); }
  u32(v) { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return this.push(b); }
  i64(v) { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(v)); return this.push(b); }
  tag(t) { return this.push(Buffer.from(t.padEnd(4, " "), "latin1")); }
  bytes() { return Buffer.concat(this.parts); }
}

// --- CFF -------------------------------------------------------------------

function cffNumber(v) {
  if (v >= -107 && v <= 107) return [v + 139];
  if (v >= 108 && v <= 1131) { v -= 108; return [(v >> 8) + 247, v & 0xff]; }
  if (v >= -1131 && v <= -108) { v = -v - 108; return [(v >> 8) + 251, v & 0xff]; }
  if (v >= -32768 && v <= 32767) return [28, (v >> 8) & 0xff, v & 0xff];
  throw new Error(`number out of range: ${v}`);
}
const dictInt32 = (v) => [29, (v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff];
const dictNumber = (v) => (v >= -32768 && v <= 32767 ? cffNumber(v) : dictInt32(v));

function cffIndex(items) {
  if (!items.length) return Buffer.from([0, 0]);
  const total = items.reduce((sum, item) => sum + item.length, 0) + 1;
  const offSize = total < 0x100 ? 1 : total < 0x10000 ? 2 : total < 0x1000000 ? 3 : 4;
  const out = new Bytes().u16(items.length).u8(offSize);
  let offset = 1;
  const writeOffset = (value) => {
    const b = Buffer.alloc(offSize);
    b.writeUIntBE(value, 0, offSize);
    out.push(b);
  };
  writeOffset(offset);
  for (const item of items) { offset += item.length; writeOffset(offset); }
  for (const item of items) out.push(item);
  return out.bytes();
}

function charString(advance, contours) {
  const ops = [];
  let first = true;
  let [cx, cy] = [0, 0];
  for (const contour of contours) {
    const [sx, sy] = contour[0];
    ops.push(...(first ? cffNumber(advance) : []), ...cffNumber(sx - cx), ...cffNumber(sy - cy), 21);
    first = false;
    [cx, cy] = [sx, sy];
    const steps = contour.slice(1);
    for (let i = 0; i < steps.length; i += 24) {
      for (const [x, y] of steps.slice(i, i + 24)) {
        ops.push(...cffNumber(x - cx), ...cffNumber(y - cy));
        [cx, cy] = [x, y];
      }
      ops.push(5);
    }
  }
  if (first) ops.push(...cffNumber(advance));
  ops.push(14);
  return Buffer.from(ops);
}

function cffTable({ postScriptName, family, fullName, copyright, glyphs, bbox }) {
  const strings = [];
  const sid = (text) => {
    let index = strings.indexOf(text);
    if (index < 0) { strings.push(text); index = strings.length - 1; }
    return 391 + index;
  };
  const glyphSids = glyphs.slice(1).map((glyph) => sid(glyph.name));
  const top = (offsets) => Buffer.from([
    ...dictNumber(sid("2.000")), 0,
    ...dictNumber(sid(copyright)), 12, 0,
    ...dictNumber(sid(fullName)), 2,
    ...dictNumber(sid(family)), 3,
    ...bbox.flatMap(dictNumber), 5,
    ...dictInt32(offsets.charset), 15,
    ...dictInt32(offsets.charStrings), 17,
    ...dictInt32(offsets.privateSize), ...dictInt32(offsets.private), 18,
  ]);
  const name = cffIndex([Buffer.from(postScriptName, "latin1")]);
  const charStrings = cffIndex(glyphs.map((glyph) => charString(glyph.advance, glyph.contours)));
  const privateDict = Buffer.from([...cffNumber(0), 20, ...cffNumber(0), 21]);
  const charset = new Bytes().u8(0);
  for (const value of glyphSids) charset.u16(value);
  const charsetBytes = charset.bytes();
  const header = Buffer.from([1, 0, 4, 4]);
  const placeholder = cffIndex([top({ charset: 0, charStrings: 0, privateSize: 0, private: 0 })]);
  const stringIndex = cffIndex(strings.map((text) => Buffer.from(text, "latin1")));
  const globalSubrs = cffIndex([]);
  const start = header.length + name.length + placeholder.length + stringIndex.length + globalSubrs.length;
  const offsets = {
    charset: start,
    charStrings: start + charsetBytes.length,
    private: start + charsetBytes.length + charStrings.length,
    privateSize: privateDict.length,
  };
  const topIndex = cffIndex([top(offsets)]);
  if (topIndex.length !== placeholder.length) throw new Error("CFF top dict size changed");
  return Buffer.concat([header, name, topIndex, stringIndex, globalSubrs, charsetBytes, charStrings, privateDict]);
}

// --- sfnt tables ------------------------------------------------------------

function cmapTable(map) {
  const codes = [...map.keys()].filter((code) => code <= 0xffff).sort((a, b) => a - b);
  const segments = [];
  for (const code of codes) {
    const glyph = map.get(code);
    const last = segments[segments.length - 1];
    if (last && code === last.end + 1 && glyph === last.glyph + (code - last.start)) last.end = code;
    else segments.push({ start: code, end: code, glyph });
  }
  segments.push({ start: 0xffff, end: 0xffff, glyph: 0, delta: 1 });
  const count = segments.length;
  const searchRange = 2 * 2 ** Math.floor(Math.log2(count));
  const sub = new Bytes().u16(4).u16(16 + count * 8).u16(0).u16(count * 2)
    .u16(searchRange).u16(Math.log2(searchRange / 2)).u16(count * 2 - searchRange);
  for (const s of segments) sub.u16(s.end);
  sub.u16(0);
  for (const s of segments) sub.u16(s.start);
  for (const s of segments) sub.u16(s.delta ?? (s.glyph - s.start));
  for (let i = 0; i < count; i += 1) sub.u16(0);
  const subtable = sub.bytes();
  return new Bytes().u16(0).u16(2).u16(0).u16(3).u32(20).u16(3).u16(1).u32(20).push(subtable).bytes();
}

function nameTable(names) {
  const records = Object.entries(names).map(([id, text]) => ({ id: Number(id), data: Buffer.from(text, "utf16le").swap16() }));
  records.sort((a, b) => a.id - b.id);
  const out = new Bytes().u16(0).u16(records.length).u16(6 + records.length * 12);
  let offset = 0;
  for (const record of records) {
    out.u16(3).u16(1).u16(0x409).u16(record.id).u16(record.data.length).u16(offset);
    offset += record.data.length;
  }
  for (const record of records) out.push(record.data);
  return out.bytes();
}

const checksum = (buffer) => {
  const padded = Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4)]);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
  return sum;
};

// 4 December 2026, in seconds since 1904: fixed so that builds repeat.
const STAMP = Date.UTC(2026, 11, 4) / 1000 + 2082844800;

export function buildTables(font) {
  const { glyphs, cmap, metrics } = font;
  const boxes = glyphs.filter((g) => g.contours.length).map((g) => {
    const xs = g.contours.flat().map((p) => p[0]);
    const ys = g.contours.flat().map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  });
  const bbox = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min(...boxes.map((b) => b[i])) : Math.max(...boxes.map((b) => b[i]))));
  for (const glyph of glyphs) {
    const xs = glyph.contours.flat().map((p) => p[0]);
    glyph.lsb = xs.length ? Math.min(...xs) : 0;
    glyph.xMax = xs.length ? Math.max(...xs) : 0;
  }
  const advances = glyphs.map((g) => g.advance);
  const inked = glyphs.filter((g) => g.contours.length);
  const codes = [...cmap.keys()].sort((a, b) => a - b);

  const head = new Bytes().u32(0x00010000).u32(0x00020000).u32(0).u32(0x5f0f3cf5).u16(0x0003).u16(1000)
    .i64(STAMP).i64(STAMP).i16(bbox[0]).i16(bbox[1]).i16(bbox[2]).i16(bbox[3])
    .u16(0).u16(8).i16(2).i16(0).i16(0).bytes();
  const hhea = new Bytes().u32(0x00010000).i16(metrics.ascender).i16(metrics.descender).i16(metrics.lineGap)
    .u16(Math.max(...advances)).i16(Math.min(...inked.map((g) => g.lsb))).i16(Math.min(...inked.map((g) => g.advance - g.xMax)))
    .i16(Math.max(...inked.map((g) => g.xMax))).i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(glyphs.length).bytes();
  const hmtx = new Bytes();
  for (const glyph of glyphs) hmtx.u16(glyph.advance).i16(glyph.lsb);
  const maxp = new Bytes().u32(0x00005000).u16(glyphs.length).bytes();
  const avg = Math.round(advances.filter(Boolean).reduce((a, b) => a + b, 0) / advances.filter(Boolean).length);
  const os2 = new Bytes().u16(4).i16(avg).u16(metrics.weight).u16(5).u16(0)
    .i16(650).i16(600).i16(0).i16(75).i16(650).i16(600).i16(0).i16(350)
    .i16(50).i16(300).i16(0)
    .push(Buffer.from([2, 0, 5, 0, 0, 0, 0, 0, 0, 0]))
    .u32((1 << 0) | (1 << 1) | (1 << 31)).u32(1 << 1).u32(0).u32(0)
    .tag("NONE").u16(0x40 | 0x80).u16(codes[0]).u16(Math.min(0xffff, codes[codes.length - 1]))
    .i16(metrics.ascender).i16(metrics.descender).i16(metrics.lineGap)
    .u16(Math.max(metrics.ascender, bbox[3])).u16(Math.max(-metrics.descender, -bbox[1]))
    .u32(1).u32(0).i16(metrics.xHeight).i16(metrics.capHeight).u16(0).u16(32).u16(1).bytes();
  const post = new Bytes().u32(0x00030000).u32(0).i16(-120).i16(50).u32(0).u32(0).u32(0).u32(0).u32(0).bytes();
  const name = nameTable(font.names);
  const cff = cffTable({
    postScriptName: font.names[6], family: font.names[1], fullName: font.names[4], copyright: font.names[0], glyphs, bbox,
  });
  return { "CFF ": cff, "OS/2": os2, cmap: cmapTable(cmap), head, hhea, hmtx: hmtx.bytes(), maxp, name, post };
}

export function otf(tables) {
  const tags = Object.keys(tables).sort();
  const count = tags.length;
  const searchRange = 16 * 2 ** Math.floor(Math.log2(count));
  const header = new Bytes().tag("OTTO").u16(count).u16(searchRange).u16(Math.log2(searchRange / 16)).u16(count * 16 - searchRange);
  let offset = 12 + count * 16;
  const directory = new Bytes();
  const body = new Bytes();
  let headOffset = 0;
  for (const tag of tags) {
    const data = tables[tag];
    if (tag === "head") headOffset = offset;
    directory.tag(tag).u32(checksum(data)).u32(offset).u32(data.length);
    const padded = Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)]);
    body.push(padded);
    offset += padded.length;
  }
  const font = Buffer.concat([header.bytes(), directory.bytes(), body.bytes()]);
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headOffset + 8);
  return font;
}

const KNOWN = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF "];

function base128(value) {
  const out = [];
  do { out.unshift(value & 0x7f); value >>>= 7; } while (value);
  return out.map((byte, index) => (index < out.length - 1 ? byte | 0x80 : byte));
}

/** The sfnt tables inside a WOFF2 file: { tag: Buffer }. */
export function readWoff2(file) {
  if (file.toString("latin1", 0, 4) !== "wOF2") throw new Error("not a WOFF2 file");
  const count = file.readUInt16BE(12);
  const compressedLength = file.readUInt32BE(20);
  let at = 48;
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    const flags = file[at];
    at += 1;
    let tag = KNOWN[flags & 63];
    if ((flags & 63) === 63) { tag = file.toString("latin1", at, at + 4); at += 4; }
    let length = 0;
    let byte;
    do { byte = file[at]; at += 1; length = length * 128 + (byte & 127); } while (byte & 128);
    entries.push({ tag, length });
  }
  const data = zlib.brotliDecompressSync(file.subarray(at, at + compressedLength));
  const tables = {};
  let offset = 0;
  for (const { tag, length } of entries) { tables[tag] = data.subarray(offset, offset + length); offset += length; }
  return tables;
}

/** The tables of an .otf file: { tag: Buffer }. */
export function readOtf(font) {
  const tables = {};
  for (let i = 0; i < font.readUInt16BE(4); i += 1) {
    const at = 12 + i * 16;
    const offset = font.readUInt32BE(at + 8);
    tables[font.toString("latin1", at, at + 4)] = font.subarray(offset, offset + font.readUInt32BE(at + 12));
  }
  return tables;
}

// WOFF2 with every table untransformed, read back from the finished .otf so
// that head carries the same checksum adjustment.
export function woff2(font) {
  const count = font.readUInt16BE(4);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    const at = 12 + i * 16;
    const tag = font.toString("latin1", at, at + 4);
    const offset = font.readUInt32BE(at + 8);
    const length = font.readUInt32BE(at + 12);
    entries.push({ tag, data: font.subarray(offset, offset + length) });
  }
  const directory = new Bytes();
  for (const { tag, data } of entries) {
    const known = KNOWN.indexOf(tag);
    if (known >= 0) directory.u8(known); else directory.u8(63).tag(tag);
    directory.push(Buffer.from(base128(data.length)));
  }
  const compressed = zlib.brotliCompressSync(Buffer.concat(entries.map((e) => e.data)), {
    params: {
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
    },
  });
  const dir = directory.bytes();
  const unpadded = 48 + dir.length + compressed.length;
  const total = unpadded + ((4 - (unpadded % 4)) % 4);
  const header = new Bytes().tag("wOF2").tag("OTTO").u32(total).u16(count).u16(0)
    .u32(font.length).u32(compressed.length).u16(1).u16(0)
    .u32(0).u32(0).u32(0).u32(0).u32(0).bytes();
  return Buffer.concat([header, dir, compressed, Buffer.alloc(total - unpadded)]);
}
