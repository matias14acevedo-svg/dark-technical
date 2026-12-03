#!/usr/bin/env node
// Writes dist/typography-local.html: a specimen of every catalogue face whose
// file is on this machine, bundled or local. The output embeds the fonts, so
// it lives in dist/ (ignored by git) and must not be published as it is when
// it contains local-only faces.
import fs from "node:fs";
import path from "node:path";
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";
import { availableFonts, embedFonts } from "../src/generator/fonts.js";

const sampleArgument = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const sample = sampleArgument || "DARK TECHNICAL 0123456789";
const accented = "DIRECCIÓN TÉCNICA · SEÑAL";

const ids = availableFonts();
const missing = C.fontIds.filter((id) => !ids.includes(id));
const width = 1400;
const rowHeight = 150;
const height = 150 + ids.length * rowHeight + 70;

const rows = ids.map((id, index) => {
  const font = C.getFont(id);
  const y = 150 + index * rowHeight;
  const family = C.fontStack(id);
  const state = font.bundled ? "BUNDLED" : "LOCAL ONLY — DO NOT REDISTRIBUTE";
  return `<g>
    <line x1="60" y1="${y}" x2="${width - 60}" y2="${y}" stroke="${theme.surfaceRaised}" stroke-width="1"/>
    ${C.eyebrow(60, y + 26, `${String(index + 1).padStart(2, "0")} / ${font.label}`)}
    ${C.text(width - 60, y + 26, `${font.license} · ${state}`, { size: 9, fill: font.bundled ? theme.accent : theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
    ${C.text(60, y + 82, sample, { size: 44, weight: font.weight, family, "letter-spacing": "0.04em" })}
    ${C.text(60, y + 122, accented, { size: 24, weight: font.weight, family, fill: theme.lineStrong, "letter-spacing": "0.04em" })}
    ${C.text(width - 60, y + 122, font.accents ? `fonts: { ${font.role}: "${id}" }` : `fonts: { ${font.role}: "${id}" } — no ñ á é`, { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" })}
  </g>`;
}).join("");

const content = `
  ${C.eyebrow(60, 56, "DARK TECHNICAL / LOCAL TYPE PREVIEW")}
  ${C.heading(60, 104, "Fonts on this machine", { size: 34, face: "display" })}
  ${C.text(width - 60, 104, `${ids.length} of ${C.fontIds.length} catalogue faces found`, { size: 11, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" })}
  ${rows}
  ${C.text(60, height - 30, "This file embeds every font shown. Keep it local when it includes local-only faces.", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", "letter-spacing": "0.06em" })}
`;

const svg = C.svg(content, {
  width,
  height,
  title: "Dark Technical local type preview",
  description: "Specimen of the catalogue faces available on this machine",
  fontFace: embedFonts(ids).css,
});
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>Dark Technical — local type preview</title><style>body{margin:0;background:#101214}svg{display:block;width:100%;height:auto;max-width:1400px;margin:0 auto}</style></head><body>${svg}</body></html>`;

const destination = path.join("dist", "typography-local.html");
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, html);
console.log(`Generado: ${destination} (${ids.length} tipografía(s))`);
if (missing.length) console.log(`No encontradas: ${missing.join(", ")} — copia los archivos a assets/fonts/local/ para verlas.`);
