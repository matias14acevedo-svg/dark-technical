#!/usr/bin/env node
// Renders a JSON diagram specification to a standalone SVG or HTML file.
import fs from "node:fs";
import path from "node:path";
import { renderDiagram, renderHtml } from "../src/generator/render.js";
import { renderInteractive } from "../src/generator/interactive.js";
import { validateSpec } from "../src/generator/validate.js";
import { embedFonts } from "../src/generator/fonts.js";
import { fontCovers, getFont } from "../src/svg/fonts.js";
import { formatIds, formatSlug } from "../src/generator/formats.js";
import { isPaged, pageCount, pageSpec } from "../src/generator/pages.js";

const args = process.argv.slice(2);
const input = args.find((arg) => !arg.startsWith("--"));
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args[outIndex + 1] : null;
const interactive = args.includes("--interactive");
const format = args.includes("--svg") ? "svg" : "html";
const frameIndex = args.indexOf("--format");
const frameArg = frameIndex >= 0 ? args[frameIndex + 1] : null;
const frames = frameArg === "all" ? formatIds : frameArg ? frameArg.split(",") : [null];
const sheetIndex = args.indexOf("--sheet");
const sheetArg = sheetIndex >= 0 ? Number(args[sheetIndex + 1]) : null;

if (!input) {
  console.error("Uso: npm run generate -- <archivo.json> [--svg | --interactive] [--format 1:1|16:9|9:16|3:4|4:5|all] [--sheet n] [--out archivo]");
  process.exit(2);
}
const unknown = frames.filter((frame) => frame !== null && !formatIds.includes(frame));
if (unknown.length) {
  console.error(`Error: formato desconocido "${unknown.join(", ")}". Usa ${formatIds.join(", ")} o all.`);
  process.exit(2);
}
if (interactive && frameArg) {
  console.error("Aviso: la página interactiva se adapta a la pantalla; --format se aplica solo a SVG y HTML estático.");
}

try {
  const spec = JSON.parse(fs.readFileSync(input, "utf8"));
  const validation = validateSpec(spec);
  if (!validation.ok) {
    console.error(`Error: ${input} no es una especificación válida (${validation.errors.length} problema(s)):`);
    for (const problem of validation.errors) console.error(`  - ${problem}`);
    process.exit(1);
  }

  // Embed the display face, any face the spec asks for, and the tech face
  // when the diagram actually uses it (window titles, terminal banners).
  const requested = Object.values(spec.fonts || {});
  const wanted = new Set(["chakra-petch", ...requested]);
  const usesTech = renderDiagram(spec).includes("var(--dt-font-tech)");
  if (usesTech && !(spec.fonts && spec.fonts.tech)) wanted.add("lazenby-computer-smooth");
  const fonts = embedFonts([...wanted]);

  for (const id of fonts.missing) {
    const font = getFont(id);
    console.error(`Aviso: no se encontró la fuente "${id}"${font ? ` (${font.file})` : ""}; se usará la tipografía de respaldo.`);
  }
  for (const id of fonts.embedded) {
    const font = getFont(id);
    if (!font.bundled) {
      console.error(`Aviso: se incrustó la fuente local "${font.family}" (${font.license}). Revisa su licencia antes de distribuir el archivo.`);
    }
  }
  for (const [role, id] of Object.entries(spec.fonts || {})) {
    if (role === "display" && !fontCovers(id, spec.title)) {
      console.error(`Aviso: "${getFont(id).family}" no tiene tildes ni ñ; esos caracteres del título usarán otra tipografía.`);
    }
  }

  const base = path.basename(input, path.extname(input));
  // A document with pages: SVG writes one file per sheet (or the one --sheet
  // names); HTML shows every sheet on one page; --interactive presents them.
  const paged = isPaged(spec);
  if (sheetArg !== null && (!paged || !Number.isInteger(sheetArg) || sheetArg < 1 || sheetArg > pageCount(spec))) {
    console.error(`Error: --sheet debe ser un número de hoja entre 1 y ${pageCount(spec)}${paged ? "" : " (este archivo no tiene hojas)"}.`);
    process.exit(2);
  }
  const sheets = paged && !interactive && (format === "svg" || sheetArg !== null)
    ? (sheetArg !== null ? [sheetArg - 1] : spec.pages.map((_, index) => index))
    : [null];
  const jobs = (interactive ? [null] : frames).flatMap((frame) => sheets.map((sheet) => ({ frame, sheet })));
  for (const { frame, sheet } of jobs) {
    const source = sheet === null ? spec : pageSpec(spec, sheet);
    const options = { fontFace: fonts.css, format: frame };
    const content = interactive
      ? renderInteractive(spec, { fontFace: fonts.css })
      : format === "svg" ? renderDiagram(source, options) : renderHtml(source, options);
    const suffix = interactive ? ".interactive.html" : `${sheet === null ? "" : `.p${sheet + 1}`}${frame ? `.${formatSlug(frame)}` : ""}.${format}`;
    const destination = out && jobs.length === 1
      ? out
      : path.join(out ? path.dirname(out) : "dist", `${base}${suffix}`);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
    console.log(`Generado: ${destination}`);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
