#!/usr/bin/env node
// Packages each canonical skill as an upload ZIP for chat apps that take skills
// as files (Claude.ai and the Claude apps, ChatGPT, the OpenAI API):
//   dist/skills/<skill>.zip  →  <skill>/SKILL.md, <skill>/references/…, <skill>/templates/…
// One top-level folder named like the skill, exactly one SKILL.md. Claude.ai
// accepts a description of at most 200 characters, so the archive carries the
// short description below; the repository copy keeps the full one, which
// agents use to decide when to load the skill.
import fs from "node:fs";
import path from "node:path";
import { createZip } from "../src/generator/zip.js";

const root = path.resolve(".");
const sourceRoot = path.join(root, ".agents", "skills");
const outRoot = path.join(root, "dist", "skills");

export const uploadDescriptions = {
  "dark-technical": "Dark, high-contrast technical diagrams, org charts, flows, architecture maps, tables, charts, animated text and social formats with the Dark Technical design system.",
  "dark-technical-interactive": "Turn a Dark Technical diagram into one interactive HTML page: hover details, pinned panel, search, zoom, slides with animations, and SVG, PNG, JSON or PDF export.",
  "dark-technical-editor": "Build or extend editor-style tools for Dark Technical diagrams and org charts: canvas, shape and icon library, inspector, text animation, slides, undo and multi-format export.",
};

// Limits from the Claude.ai help centre (name, description) and the OpenAI
// API skills guide (archive size, file count).
const LIMITS = { name: 64, description: 200, files: 500, bytes: 50 * 1024 * 1024 };
const packed = (file) => file === "SKILL.md" || file.startsWith("references/") || file.startsWith("templates/");

function collect(directory, base = directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return collect(absolute, base);
    return [path.relative(base, absolute).replaceAll("\\", "/")];
  }).sort();
}

/** Replace the front-matter description with the short upload description. */
export function uploadSkillText(text, description) {
  const source = String(text).replace(/\r\n/g, "\n");
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error("SKILL.md has no front matter");
  const header = match[1].replace(/^description:.*$/m, `description: ${description}`);
  return `---\n${header}\n---\n${source.slice(match[0].length)}`;
}

export function packSkill(skill) {
  const source = path.join(sourceRoot, skill);
  const description = uploadDescriptions[skill];
  if (!description) throw new Error(`no upload description for ${skill}; add one to tools/pack-skills.js`);
  if (skill.length > LIMITS.name) throw new Error(`${skill}: name longer than ${LIMITS.name} characters`);
  if (description.length > LIMITS.description) throw new Error(`${skill}: upload description longer than ${LIMITS.description} characters`);
  const files = collect(source).filter(packed).map((relative) => {
    const absolute = path.join(source, relative);
    const data = relative === "SKILL.md" ? uploadSkillText(fs.readFileSync(absolute, "utf8"), description) : fs.readFileSync(absolute);
    return { name: `${skill}/${relative}`, data };
  });
  if (files.length > LIMITS.files) throw new Error(`${skill}: more than ${LIMITS.files} files`);
  const zip = createZip(files);
  if (zip.length > LIMITS.bytes) throw new Error(`${skill}: archive larger than 50 MB`);
  return { zip, files: files.length };
}

const skills = fs.readdirSync(sourceRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(sourceRoot, entry.name, "SKILL.md")))
  .map((entry) => entry.name)
  .sort();

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isMain) {
  const out = process.argv.includes("--out") ? path.resolve(process.argv[process.argv.indexOf("--out") + 1]) : outRoot;
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const skill of skills) {
      const { zip, files } = packSkill(skill);
      const target = path.join(out, `${skill}.zip`);
      fs.writeFileSync(target, zip);
      console.log(`✓ ${path.relative(root, target)} (${files} files, ${(zip.length / 1024).toFixed(0)} KB)`);
    }
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exit(1);
  }
}
