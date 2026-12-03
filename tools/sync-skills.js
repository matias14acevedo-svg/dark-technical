#!/usr/bin/env node
// Keeps the agent mirrors in sync with the canonical skills in .agents/skills/
// (read by Codex, Gemini CLI, Cursor, Copilot, Amp, goose, Windsurf, Kiro, Roo…):
// .claude/skills for Claude Code and Cline, .opencode/skills for OpenCode, and
// .github/skills for GitHub Copilot in VS Code, which lists only that folder.
// Every folder under .agents/skills/ that holds a SKILL.md is one skill.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".");
const sourceRoot = path.join(root, ".agents", "skills");
const targetRoots = [
  path.join(root, ".claude", "skills"),
  path.join(root, ".opencode", "skills"),
  path.join(root, ".github", "skills"),
];
const check = process.argv.includes("--check");
let failures = 0;
let written = 0;

function collect(directory, base = directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return collect(absolute, base);
    return [path.relative(base, absolute).replaceAll("\\", "/")];
  });
}

function normalize(content) {
  return String(content).replace(/\r\n/g, "\n");
}

const mirrored = (file) => file === "SKILL.md" || file.startsWith("references/") || file.startsWith("templates/");

function skillNames(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(directory, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

const skills = skillNames(sourceRoot);
if (!skills.includes("dark-technical")) {
  console.error(`✗ canonical skill not found: ${path.relative(root, path.join(sourceRoot, "dark-technical"))}`);
  process.exit(1);
}

let total = 0;
for (const skill of skills) {
  const source = path.join(sourceRoot, skill);
  const files = collect(source).filter(mirrored);
  total += files.length;

  const header = fs.readFileSync(path.join(source, "SKILL.md"), "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const name = header && header[1].match(/^name:\s*(.+)$/m);
  if (!name || name[1].trim() !== skill || !/^description:\s*\S/m.test(header[1])) {
    console.error(`✗ ${skill}/SKILL.md needs front matter with "name: ${skill}" and a description`);
    failures += 1;
  }

  for (const targetRoot of targetRoots) {
    const target = path.join(targetRoot, skill);
    for (const relative of files) {
      const from = path.join(source, relative);
      const to = path.join(target, relative);
      const content = fs.readFileSync(from, "utf8");
      if (check) {
        if (!fs.existsSync(to)) {
          console.error(`✗ missing ${path.relative(root, to)}`);
          failures += 1;
        } else if (normalize(fs.readFileSync(to, "utf8")) !== normalize(content)) {
          console.error(`✗ stale ${path.relative(root, to)}`);
          failures += 1;
        }
      } else {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to, content);
        written += 1;
      }
    }

    for (const extra of collect(target).filter(mirrored).filter((file) => !files.includes(file))) {
      if (check) {
        console.error(`✗ unexpected ${path.relative(root, path.join(target, extra))}`);
        failures += 1;
      } else {
        fs.rmSync(path.join(target, extra));
      }
    }
  }
}

// A mirrored skill whose canonical folder is gone must not linger.
for (const targetRoot of targetRoots) {
  for (const stale of skillNames(targetRoot).filter((skill) => !skills.includes(skill))) {
    if (check) {
      console.error(`✗ unexpected skill ${path.relative(root, path.join(targetRoot, stale))}`);
      failures += 1;
    } else {
      fs.rmSync(path.join(targetRoot, stale), { recursive: true });
    }
  }
}

if (check) {
  if (failures) {
    console.error(`\n${failures} skill mirror(s) are out of date. Run: npm run sync:skills`);
    process.exit(1);
  }
  console.log(`✓ Skill mirrors are in sync (${skills.length} skills, ${total} files × ${targetRoots.length} targets).`);
} else if (failures) {
  process.exit(1);
} else {
  console.log(`✓ Synced ${skills.length} skills, ${total} files, to ${targetRoots.length} targets (${written} files written).`);
}
