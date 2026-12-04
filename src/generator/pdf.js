// PDF writer, with no dependencies: one page per image, each page the size of
// its sheet. Images are RGB, either deflated (FlateDecode, lossless, what the
// editor uses through the browser's CompressionStream) or JPEG (DCTDecode).
// Runs in Node (tests) and in the browser (the editor's PDF export).

const encoder = new TextEncoder();

/** A PDF text string: plain ASCII in parentheses, anything else as UTF-16BE hex. */
export function pdfText(value) {
  const text = String(value ?? "");
  if (/^[\x20-\x7e]*$/.test(text)) return `(${text.replace(/[\\()]/g, (char) => `\\${char}`)})`;
  let hex = "FEFF";
  for (let i = 0; i < text.length; i += 1) hex += text.charCodeAt(i).toString(16).padStart(4, "0").toUpperCase();
  return `<${hex}>`;
}

const points = (value) => Number(Number(value).toFixed(2));

/**
 * A PDF document. `pages` is a list of `{ width, height, image }`, with the page
 * size in points (1/72 in) and `image` as `{ width, height, data, filter }`:
 * pixel size, the encoded bytes (Uint8Array) and "FlateDecode" (zlib-wrapped
 * RGB, 8 bits a channel) or "DCTDecode" (a JPEG file). The image fills its page.
 * Returns the file's bytes.
 */
export function createPdf(pages, { title = "", creator = "Dark Technical" } = {}) {
  if (!pages.length) throw new Error("a PDF needs at least one page");
  const parts = [];
  const offsets = [];
  let length = 0;
  const push = (chunk) => {
    const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id, body, stream = null) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\n`);
    if (stream) {
      push("stream\n");
      push(stream);
      push("\nendstream\n");
    }
    push("endobj\n");
  };

  // Objects: 1 catalog, 2 page tree, 3 information, then three a page.
  const pageIds = pages.map((_, index) => 4 + index * 3);
  // The second line's high bytes mark the file as binary for transfer tools.
  push(Uint8Array.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", (char) => char.charCodeAt(0)));
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  object(3, `<< /Title ${pdfText(title)} /Creator ${pdfText(creator)} /Producer ${pdfText(creator)} >>`);
  pages.forEach((page, index) => {
    const id = pageIds[index];
    const w = points(page.width);
    const h = points(page.height);
    const { image } = page;
    if (image.filter !== "FlateDecode" && image.filter !== "DCTDecode") throw new Error(`unknown image filter ${image.filter}`);
    const content = encoder.encode(`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`);
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
    object(id + 1, `<< /Length ${content.length} >>`, content);
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${image.filter} /Length ${image.data.length} >>`, image.data);
  });
  const count = 4 + pages.length * 3;
  const xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** RGB bytes (no alpha) from RGBA pixels, laid over `background` where they are see-through. */
export function rgbFromRgba(data, background = [0, 0, 0]) {
  const out = new Uint8Array((data.length / 4) * 3);
  for (let i = 0, o = 0; i < data.length; i += 4, o += 3) {
    const a = data[i + 3];
    if (a === 255) {
      out[o] = data[i];
      out[o + 1] = data[i + 1];
      out[o + 2] = data[i + 2];
    } else {
      out[o] = Math.round((data[i] * a + background[0] * (255 - a)) / 255);
      out[o + 1] = Math.round((data[i + 1] * a + background[1] * (255 - a)) / 255);
      out[o + 2] = Math.round((data[i + 2] * a + background[2] * (255 - a)) / 255);
    }
  }
  return out;
}
