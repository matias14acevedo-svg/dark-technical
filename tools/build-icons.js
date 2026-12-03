#!/usr/bin/env node
// Builds the distributable icon assets: individual SVGs, sprite and manifest.
import fs from "node:fs";
import path from "node:path";
import {
  iconCategories,
  iconCount,
  iconNames,
  iconRegistry,
  iconSpriteSvg,
  iconSvg,
} from "../src/svg/icons.js";

const root = path.resolve(".");
const output = path.join(root, "assets", "icons");
const check = process.argv.includes("--check");
let failures = 0;
let written = 0;

function emit(relativePath, content) {
  const target = path.join(root, relativePath);
  if (check) {
    if (!fs.existsSync(target)) {
      console.error(`✗ missing ${relativePath}`);
      failures += 1;
      return;
    }
    const current = fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n");
    const expected = String(content).replace(/\r\n/g, "\n");
    if (current !== expected) {
      console.error(`✗ stale ${relativePath}`);
      failures += 1;
    }
    return;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  written += 1;
}

const categoryMap = new Map(iconCategories.map((category) => [category.id, category]));
const manifest = {
  name: "Dark Technical icons",
  version: "1.7.0",
  grid: 24,
  strokeWidth: 1.6,
  count: iconCount,
  categories: iconCategories,
  icons: iconNames.map((name) => {
    const meta = iconRegistry[name];
    return {
      name,
      label: meta.label,
      category: meta.category,
      keywords: meta.keywords,
      file: `assets/icons/${name}.svg`,
    };
  }),
};

for (const name of iconNames) {
  const meta = iconRegistry[name];
  const category = categoryMap.get(meta.category);
  emit(`assets/icons/${name}.svg`, iconSvg(name, {
    title: meta.label,
    description: `Dark Technical ${category?.label || meta.category} icon: ${meta.label}. 24×24 grid.`,
  }));
}
emit("assets/icons/sprite.svg", iconSpriteSvg());
emit("assets/icons/index.json", `${JSON.stringify(manifest, null, 2)}\n`);

if (check) {
  if (failures) {
    console.error(`\n${failures} icon asset(s) are out of date. Run: npm run build`);
    process.exit(1);
  }
  console.log(`✓ ${iconCount} icon assets are up to date.`);
} else {
  console.log(`✓ Built ${iconCount} icons, sprite and manifest (${written} files).`);
}
