#!/usr/bin/env node
// Renders a JSON diagram specification to a standalone SVG or HTML file.
import fs from "node:fs";
import path from "node:path";
import { renderDiagram, renderHtml } from "../src/generator/render.js";
import { renderInteractive } from "../src/generator/interactive.js";
import { validateSpec } from "../src/generator/validate.js";
import { embedFonts } from "../src/generator/fonts.js";
import { fontCovers, getFont } from "../src/svg/fonts.js";

const args = process.argv.slice(2);
const input = args.find((arg) => !arg.startsWith("--"));
const outIndex = args.indexOf("--out");
const out = outIndex >= 0 ? args[outIndex + 1] : null;
const interactive = args.includes("--interactive");
const format = args.includes("--svg") ? "svg" : "html";

if (!input) {
  console.error("Uso: npm run generate -- <archivo.json> [--svg | --interactive] [--out archivo]");
  process.exit(2);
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

  const options = { fontFace: fonts.css };
  const content = interactive
    ? renderInteractive(spec, options)
    : format === "svg" ? renderDiagram(spec, options) : renderHtml(spec, options);
  const suffix = interactive ? ".interactive.html" : `.${format}`;
  const destination = out || path.join("dist", `${path.basename(input, path.extname(input))}${suffix}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content);
  console.log(`Generado: ${destination}`);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
