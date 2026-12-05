// MP4 writer for the frame-by-frame video export, and the Instagram formats.
import { test } from "node:test";
import assert from "node:assert/strict";
import { aacConfig, createMp4, readBoxes } from "../src/generator/mp4.js";
import { fitToFormat, getSocialFormat, socialFormats } from "../src/generator/formats.js";
import { renderDiagram } from "../src/generator/render.js";

const find = (boxes, path) => {
  const [head, ...rest] = path;
  const found = boxes.find((item) => item.type === head);
  return !found || !rest.length ? found : find(found.children, rest);
};
const uint32 = (data, at) => new DataView(data.buffer, data.byteOffset).getUint32(at);

// A stand-in avcC record and samples: the writer only packs bytes.
const avcC = Uint8Array.from([1, 0x64, 0, 0x2a, 0xff, 0xe1, 0, 4, 0x67, 0x64, 0, 0x2a, 1, 0, 4, 0x68, 0xee, 0x3c, 0x80]);
const frame = (fill, size, key = false) => ({ data: new Uint8Array(size).fill(fill), duration: 1000, key });
const video = { width: 1080, height: 1920, timescale: 30000, description: avcC, samples: [frame(1, 40, true), frame(2, 10), frame(3, 12), frame(4, 30, true)] };

test("an H.264 MP4 has its index first and every sample where the index says", () => {
  const file = createMp4({ video });
  const boxes = readBoxes(file);
  assert.deepEqual(boxes.map((item) => item.type), ["ftyp", "moov", "mdat"]);
  assert.equal(boxes.reduce((sum, item) => sum + item.size, 0), file.length);
  const stbl = find(boxes, ["moov", "trak", "mdia", "minf", "stbl"]);
  assert.deepEqual(stbl.children.map((item) => item.type), ["stsd", "stts", "stss", "stsc", "stsz", "stco"]);
  const stco = stbl.children.find((item) => item.type === "stco");
  assert.equal(uint32(file, stco.start + 12), 4);
  video.samples.forEach((sample, index) => {
    const offset = uint32(file, stco.start + 16 + index * 4);
    assert.deepEqual([...file.subarray(offset, offset + sample.data.length)], [...sample.data]);
  });
  // Key frames 1 and 4; one timing entry of four 1000-unit frames.
  const stss = stbl.children.find((item) => item.type === "stss");
  assert.deepEqual([uint32(file, stss.start + 12), uint32(file, stss.start + 16), uint32(file, stss.start + 20)], [2, 1, 4]);
  const stts = stbl.children.find((item) => item.type === "stts");
  assert.deepEqual([uint32(file, stts.start + 12), uint32(file, stts.start + 16), uint32(file, stts.start + 20)], [1, 4, 1000]);
  // The track header carries 1080 × 1920 (16.16 fixed point).
  const tkhd = find(boxes, ["moov", "trak", "tkhd"]);
  assert.deepEqual([uint32(file, tkhd.start + tkhd.size - 8) / 65536, uint32(file, tkhd.start + tkhd.size - 4) / 65536], [1080, 1920]);
  // Movie length in milliseconds: 4 frames at 30 fps.
  const mvhd = find(boxes, ["moov", "mvhd"]);
  assert.equal(uint32(file, mvhd.start + 24), 133);
  assert.ok(new TextDecoder("latin1").decode(file.subarray(0, boxes[2].start)).includes("avcC"));
});

test("sound goes in as a second track, AAC with its decoder config", () => {
  const audio = { sampleRate: 48000, channels: 2, bitrate: 192000, samples: [0, 1, 2].map((value) => ({ data: new Uint8Array(20).fill(9 + value), duration: 1024 })) };
  const file = createMp4({ video, audio });
  const moov = find(readBoxes(file), ["moov"]);
  const tracks = moov.children.filter((item) => item.type === "trak");
  assert.equal(tracks.length, 2);
  const handlers = tracks.map((track) => {
    const hdlr = find(track.children, ["mdia", "hdlr"]);
    return new TextDecoder().decode(file.subarray(hdlr.start + 16, hdlr.start + 20));
  });
  assert.deepEqual(handlers, ["vide", "soun"]);
  const text = new TextDecoder("latin1").decode(file);
  assert.ok(text.includes("mp4a") && text.includes("esds"));
  // The default AudioSpecificConfig for AAC-LC, 48 kHz, stereo.
  assert.deepEqual([...aacConfig(48000, 2)], [0x11, 0x90]);
  const at = file.indexOf(0x05, text.indexOf("esds"));
  assert.ok(at > 0);
});

test("the writer refuses an empty video", () => {
  assert.throws(() => createMp4({ video: { ...video, samples: [] } }));
});

test("Reels and Story are 9:16 with the diagram clear of the covered bands", () => {
  assert.deepEqual(socialFormats.map((item) => item.id), ["reels", "story"]);
  for (const social of socialFormats) {
    const frameBox = fitToFormat(1100, 680, social.format, { inset: social.inset });
    assert.equal(frameBox.width, 1080);
    assert.equal(frameBox.height, 1920);
    const { top, right, bottom, left } = social.inset;
    assert.ok(frameBox.x >= left - 0.01, `${social.id} left`);
    assert.ok(frameBox.y >= top - 0.01, `${social.id} top`);
    assert.ok(frameBox.x + 1100 * frameBox.scale <= 1080 - right + 0.01, `${social.id} right`);
    assert.ok(frameBox.y + 680 * frameBox.scale <= 1920 - bottom + 0.01, `${social.id} bottom`);
  }
  assert.equal(getSocialFormat("story").maxSeconds, 60);
  assert.equal(getSocialFormat("nope"), null);
  // Without an inset the even margin stays as it was.
  assert.deepEqual(fitToFormat(1100, 680, "9:16"), fitToFormat(1100, 680, "9:16", { inset: null }));
});

test("the rendered Reels frame places the sheet inside the inset", () => {
  const svg = renderDiagram({ title: "Reels", width: 1100, height: 680, nodes: [] }, { format: "9:16", inset: getSocialFormat("reels").inset });
  assert.match(svg, /width="1080" height="1920"/);
  const [, x, y, scale] = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(svg).map(Number);
  assert.ok(x >= 60 && y >= 220 && scale < 1);
});
