// MP4 file writer for video encoded in the browser (WebCodecs): one H.264
// video track and, optionally, one AAC audio track, in a plain (not
// fragmented) MP4 with its index at the front, so players and social
// networks can read it before the whole file arrives. No dependencies; it
// only packs samples that an encoder already compressed.

const encoder = new TextEncoder();

function u8(value) { return [value & 255]; }
function u16(value) { return [(value >>> 8) & 255, value & 255]; }
function u24(value) { return [(value >>> 16) & 255, (value >>> 8) & 255, value & 255]; }
function u32(value) { return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]; }
const ascii = (value) => [...encoder.encode(value)];
const zeros = (count) => new Array(count).fill(0);

/** Flattens nested arrays and byte arrays into one Uint8Array. */
function bytes(parts) {
  const flat = [];
  const walk = (part) => {
    if (part instanceof ArrayBuffer || ArrayBuffer.isView(part)) {
      const view = part instanceof ArrayBuffer ? new Uint8Array(part) : new Uint8Array(part.buffer, part.byteOffset, part.byteLength);
      for (const value of view) flat.push(value);
    } else if (Array.isArray(part)) {
      for (const item of part) walk(item);
    } else if (typeof part === "number") {
      flat.push(part & 255);
    }
  };
  walk(parts);
  return Uint8Array.from(flat);
}

function box(type, ...content) {
  const body = bytes(content);
  return bytes([u32(body.length + 8), ascii(type), body]);
}
const fullBox = (type, version, flags, ...content) => box(type, u8(version), u24(flags), ...content);

// Identity transform of the track and movie headers.
const MATRIX = [u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000)];
const LANGUAGE_UND = 0x55c4;

/**
 * AAC AudioSpecificConfig (AAC-LC) for a sample rate and channel count, for
 * encoders that do not hand one over.
 */
export function aacConfig(sampleRate, channels) {
  const rates = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  const index = Math.max(0, rates.indexOf(sampleRate));
  const objectType = 2;
  return Uint8Array.from([(objectType << 3) | (index >> 1), ((index & 1) << 7) | ((channels & 15) << 3)]);
}

function descriptor(tag, content) {
  const body = bytes(content);
  // The size in the four-byte form, so any length up to 2^28 fits.
  const size = [((body.length >> 21) & 127) | 128, ((body.length >> 14) & 127) | 128, ((body.length >> 7) & 127) | 128, body.length & 127];
  return bytes([u8(tag), size, body]);
}

function esds(config, bitrate, id) {
  // ES_ID carries the track's id, as Apple's and FFmpeg's writers do.
  return fullBox("esds", 0, 0, descriptor(3, [
    u16(id), u8(0),
    descriptor(4, [u8(0x40), u8((5 << 2) | 1), u24(0), u32(bitrate), u32(bitrate), descriptor(5, config)]),
    descriptor(6, [u8(2)]),
  ]));
}

function sampleTable(track, offsets) {
  const counts = [];
  for (const duration of track.samples.map((sample) => sample.duration)) {
    const last = counts[counts.length - 1];
    if (last && last[1] === duration) last[0] += 1;
    else counts.push([1, duration]);
  }
  const parts = [
    track.entry,
    fullBox("stts", 0, 0, u32(counts.length), counts.map(([count, duration]) => [u32(count), u32(duration)])),
  ];
  if (track.video) {
    const keys = track.samples.map((sample, index) => (sample.key ? index + 1 : 0)).filter(Boolean);
    parts.push(fullBox("stss", 0, 0, u32(keys.length), keys.map(u32)));
  }
  parts.push(
    fullBox("stsc", 0, 0, u32(1), u32(1), u32(1), u32(1)),
    fullBox("stsz", 0, 0, u32(0), u32(track.samples.length), track.samples.map((sample) => u32(sample.data.length))),
    fullBox("stco", 0, 0, u32(offsets.length), offsets.map(u32)),
  );
  return box("stbl", ...parts);
}

function trackBox(track, id, offsets, movieScale) {
  const duration = track.samples.reduce((sum, sample) => sum + sample.duration, 0);
  const movieDuration = Math.round((duration / track.timescale) * movieScale);
  const header = fullBox("tkhd", 0, 3, u32(0), u32(0), u32(id), u32(0), u32(movieDuration), zeros(8), u16(0), u16(0), u16(track.video ? 0 : 0x0100), u16(0), MATRIX, u32((track.width || 0) * 65536), u32((track.height || 0) * 65536));
  const media = box("mdia",
    fullBox("mdhd", 0, 0, u32(0), u32(0), u32(track.timescale), u32(duration), u16(LANGUAGE_UND), u16(0)),
    fullBox("hdlr", 0, 0, u32(0), ascii(track.video ? "vide" : "soun"), zeros(12), ascii(track.video ? "VideoHandler" : "SoundHandler"), u8(0)),
    box("minf",
      track.video ? fullBox("vmhd", 0, 1, zeros(8)) : fullBox("smhd", 0, 0, u16(0), u16(0)),
      box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
      sampleTable(track, offsets),
    ),
  );
  return box("trak", header, media);
}

/**
 * Packs encoded samples into an MP4 file.
 * `video`: `{ width, height, timescale, description, samples }`, where
 * `description` is the avcC record the H.264 encoder gave (decoderConfig) and
 * each sample is `{ data: Uint8Array, duration, key }` (duration in
 * `timescale` units, data in length-prefixed "avc" form).
 * `audio` (optional): `{ sampleRate, channels, bitrate, config, samples }`
 * with raw AAC frames (`duration` in samples, usually 1024) and `config` the
 * AudioSpecificConfig (see `aacConfig`).
 * Returns the file as a Uint8Array.
 */
export function createMp4({ video, audio = null }) {
  if (!video || !video.samples || !video.samples.length) throw new Error("mp4: no video samples");
  const tracks = [{
    video: true,
    width: video.width,
    height: video.height,
    timescale: video.timescale,
    samples: video.samples,
    entry: fullBox("stsd", 0, 0, u32(1), box("avc1",
      zeros(6), u16(1), zeros(16), u16(video.width), u16(video.height),
      u32(0x00480000), u32(0x00480000), u32(0), u16(1), zeros(32), u16(0x0018), u16(0xffff),
      box("avcC", video.description),
    )),
  }];
  if (audio && audio.samples && audio.samples.length) {
    const config = audio.config || aacConfig(audio.sampleRate, audio.channels);
    tracks.push({
      video: false,
      timescale: audio.sampleRate,
      samples: audio.samples,
      entry: fullBox("stsd", 0, 0, u32(1), box("mp4a",
        zeros(6), u16(1), zeros(8), u16(audio.channels), u16(16), u16(0), u16(0), u32(audio.sampleRate * 65536),
        esds(config, audio.bitrate || 128000, 2),
      )),
    });
  }
  const movieScale = 1000;
  const length = Math.max(...tracks.map((track) => track.samples.reduce((sum, sample) => sum + sample.duration, 0) / track.timescale));
  const ftyp = box("ftyp", ascii("isom"), u32(512), ascii("isom"), ascii("iso2"), ascii("avc1"), ascii("mp41"));
  const movie = (offsets) => box("moov",
    fullBox("mvhd", 0, 0, u32(0), u32(0), u32(movieScale), u32(Math.round(length * movieScale)), u32(0x00010000), u16(0x0100), zeros(10), MATRIX, zeros(24), u32(tracks.length + 1)),
    ...tracks.map((track, index) => trackBox(track, index + 1, offsets[index], movieScale)),
  );
  // The index sits before the data, so its size is known first (the offsets
  // are fixed-width numbers and do not change it).
  const blank = tracks.map((track) => track.samples.map(() => 0));
  const start = ftyp.length + movie(blank).length + 8;
  let cursor = start;
  const offsets = tracks.map((track) => track.samples.map((sample) => {
    const at = cursor;
    cursor += sample.data.length;
    return at;
  }));
  const moov = movie(offsets);
  const dataSize = cursor - start;
  const out = new Uint8Array(cursor);
  out.set(ftyp, 0);
  out.set(moov, ftyp.length);
  out.set(bytes([u32(dataSize + 8), ascii("mdat")]), ftyp.length + moov.length);
  for (const [index, track] of tracks.entries()) {
    track.samples.forEach((sample, position) => out.set(sample.data, offsets[index][position]));
  }
  return out;
}

/** The boxes of an MP4 file as `{ type, start, size, children }`, for tests and checks. */
export function readBoxes(data, start = 0, end = data.length) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const containers = new Set(["moov", "trak", "mdia", "minf", "stbl", "dinf"]);
  const out = [];
  let at = start;
  while (at + 8 <= end) {
    const size = view.getUint32(at);
    const type = String.fromCharCode(data[at + 4], data[at + 5], data[at + 6], data[at + 7]);
    if (size < 8 || at + size > end) break;
    out.push({ type, start: at, size, children: containers.has(type) ? readBoxes(data, at + 8, at + size) : [] });
    at += size;
  }
  return out;
}
