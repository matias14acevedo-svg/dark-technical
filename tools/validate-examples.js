#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { renderDiagram } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";

const root = path.resolve("examples");
const jsonFiles = [];
function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, item.name);
    if (item.isDirectory()) walk(p);
    else if (p.endsWith(".json")) jsonFiles.push(p);
  }
}
walk(root);

let failures = 0;
for (const file of jsonFiles) {
  try {
    const spec = JSON.parse(fs.readFileSync(file, "utf8"));
    const validation = validateSpec(spec);
    if (!validation.ok) throw new Error(validation.errors.join("; "));
    const svg = renderDiagram(spec);
    if (!svg.includes("<svg") || !svg.includes('role="img"')) throw new Error("SVG output missing accessibility metadata");
    if (/NaN|undefined/.test(svg)) throw new Error("SVG output contains NaN or undefined");
    console.log(`✓ ${file}`);
  } catch (e) {
    failures++;
    console.error(`✗ ${file}: ${e.message}`);
  }
}
if (failures) process.exit(1);

const showcases = [
  "library-icons.svg",
  "library-illustrations.svg",
  "library-arrowheads.svg",
  "library-shapes.svg",
  "library-tables.svg",
  "library-windows.svg",
  "library-typography.svg",
  "library-palette.svg",
  "library-er.svg",
  "library-organigram.svg",
  "library-organigram-motion.svg",
  "library-flowchart.svg",
  "library-architecture.svg",
  "library-dashboard.svg",
  "library-charts.svg",
  "library-brand.svg",
  "process-flow.svg",
  "organizational-chart.svg",
  "system-architecture.svg",
  "technical-dashboard.svg",
];
for (const name of showcases) {
  const p = path.join(root, name);
  if (!fs.existsSync(p) || !fs.readFileSync(p, "utf8").includes("<svg")) {
    failures++;
    console.error(`✗ Missing or invalid SVG showcase: ${name}`);
  } else {
    console.log(`✓ ${p}`);
  }
}
if (failures) process.exit(1);
console.log(`Validated ${jsonFiles.length} JSON example(s) and ${showcases.length} SVG showcases.`);
