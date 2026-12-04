// PDF writer: the file's structure is read back and its image inflated again.
import test from "node:test";
import assert from "node:assert/strict";
import { deflateSync, inflateSync } from "node:zlib";
import { createPdf, pdfText, rgbFromRgba } from "../src/generator/pdf.js";

const latin = (bytes) => Buffer.from(bytes).toString("latin1");

test("a PDF has one page per image, a valid cross-reference table and its images intact", () => {
  const rgb = Uint8Array.from({ length: 4 * 3 * 3 }, (_, i) => (i * 37) % 256);
  const flate = { width: 4, height: 3, data: deflateSync(rgb), filter: "FlateDecode" };
  const jpeg = { width: 2, height: 2, data: Uint8Array.of(0xff, 0xd8, 0xff, 0xd9), filter: "DCTDecode" };
  const bytes = createPdf([{ width: 810, height: 1440, image: flate }, { width: 810, height: 810, image: jpeg }], { title: "Mantención · prueba" });
  const text = latin(bytes);
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  const start = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.equal(text.slice(start, start + 4), "xref");
  const [, first, count] = text.slice(start).match(/^xref\n(\d+) (\d+)\n/);
  assert.equal(Number(first), 0);
  const entries = text.slice(start).split("\n").slice(2, 2 + Number(count));
  for (const [id, entry] of entries.entries()) {
    assert.equal(entry.length + 1, 20, "each entry is 20 bytes");
    if (id === 0) continue;
    const offset = Number(entry.slice(0, 10));
    assert.equal(text.slice(offset, offset + `${id} 0 obj`.length), `${id} 0 obj`, `object ${id} where the table says`);
  }
  assert.match(text, /\/Type \/Pages \/Kids \[4 0 R 7 0 R\] \/Count 2/);
  assert.match(text, /\/MediaBox \[0 0 810 1440\]/);
  assert.match(text, /\/MediaBox \[0 0 810 810\]/);
  assert.ok(text.includes(`/Title ${pdfText("Mantención · prueba")}`), "a title with accents is UTF-16");
  assert.ok(pdfText("Mantención · prueba").startsWith("<FEFF004D"));
  const head = "/Filter /FlateDecode /Length ";
  const at = text.indexOf(head) + head.length;
  const size = Number(text.slice(at).match(/^\d+/)[0]);
  const data = text.indexOf("stream\n", at) + "stream\n".length;
  assert.deepEqual([...inflateSync(bytes.subarray(data, data + size))], [...rgb], "the image inflates back to its pixels");
});

test("PDF text strings escape ASCII and carry other characters as UTF-16", () => {
  assert.equal(pdfText("a (b) \\c"), "(a \\(b\\) \\\\c)");
  assert.equal(pdfText("ñ"), "<FEFF00F1>");
});

test("RGBA pixels become RGB laid over the background", () => {
  assert.deepEqual([...rgbFromRgba(Uint8Array.of(10, 20, 30, 255, 200, 200, 200, 0), [16, 18, 20])], [10, 20, 30, 16, 18, 20]);
});
