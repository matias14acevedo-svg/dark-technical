#!/usr/bin/env node
// Deterministically rebuilds the SVG showcases and brand assets.
import fs from "node:fs";
import path from "node:path";
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";
import { wrapText } from "../src/svg/utils.js";
import { embedFonts } from "../src/generator/fonts.js";

const root = path.resolve(".");
const check = process.argv.includes("--check");
let failures = 0;
let written = 0;

// Generated showcase SVGs are often consumed as <img>, where external font
// files cannot load. Embed the Latin 600 cut so display headings stay branded.
const displayFont = fs
  .readFileSync(path.join(root, "assets", "fonts", "chakra-petch", "chakra-petch-600-latin.woff2"))
  .toString("base64");
const displayFontFace = `@font-face{font-family:"Chakra Petch";font-style:normal;font-weight:600;font-display:swap;src:url(data:font/woff2;base64,${displayFont}) format("woff2")}`;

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

const grid = (width, height, step = 64, opacity = 0.045) => {
  const lines = [];
  for (let x = step; x < width; x += step) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${theme.line}" stroke-width="1" opacity="${opacity}"/>`);
  for (let y = step; y < height; y += step) lines.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${theme.line}" stroke-width="1" opacity="${opacity}"/>`);
  return `<g>${lines.join("")}</g>`;
};

const posterHeader = (title, description, {
  eyebrow = "GREENSYSTEMS / VISUAL SYSTEM",
  x = 72,
  y = 66,
  titleSize = 36,
} = {}) => `
  ${C.eyebrow(x, y, eyebrow)}
  ${C.heading(x, y + 50, title, { size: titleSize, face: "display" })}
  ${C.text(x, y + 82, description, { size: 14, fill: theme.textMuted })}
`;

const posterFooter = (width, height, label = "DESIGN SYSTEM") =>
  C.text(72, height - 40, `GREENSYSTEMS / ${label}`, {
    size: 10,
    fill: theme.textMuted,
    family: "var(--dt-font-mono)",
    "letter-spacing": "0.12em",
  }) +
  C.text(width - 72, height - 40, "01 / GREENSYSTEMS", {
    size: 10,
    fill: theme.textMuted,
    family: "var(--dt-font-mono)",
    anchor: "end",
    "letter-spacing": "0.12em",
  });

// `fonts` embeds extra bundled faces. Local-only faces are never embedded here.
const page = (content, { width, height, title, description, background = theme.canvas, fonts = [] }) =>
  C.svg(`${background === "transparent" ? "" : grid(width, height)}${content}`, {
    width,
    height,
    title,
    description,
    background,
    fontFace: displayFontFace + embedFonts(fonts.filter((id) => C.getFont(id)?.bundled)).css,
  });

// --------------------------------------------------------------- library/icons
{
  const width = 1600;
  const columns = 10;
  const tileWidth = 130;
  const tileHeight = 84;
  const gapX = 8;
  const gapY = 8;
  const startX = (width - (columns * tileWidth + (columns - 1) * gapX)) / 2;
  const startY = 210;
  const height = startY + Math.ceil(C.iconCount / columns) * (tileHeight + gapY) + 106;
  const elements = C.iconNames.map((name, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = startX + column * (tileWidth + gapX);
    const y = startY + row * (tileHeight + gapY);
    const label = name.length > 17 ? `${name.slice(0, 16)}…` : name;
    return `<g><rect x="${x}" y="${y}" width="${tileWidth}" height="${tileHeight}" rx="8" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>${C.icon(name, { x: x + 14, y: y + 12, size: 26 })}${C.text(x + 8, y + 70, label, { size: 7.5, fill: theme.textMuted, family: "var(--dt-font-mono)" })}</g>`;
  }).join("");
  const content = `
    ${posterHeader(`${C.iconCount} technical icons`, "A single outline family on a 24 × 24 grid. Every icon carries one restrained lime accent.", { eyebrow: "GREENSYSTEMS / ICONOGRAPHY" })}
    ${C.text(1528, 116, "24 × 24 / 1.6 PX", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "NONCOMMERCIAL LICENCE", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${elements}
    ${posterFooter(width, height, "ICON SYSTEM")}
  `;
  emit("examples/library-icons.svg", page(content, {
    width,
    height,
    title: "GreenSystems icon library",
    description: `${C.iconCount} outline icons for technical diagrams`,
  }));
}

// -------------------------------------------------------- library/illustrations
{
  const width = 1600;
  const columns = 8;
  const tileWidth = 178;
  const tileHeight = 160;
  const gap = 10;
  const startX = (width - (columns * tileWidth + (columns - 1) * gap)) / 2;
  let y = 196;
  const parts = [];
  for (const category of C.illustrationCategories) {
    const names = C.illustrationsIn(category.id);
    parts.push(C.text(startX, y + 18, category.label.toUpperCase(), { size: 11, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.14em" }));
    y += 34;
    names.forEach((name, index) => {
      const x = startX + (index % columns) * (tileWidth + gap);
      const top = y + Math.floor(index / columns) * (tileHeight + gap);
      const sample = { gpu: "RTX 4090", "gpu-dual": "RX 7900", cpu: "CORE i9", "cpu-square": "RYZEN 9", ssd: "1 TB", "wall-jack": "A-12", rj45: "CAT6", "office-suite": "365", "router-wedge": "GEN 3", "dish-cable": "15 m", "phone-wifi": "OFICINA", database: "SQL", "code-file": "PY", "mp3-file": "MP3", "mp4-file": "MP4" }[name] || null;
      parts.push(`<g><rect x="${x}" y="${top}" width="${tileWidth}" height="${tileHeight}" rx="8" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>${C.illustration(name, x + 18, top + 16, tileWidth - 36, tileHeight - 52, { text: sample })}${C.text(x + 14, top + tileHeight - 14, name, { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)" })}</g>`);
    });
    y += Math.ceil(names.length / columns) * (tileHeight + gap) + 18;
  }
  const height = y + 70;
  const content = `
    ${posterHeader(`${C.illustrationNames.length} line illustrations`, "Hardware, networks, servers and code, energy, security, people, media, tools and vehicles, office apps and app icons. White outline, silver detail and one lime accent; the make, model or app name goes in the text.", { eyebrow: "GREENSYSTEMS / ILLUSTRATIONS" })}
    ${parts.join("")}
    ${posterFooter(width, height, "ILLUSTRATIONS")}
  `;
  emit("examples/library-illustrations.svg", page(content, {
    width,
    height,
    title: "GreenSystems illustrations",
    description: `${C.illustrationNames.length} line illustrations of hardware, networks, servers, data and code, buildings, energy, security, people, photos, video and music, tools and vehicles, office apps and app icons`,
  }));
}

// --------------------------------------------------------- library/arrowheads
{
  const width = 1600;
  const height = 1300;
  const headWidth = 226;
  const headHeight = 146;
  const headGapX = 12;
  const headGapY = 12;
  const headStartX = 92;
  const headStartY = 210;
  const familyOrder = ["direction", "structure", "cardinality"];
  const sortedHeads = [...C.arrowheadCatalog].sort((a, b) => familyOrder.indexOf(a.family) - familyOrder.indexOf(b.family));
  const headCards = sortedHeads.map((head, index) => {
    const column = index % 6;
    const row = Math.floor(index / 6);
    const x = headStartX + column * (headWidth + headGapX);
    const y = headStartY + row * (headHeight + headGapY);
    return `<g>
      <rect x="${x}" y="${y}" width="${headWidth}" height="${headHeight}" rx="10" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>
      ${C.text(x + 16, y + 26, head.label, { size: 13, weight: 600 })}
      ${C.text(x + headWidth - 16, y + 26, head.family.toUpperCase(), { size: 7, fill: theme.line, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
      ${C.text(x + 16, y + 43, head.meaning.toUpperCase(), { size: 8.5, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.08em" })}
      ${C.connector([[x + 24, y + 78], [x + headWidth - 24, y + 78]], { color: theme.lineStrong, width: 1.8, arrow: head.id })}
      ${C.text(x + 16, y + 104, `arrow: "${head.id}"`, { size: 8, fill: theme.lineStrong, family: "var(--dt-font-mono)" })}
      ${C.textBlock(x + 16, y + 121, wrapText(head.usage, { maxChars: 44, maxLines: 2 }), { size: 8.5, fill: theme.lineStrong, weight: 400, anchor: "start", lineHeight: 12 })}
    </g>`;
  }).join("");

  const placementWidth = 440;
  const placementHeight = 130;
  const placementGapX = 20;
  const placementStartX = 120;
  const placementStartY = 736;
  const placements = [
    { label: "Start", note: "Inbound dependency", options: { arrow: { shape: "triangle", at: "start" } } },
    { label: "End", note: "Default hand-off", options: { arrow: { shape: "triangle", at: "end" } } },
    { label: "Both", note: "Bidirectional link", options: { arrow: { shape: "triangle", at: "both" } } },
  ];
  const placementCards = placements.map((placement, index) => {
    const x = placementStartX + index * (placementWidth + placementGapX);
    const y = placementStartY;
    return `<g>
      <rect x="${x}" y="${y}" width="${placementWidth}" height="${placementHeight}" rx="10" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>
      ${C.text(x + 18, y + 28, placement.label, { size: 14, weight: 600 })}
      ${C.text(x + placementWidth - 18, y + 28, placement.note, { size: 8, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end" })}
      ${C.connector([[x + 30, y + 82], [x + placementWidth - 30, y + 82]], { color: theme.accent, width: 2, ...placement.options })}
      ${C.text(x + 18, y + 116, `arrow: { shape: "triangle", at: "${placement.label.toLowerCase()}" }`, { size: 8, fill: theme.textMuted, family: "var(--dt-font-mono)" })}
    </g>`;
  }).join("");

  const motionWidth = 440;
  const motionHeight = 130;
  const motionGapX = 20;
  const motionGapY = 16;
  const motionStartX = 120;
  const motionStartY = 926;
  const motionCards = C.connectorMotions.map((motion, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const x = motionStartX + column * (motionWidth + motionGapX);
    const y = motionStartY + row * (motionHeight + motionGapY);
    const lineY = y + 82;
    const points = [[x + 30, lineY], [x + motionWidth / 2, lineY], [x + motionWidth - 30, lineY]];
    const color = ["flow", "node", "pulse", "travel"].includes(motion.id) ? theme.accent : theme.lineStrong;
    const guide = motion.id === "draw"
      ? `<line x1="${x + 30}" y1="${lineY}" x2="${x + motionWidth - 30}" y2="${lineY}" stroke="${theme.lineStrong}" stroke-width="1.4" opacity="0.18"/>`
      : "";
    return `<g>
      <rect x="${x}" y="${y}" width="${motionWidth}" height="${motionHeight}" rx="10" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>
      ${C.text(x + 18, y + 28, motion.label, { size: 14, weight: 600 })}
      ${C.text(x + motionWidth - 18, y + 28, `animate: "${motion.id}"`, { size: 8, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end" })}
      ${C.text(x + 18, y + 46, motion.meaning, { size: 9, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.08em" })}
      ${guide}
      ${C.connector(points, { color, width: 2, animate: motion.id })}
      ${C.text(x + 18, y + 116, motion.usage, { size: 8.5, fill: theme.textMuted })}
    </g>`;
  }).join("");

  const content = `
    ${posterHeader("Connector grammar", "Eighteen arrowheads in three families, three placements and six opt-in motions. Shape carries meaning; motion carries timing.", { eyebrow: "GREENSYSTEMS / CONNECTORS" })}
    ${C.text(1528, 116, "18 HEADS / 3 PLACEMENTS / 6 MOTIONS", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "MOTION IS OPT-IN", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.eyebrow(90, 190, "01 / ARROWHEADS")}
    ${headCards}
    ${C.eyebrow(120, 716, "02 / PLACEMENT")}
    ${placementCards}
    ${C.eyebrow(120, 906, "03 / MOTION")}
    ${motionCards}
    ${posterFooter(width, height, "CONNECTOR SYSTEM")}
  `;
  emit("examples/library-arrowheads.svg", page(content, {
    width,
    height,
    title: "GreenSystems connector arrowheads",
    description: "Eighteen arrowhead shapes, three placements and six motion variants for technical diagrams",
  }));
}

// ----------------------------------------------------------- library/er
{
  const width = 1600;
  const height = 1080;
  const customer = C.entity(100, 240, 340, 190, "CUSTOMER", {
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "email", type: "text" },
      { name: "name", type: "text" },
      { name: "created_at", type: "timestamp" },
    ],
  });
  const order = C.entity(620, 240, 340, 190, "ORDER", {
    accent: true,
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "customer_id", type: "uuid", key: "FK" },
      { name: "status", type: "text" },
      { name: "total", type: "decimal" },
      { name: "placed_at", type: "timestamp" },
    ],
  });
  const address = C.entity(1140, 240, 340, 190, "ADDRESS", {
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "customer_id", type: "uuid", key: "FK" },
      { name: "line1", type: "text" },
      { name: "city", type: "text" },
      { name: "country", type: "text" },
    ],
  });
  const orderItem = C.entity(620, 600, 340, 190, "ORDER_ITEM", {
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "order_id", type: "uuid", key: "FK" },
      { name: "product_id", type: "uuid", key: "FK" },
      { name: "quantity", type: "int" },
      { name: "unit_price", type: "decimal" },
    ],
  });
  const product = C.entity(1140, 600, 340, 190, "PRODUCT", {
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "sku", type: "text" },
      { name: "name", type: "text" },
      { name: "price", type: "decimal" },
      { name: "active", type: "bool" },
    ],
  });
  const content = `
    ${posterHeader("Entity relationships", "Cardinality is a grammar: one bar, many feet, optional circles. Fields are illustrative.", { eyebrow: "GREENSYSTEMS / DATA MODEL" })}
    ${C.text(1528, 116, "5 ENTITIES / 5 RELATIONSHIPS", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "CARDINALITY IS GRAMMAR", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.connector([[440, 335], [620, 335]], { color: theme.lineStrong, label: "places", labelPosition: { x: 530, y: 327, anchor: "middle" }, arrow: { start: "bar", end: "crowfoot" } })}
    ${C.connector([[960, 335], [1140, 335]], { color: theme.lineStrong, label: "ships to", labelPosition: { x: 1050, y: 327, anchor: "middle" }, arrow: { start: "bar", end: "circle" } })}
    ${C.connector([[270, 240], [270, 205], [1310, 205], [1310, 240]], { color: theme.lineStrong, label: "has", labelPosition: { x: 790, y: 197, anchor: "middle" }, arrow: { start: "bar", end: "crowfoot" } })}
    ${C.connector([[790, 430], [790, 600]], { color: theme.lineStrong, label: "contains", labelPosition: { x: 800, y: 520, anchor: "start" }, arrow: { start: "bar", end: "crowfoot" } })}
    ${C.connector([[1140, 695], [960, 695]], { color: theme.lineStrong, label: "appears in", labelPosition: { x: 1050, y: 687, anchor: "middle" }, arrow: { start: "bar", end: "crowfoot" } })}
    ${customer}
    ${order}
    ${address}
    ${orderItem}
    ${product}
    ${C.eyebrow(100, 860, "CARDINALITY")}
    ${C.legendItem(100, 900, { label: "ONE", arrow: { shape: "bar", at: "end" }, width: 54 })}
    ${C.legendItem(480, 900, { label: "MANY", arrow: { shape: "crowfoot", at: "end" }, width: 54 })}
    ${C.legendItem(860, 900, { label: "ZERO / OPTIONAL", arrow: { shape: "circle", at: "end" }, width: 54 })}
    ${C.legendItem(1240, 900, { label: "COMPOSITION", arrow: { shape: "diamond", at: "end" }, width: 54 })}
    ${C.text(100, 955, "PK = primary key · FK = foreign key. Fields and relationships are illustrative.", { size: 10, fill: theme.textMuted })}
    ${C.text(100, 980, "Read each relationship from the entity nearest the bar (one) to the entity nearest the crow's foot (many).", { size: 10, fill: theme.textMuted })}
    ${C.text(1500, 955, "ILLUSTRATIVE SCHEMA · REPLACE WITH VERIFIED DATA", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.06em" })}
    ${posterFooter(width, height, "ER / CARDINALITY")}
  `;
  emit("examples/library-er.svg", page(content, {
    width,
    height,
    title: "GreenSystems entity relationship diagram",
    description: "Entity relationship diagram with one-to-many cardinality, optional addresses and primary and foreign keys",
  }));
}

// ----------------------------------------------------------- library/organigram
{
  const width = 1200;
  const height = 780;
  const leader = C.personCard(480, 190, {
    name: "Alex Morgan",
    role: "Chief Technology Officer",
    width: 240,
    height: 92,
    accent: true,
    icon: "user",
    status: "active",
  });
  const cards = [
    { x: 70, name: "Engineering", owner: "Director · Platform", members: "12 MEMBERS", icon: "code" },
    { x: 470, name: "Data & AI", owner: "Director · Analytics", members: "8 MEMBERS", icon: "database" },
    { x: 870, name: "Infrastructure", owner: "Director · Operations", members: "6 MEMBERS", icon: "server", accent: true },
  ].map((card) => C.teamCard(card.x, 420, { ...card, width: 260, height: 132 }));
  const content = `
    ${posterHeader("Organization", "A clear reporting structure with compact, legible team cards.", { titleSize: 34 })}
    ${C.text(1128, 120, "ORG / 03 TEAMS", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.hierarchyConnector(600, 282, [200, 600, 1000], 420, { color: theme.lineStrong })}
    ${leader}
    ${cards.join("")}
    ${C.text(600, 600, "REPORTING LINES ARE STRUCTURAL AND ORTHOGONAL", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "middle", "letter-spacing": "0.1em" })}
    ${C.text(600, 618, "Sample roles and names are placeholders.", { size: 11, fill: theme.textMuted, anchor: "middle" })}
    ${posterFooter(width, height, "ORG CHART COMPONENTS")}
  `;
  emit("examples/library-organigram.svg", page(content, {
    width,
    height,
    title: "Reusable org chart components",
    description: "Person cards, team cards and hierarchy connectors",
  }));
}

// ----------------------------------------------------------- library/organigram-motion
{
  const width = 1600;
  const height = 900;
  const centers = [330, 800, 1270];
  const teams = [
    { name: "Operations", owner: "Operations Lead", members: "2 TEAMS", icon: "briefcase", leaves: ["Logistics", "Support"] },
    { name: "Technology", owner: "Technology Lead", members: "2 TEAMS", icon: "code", accent: true, leaves: ["Platform", "Product"] },
    { name: "Finance", owner: "Finance Lead", members: "2 TEAMS", icon: "chart-pie", leaves: ["Accounting", "Planning"] },
  ];
  // Timeline in seconds: each level appears, then its reporting lines draw.
  const leader = C.reveal(C.personCard(640, 180, {
    name: "Chief Executive", role: "Executive office", width: 320, height: 100, accent: true, icon: "user", status: "active",
  }), { delay: 0.2 });
  const trunk = C.hierarchyConnector(800, 280, centers, 390, { color: theme.lineStrong, animate: "draw", delay: 0.7, duration: 0.9 });
  const teamCards = teams.map((team, index) => C.reveal(C.teamCard(centers[index] - 170, 390, {
    name: team.name, owner: team.owner, members: team.members, icon: team.icon, accent: team.accent, width: 340, height: 132,
  }), { delay: 1.5, order: index })).join("");
  const branches = teams.map((team, index) => C.hierarchyConnector(centers[index], 522, [centers[index] - 90, centers[index] + 90], 620, {
    color: team.accent ? theme.accent : theme.line, animate: "draw", delay: 2.2, duration: 0.7,
  })).join("");
  const leaves = teams.map((team, index) => team.leaves.map((label, leaf) => C.reveal(
    C.rect(centers[index] - 170 + leaf * 180, 620, 160, 56, label, { labelSize: 12, accent: Boolean(team.accent) && leaf === 0 }),
    { delay: 2.8, order: index * 2 + leaf, step: 0.08 },
  )).join("")).join("");
  const steps = [
    ["0.2 s", "REVEAL", "Leader"],
    ["0.7 s", "DRAW", "Reporting lines"],
    ["1.5 s", "REVEAL", "Departments"],
    ["2.2 s", "DRAW", "Team lines"],
    ["2.8 s", "REVEAL", "Teams"],
  ].map(([time, motion, label], index) => {
    const x = 160 + index * 264;
    return `${C.text(x, 760, time, { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.1em" })}${C.text(x + 52, 760, motion, { size: 10, fill: theme.text, family: "var(--dt-font-mono)", "letter-spacing": "0.1em" })}${C.text(x, 778, label, { size: 11, fill: theme.textMuted })}`;
  }).join("");
  const content = `
    ${posterHeader("Organization, in motion", "The structure builds in reading order, once, then holds. Sample roles are placeholders.", { eyebrow: "GREENSYSTEMS / ORGANIZATION / MOTION" })}
    ${C.text(1528, 116, "REVEAL + DRAW / 3.8 S", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "PLAYS ONCE, THEN HOLDS", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${trunk}
    ${branches}
    ${leader}
    ${teamCards}
    ${leaves}
    ${C.eyebrow(160, 728, "TIMELINE")}
    ${steps}
    ${C.text(1440, 728, "MOTION STOPS UNDER REDUCED-MOTION PREFERENCES", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${posterFooter(width, height, "ORG CHART / MOTION")}
  `;
  emit("examples/library-organigram-motion.svg", page(content, {
    width,
    height,
    title: "Animated organization chart",
    description: "Three-department hierarchy that reveals each level and draws its reporting lines in order, with placeholder roles",
  }));
}

// ------------------------------------------------------------ library/flowchart
{
  const width = 1200;
  const height = 780;
  const content = `
    ${posterHeader("Request flow", "Swimlanes, actions, a decision and an explicit correction loop.", { titleSize: 34 })}
    ${C.text(1128, 120, "FLOW / 02 LANES", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.swimlane(60, 180, 1080, 200, "REQUESTER", { icon: "user" })}
    ${C.swimlane(60, 420, 1080, 230, "SERVICE TEAM", { icon: "team" })}
    ${C.terminator(180, 280, "Start", { radius: 34, icon: "start" })}
    ${C.processStep(300, 228, "Submit request", { subtitle: "Portal / API", icon: "file-text", width: 220, height: 104, number: 1 })}
    ${C.processStep(820, 228, "Request info", { subtitle: "Clarification", icon: "prompt", width: 220, height: 104, number: 3 })}
    ${C.decisionNode(650, 280, "Valid?", { width: 150, height: 92 })}
    ${C.processStep(300, 472, "Triage request", { subtitle: "Classify severity", icon: "search", width: 220, height: 104, number: 2 })}
    ${C.processStep(820, 472, "Resolve", { subtitle: "Apply playbook", icon: "check", width: 220, height: 104, accent: true, number: 4 })}
    ${C.terminator(1060, 524, "Done", { radius: 30, icon: "flag" })}
    ${C.connector([[214, 280], [300, 280]], { color: theme.accent, width: 2 })}
    ${C.connector([[520, 280], [575, 280]], { color: theme.accent, width: 2 })}
    ${C.connector([[725, 280], [820, 280]], { color: theme.accent, width: 2, label: "YES" })}
    ${C.connector([[650, 326], [650, 420], [410, 420], [410, 472]], { color: theme.lineStrong, label: "NO / CLARIFY" })}
    ${C.connector([[410, 576], [410, 640], [930, 640], [930, 576]], { color: theme.lineStrong, dash: "5 5", label: "SUPPLEMENTARY INFORMATION" })}
    ${C.connector([[1040, 524], [1060, 524]], { color: theme.accent, width: 2 })}
    ${C.text(600, 700, "Decision branches are labelled; the correction route is dashed.", { size: 11, fill: theme.textMuted, anchor: "middle" })}
    ${posterFooter(width, height, "FLOWCHART COMPONENTS")}
  `;
  emit("examples/library-flowchart.svg", page(content, {
    width,
    height,
    title: "Reusable flowchart components",
    description: "Swimlanes, decisions, process steps and terminators",
  }));
}

// --------------------------------------------------------- library/architecture
{
  const width = 1280;
  const height = 800;
  const content = `
    ${posterHeader("Platform architecture", "Three boundaries, explicit interfaces and a restrained accent for the critical path.", { titleSize: 34 })}
    ${C.text(1208, 120, "SYSTEM / CLOUD", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.architectureBoundary(60, 190, 1160, 150, "EXPERIENCE", { icon: "monitor" })}
    ${C.architectureBoundary(60, 390, 1160, 160, "APPLICATION SERVICES", { icon: "box", accent: true })}
    ${C.architectureBoundary(60, 600, 1160, 140, "DATA & OPERATIONS", { icon: "database" })}
    ${C.serviceNode(100, 235, { name: "Web client", technology: "React · SSR", icon: "globe", width: 230, height: 78, status: "active" })}
    ${C.serviceNode(380, 235, { name: "Mobile client", technology: "iOS · Android", icon: "smartphone", width: 230, height: 78, status: "active" })}
    ${C.serviceNode(660, 235, { name: "Admin console", technology: "Internal", icon: "monitor", width: 230, height: 78 })}
    ${C.serviceNode(960, 235, { name: "API gateway", technology: "HTTPS · REST", kind: "gateway", icon: "network", width: 220, height: 78, accent: true })}
    ${C.serviceNode(100, 438, { name: "Identity", technology: "OIDC", kind: "auth", icon: "shield", width: 210, height: 78 })}
    ${C.serviceNode(360, 438, { name: "Core service", technology: "Node.js", icon: "box", width: 250, height: 78, accent: true })}
    ${C.serviceNode(660, 438, { name: "Event queue", technology: "Kafka", kind: "queue", icon: "workflow", width: 220, height: 78 })}
    ${C.serviceNode(930, 438, { name: "Observability", technology: "Traces · Logs", kind: "monitoring", icon: "activity", width: 230, height: 78 })}
    ${C.dataStore(100, 642, { name: "Operational DB", technology: "PostgreSQL", width: 250, height: 84 })}
    ${C.dataStore(400, 642, { name: "Object storage", technology: "S3-compatible", width: 250, height: 84 })}
    ${C.dataStore(700, 642, { name: "Analytics", technology: "Warehouse", width: 230, height: 84 })}
    ${C.connector([[330, 274], [380, 274]], { color: theme.accent, width: 2 })}
    ${C.connector([[610, 274], [660, 274]], { color: theme.accent, width: 2 })}
    ${C.connector([[890, 274], [960, 274]], { color: theme.accent, width: 2, label: "TLS" })}
    ${C.connector([[1070, 313], [1070, 360], [485, 360], [485, 438]], { color: theme.accent, width: 2, label: "ROUTE" })}
    ${C.connector([[1100, 313], [1100, 350], [965, 350], [965, 438]], { color: theme.lineStrong, dash: "5 5" })}
    ${C.connector([[310, 477], [360, 477]], { color: theme.lineStrong, label: "TOKEN" })}
    ${C.connector([[610, 477], [660, 477]], { color: theme.accent, width: 2, label: "EMIT" })}
    ${C.connector([[770, 477], [930, 477]], { color: theme.lineStrong, label: "EVENTS" })}
    ${C.connector([[485, 516], [485, 560], [225, 560], [225, 642]], { color: theme.accent, width: 2, label: "SQL" })}
    ${C.connector([[485, 516], [485, 580], [525, 580], [525, 642]], { color: theme.lineStrong, label: "OBJECTS" })}
    ${C.connector([[880, 477], [880, 600], [815, 600], [815, 642]], { color: theme.lineStrong, dashed: true })}
    ${C.legend(72, 760, [
      { label: "PRIMARY PATH", color: theme.accent },
      { label: "SUPPORTING LINK", color: theme.lineStrong },
      { label: "ASYNC / INDIRECT", color: theme.line, dash: "5 5" },
    ], { gap: 28 })}
    ${C.text(1208, 760, "EXTERNAL SYSTEM: NONE IN SCOPE", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
  `;
  emit("examples/library-architecture.svg", page(content, {
    width,
    height,
    title: "Reusable architecture components",
    description: "Service nodes, data stores, boundaries and labelled interfaces",
  }));
}

// ------------------------------------------------------------- library/dashboard
{
  const width = 1280;
  const height = 800;
  const traffic = [18, 22, 19, 26, 30, 28, 35, 31, 38, 42, 39, 48, 52, 49, 56, 61, 58, 66, 63, 70, 74, 71, 78, 82];
  const content = `
    ${posterHeader("Service health", "Illustrative operational metrics, a 24-hour trend and service states.", { titleSize: 34 })}
    ${C.text(1208, 120, "DASHBOARD / SAMPLE DATA", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.metricCard(60, 190, { label: "Requests / min", value: "24.8", unit: "K", delta: "8.4% vs prior", trend: "up", icon: "activity", width: 280, height: 116, accent: true })}
    ${C.metricCard(360, 190, { label: "P95 latency", value: "142", unit: "ms", delta: "12 ms", trend: "up", icon: "clock", width: 280, height: 116 })}
    ${C.metricCard(660, 190, { label: "Error rate", value: "0.24", unit: "%", delta: "0.02 pp", trend: "down", icon: "alert-triangle", width: 280, height: 116 })}
    ${C.metricCard(960, 190, { label: "Availability", value: "99.95", unit: "%", delta: "Within SLO", trend: "neutral", icon: "shield", width: 260, height: 116 })}
    ${C.dashboardPanel(60, 350, 800, 360, "TRAFFIC · 24 HOURS", { icon: "chart-line" })}
    ${C.lineChart(84, 410, 750, 230, [traffic, traffic.map((value) => Math.round(value * 0.72 + 8))], {
      labels: ["00", "04", "08", "12", "16", "20", "24"],
      colors: [theme.accent, theme.lineStrong],
      area: false,
    })}
    ${C.legend(84, 688, [{ label: "REQUESTS", color: theme.accent }, { label: "BASELINE", color: theme.lineStrong }], { gap: 24 })}
    ${C.dashboardPanel(890, 350, 330, 360, "SERVICE HEALTH", { icon: "shield" })}
    ${C.statusBadge(914, 412, "API", { status: "healthy", icon: "network" })}
    ${C.statusBadge(914, 448, "Database", { status: "healthy", icon: "database" })}
    ${C.statusBadge(914, 484, "Queue", { status: "warning", icon: "workflow" })}
    ${C.statusBadge(914, 520, "Auth", { status: "healthy", icon: "shield" })}
    ${C.progressBar(914, 580, 280, 74, { label: "CAPACITY", color: theme.accent })}
    ${C.progressBar(914, 628, 280, 42, { label: "QUEUE DEPTH", color: theme.warning })}
    ${C.text(1208, 750, "SAMPLE VALUES · NOT PRODUCTION TELEMETRY", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end" })}
    ${posterFooter(width, height, "DASHBOARD COMPONENTS")}
  `;
  emit("examples/library-dashboard.svg", page(content, {
    width,
    height,
    title: "Reusable dashboard components",
    description: "KPI cards, status badges, progress bars, legends and line charts",
  }));
}

// ---------------------------------------------------------------- library/charts
{
  const width = 1600;
  const height = 1040;
  let seed = 17;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const samples = Array.from({ length: 180 }, () => 340 + (random() + random() + random() + random() - 2) * 18);
  const content = `
    ${posterHeader("Statistical charts", "Accurate axes, readable scales and restrained emphasis for technical storytelling.", { titleSize: 38 })}
    ${C.text(1528, 120, "CHARTS / SAMPLE DATA", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.dashboardPanel(64, 200, 736, 360, "DISTRIBUTION · RESPONSE TIME", { icon: "histogram" })}
    ${C.histogram(92, 254, samples, { width: 680, height: 258, bins: 14, curve: true, title: null })}
    ${C.text(96, 542, "180 samples · mean 340 ms · normal overlay", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)" })}
    ${C.dashboardPanel(816, 200, 720, 360, "NORMAL DISTRIBUTION · SIGMA BANDS", { icon: "sigma" })}
    ${C.distributionChart(844, 254, { width: 660, height: 258, mean: 0, stdDev: 1 })}
    ${C.dashboardPanel(64, 592, 736, 360, "CATEGORY MIX · REQUESTS", { icon: "chart-bar" })}
    ${C.barChart(92, 650, [42, 68, 55, 89, 74, 61], { width: 680, height: 240, labels: ["AUTH", "CORE", "QUEUE", "DATA", "EDGE", "JOBS"], showValues: true })}
    ${C.legend(96, 920, [{ label: "CURRENT PERIOD", color: theme.accent }, { label: "PREVIOUS", color: theme.lineStrong }], { gap: 28 })}
    ${C.dashboardPanel(816, 592, 720, 360, "SERVICE SPLIT", { icon: "chart-pie" })}
    ${C.donutChart(1000, 770, 96, [
      { value: 42, label: "Core" },
      { value: 24, label: "Data" },
      { value: 18, label: "Edge" },
      { value: 10, label: "Jobs" },
      { value: 6, label: "Other" },
    ], { thickness: 20, centerValue: "42%", centerLabel: "Core" })}
    ${C.legend(1150, 700, [
      { label: "CORE · 42%", color: theme.accent },
      { label: "DATA · 24%", color: theme.lineStrong },
      { label: "EDGE · 18%", color: theme.info },
      { label: "JOBS · 10%", color: theme.warning },
      { label: "OTHER · 6%", color: theme.danger },
    ], { direction: "vertical", gap: 28, swatch: "dot" })}
    ${C.text(1208, 900, "Percentages are illustrative.", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)" })}
    ${posterFooter(width, height, "STATISTICAL CHARTS")}
  `;
  emit("examples/library-charts.svg", page(content, {
    width,
    height,
    title: "GreenSystems statistical charts",
    description: "Histogram, normal distribution, bar chart, donut and legend components",
  }));
}

// ------------------------------------------------------------- library/shapes
{
  const width = 1600;
  const height = 1180;
  const cardWidth = 272;
  const cardHeight = 168;
  const gapX = 16;
  const gapY = 14;
  const startX = 88;
  const startY = 210;
  const cards = C.shapeCatalog.map((item, index) => {
    const x = startX + (index % 5) * (cardWidth + gapX);
    const y = startY + Math.floor(index / 5) * (cardHeight + gapY);
    const sample = item.id === "actor"
      ? C.shape("actor", x + 18, y + 14, 64, 76)
      : item.id === "bracket"
        ? C.shape("bracket", x + 22, y + 18, 10, 64, "3 ROWS")
        : C.shape(item.id, x + 18, y + 16, 160, 68, item.label, { size: 12 });
    return `<g>
      <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="10" fill="${theme.canvas}" stroke="${theme.surfaceRaised}" stroke-width="1"/>
      ${sample}
      ${C.text(x + cardWidth - 16, y + 26, item.id, { size: 8, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" })}
      ${C.text(x + cardWidth - 16, y + 40, item.family.toUpperCase(), { size: 7, fill: theme.line, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
      ${C.text(x + 18, y + 118, item.label, { size: 13, weight: 600 })}
      ${C.text(x + 18, y + 135, item.meaning.toUpperCase(), { size: 8.5, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.08em" })}
      ${C.text(x + 18, y + 152, item.usage, { size: 8.5, fill: theme.lineStrong })}
    </g>`;
  }).join("");

  const flowY = 1006;
  const flowHeight = 64;
  const stepWidth = 180;
  const stepGap = 60;
  const flowX = 110;
  const flowSteps = [
    ["stadium", "Request"],
    ["manual-input", "Fill form"],
    ["subprocess", "Validate"],
    ["document", "Approval record"],
    ["queue", "Notify"],
    ["stadium", "Done"],
  ];
  const flow = flowSteps.map(([id, label], index) => {
    const x = flowX + index * (stepWidth + stepGap);
    const link = index < flowSteps.length - 1
      ? C.connector([[x + stepWidth + 4, flowY + flowHeight / 2], [x + stepWidth + stepGap - 4, flowY + flowHeight / 2]], {
        color: index === 2 ? theme.accent : theme.lineStrong,
        width: index === 2 ? 2 : 1.6,
        arrow: index === 4 ? "double" : "triangle",
      })
      : "";
    return link + C.shape(id, x, flowY, stepWidth, flowHeight, label, { accent: index === flowSteps.length - 1 });
  }).join("");

  const content = `
    ${posterHeader("Shape catalogue", "Twenty shapes beyond the rectangle. Each one carries a fixed meaning, so a reader can decode a diagram without a legend.", { eyebrow: "GREENSYSTEMS / SHAPES" })}
    ${C.text(1528, 116, "20 SHAPES / 4 FAMILIES", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "ONE CALL: shape(id, x, y, w, h, label)", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.eyebrow(88, 190, "01 / CATALOGUE")}
    ${cards}
    ${C.eyebrow(88, 968, "02 / IN USE")}
    ${C.text(1512, 968, "ILLUSTRATIVE PROCESS", { size: 9, fill: theme.line, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${flow}
    ${posterFooter(width, height, "SHAPE SYSTEM")}
  `;
  emit("examples/library-shapes.svg", page(content, {
    width,
    height,
    title: "GreenSystems shape catalogue",
    description: "Twenty flow, system, annotation and people shapes for diagrams and org charts",
  }));
}

// ------------------------------------------------------------- library/tables
{
  const width = 1600;
  const height = 900;
  const content = `
    ${posterHeader("Tables", "Four tables for the facts a diagram cannot carry: comparisons, responsibilities, properties and people.", { eyebrow: "GREENSYSTEMS / TABLES" })}
    ${C.text(1528, 116, "MATRIX / RACI / KEY-VALUE / ROSTER", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "ILLUSTRATIVE DATA", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.eyebrow(88, 196, "01 / COMPARISON MATRIX")}
    ${C.matrixTable(88, 214, {
      width: 680,
      corner: "Capability",
      columns: ["Static", "Animated", "Generated"],
      highlight: 2,
      rows: [
        { label: "Org chart", cells: [true, true, true] },
        { label: "Entity relationship", cells: [true, false, true] },
        { label: "Terminal window", cells: [true, true, true] },
        { label: "Automatic layout", cells: [false, false, false] },
        { label: "Reduced-motion safe", cells: ["n/a", true, true] },
      ],
    })}
    ${C.eyebrow(832, 196, "02 / RACI MATRIX")}
    ${C.raciMatrix(832, 214, {
      width: 680,
      roles: ["Lead", "Design", "Platform", "Support"],
      legend: true,
      tasks: [
        { label: "Define the structure", assign: ["A", "R", "C", "I"] },
        { label: "Draw the org chart", assign: ["C", "A", "", "I"] },
        { label: "Publish the diagram", assign: ["I", "C", "A", "R"] },
        { label: "Keep roles current", assign: ["A", "", "I", "R"] },
        { label: "Answer questions", assign: ["I", "", "C", "A"] },
      ],
    })}
    ${C.eyebrow(88, 486, "03 / KEY-VALUE SHEET")}
    ${C.keyValueTable(88, 504, [
      ["Owner", "Platform team"],
      ["Runtime", "Node 18 or newer"],
      ["Output", "SVG and HTML"],
      ["Dependencies", "None"],
      ["Licence", "PolyForm NC"],
      { key: "Status", value: "Active", accent: true },
    ], { width: 420, title: "Service sheet" })}
    ${C.eyebrow(572, 486, "04 / ROSTER")}
    ${C.rosterTable(572, 504, [
      { name: "Ada Moreno", role: "Head of Platform", team: "Platform", location: "Santiago", status: "active", lead: true },
      { name: "Bruno Díaz", role: "Site reliability", team: "Platform", location: "Santiago", status: "active" },
      { name: "Carla Núñez", role: "Product designer", team: "Design", location: "Remote", status: "active" },
      { name: "Diego Peña", role: "Support analyst", team: "Support", location: "Concepción" },
      { name: "Elena Ríos", role: "Data analyst", team: "Data", location: "Remote", status: "active" },
    ], { width: 940, columns: ["role", "team", "location"] })}
    ${C.text(88, 772, "Dark Steel draws the dividers, Silver the secondary text, and lime marks only what matters: the recommended column, the accountable role, the active person.", { size: 11, fill: theme.lineStrong })}
    ${posterFooter(width, height, "TABLE SYSTEM")}
  `;
  emit("examples/library-tables.svg", page(content, {
    width,
    height,
    title: "GreenSystems tables",
    description: "Comparison matrix, RACI matrix, key-value sheet and people roster",
  }));
}

// ------------------------------------------------------------ library/windows
{
  const width = 1600;
  const height = 920;
  const macLines = [
    { banner: "GREENSYSTEMS" },
    { command: "npm run check" },
    "> greensystems@2.0.0 check",
    { text: "✓ tests, examples, icons and skills are in sync", tone: "accent" },
    { command: "npm run generate -- examples/org-chart-animated.json --svg" },
    { text: "Generado: dist/org-chart-animated.svg", tone: "strong" },
    { text: "# open the file in any browser", tone: "muted" },
  ];
  const winLines = [
    { command: "Get-ChildItem examples -Filter *.json | Measure-Object" },
    "Count    : 9",
    { command: "node tools/dt-generate.js examples/terminal-windows.json" },
    { text: "Generado: dist/terminal-windows.html", tone: "strong" },
    { command: "npm run fonts:preview" },
    { text: "✓ dist/typography-local.html", tone: "accent" },
  ];
  const macDuration = C.terminalDuration(700, 300, { lines: macLines, typing: true, fontSize: 13 });
  const app = C.windowContentBox(88, 554, 700, 270, { os: "windows" });
  const leadX = app.x + app.width / 2;
  const reports = [app.x + 130, leadX, app.x + app.width - 130];
  const orgContent = `
    ${C.hierarchyConnector(leadX, app.y + 76, reports, app.y + 138, { color: theme.lineStrong })}
    ${C.rect(leadX - 95, app.y + 24, 190, 52, "Head of Platform", { accent: true, icon: "crown", labelSize: 12 })}
    ${reports.map((cx, index) => C.rect(cx - 85, app.y + 138, 170, 48, ["Design", "Reliability", "Support"][index], { icon: ["sparkles", "server", "headset"][index], labelSize: 12 })).join("")}
    ${C.text(app.x + 20, app.y + app.height - 16, "ILLUSTRATIVE STRUCTURE", { size: 9, fill: theme.line, family: "var(--dt-font-mono)", "letter-spacing": "0.1em" })}
  `;
  const sheet = C.windowContentBox(812, 554, 700, 270, { os: "macos" });
  const sheetContent = `
    ${C.keyValueTable(sheet.x + 24, sheet.y + 24, [
      ["Chrome", "macOS or Windows"],
      ["Title face", "Sans, mono or tech"],
      ["Content", "Any GreenSystems markup"],
      { key: "Colours", value: "Main palette only", accent: true },
    ], { width: 330, title: "Window" })}
    ${C.heading(sheet.x + 390, sheet.y + 62, "NO TRAFFIC", { face: "tech", size: 30 })}
    ${C.heading(sheet.x + 390, sheet.y + 98, "LIGHTS", { face: "tech", size: 30, fill: theme.accent })}
    ${C.text(sheet.x + 390, sheet.y + 130, "Window buttons are drawn in grey.", { size: 11, fill: theme.lineStrong })}
    ${C.text(sheet.x + 390, sheet.y + 148, "Lime marks the active window.", { size: 11, fill: theme.lineStrong })}
    ${C.text(sheet.x + 390, sheet.y + 166, "No operating-system logos.", { size: 11, fill: theme.lineStrong })}
  `;
  const content = `
    ${posterHeader("Windows and terminals", "macOS and Windows chrome in the main palette. Terminals type their commands once and hold the final screen.", { eyebrow: "GREENSYSTEMS / WINDOWS" })}
    ${C.text(1528, 116, "MACOS + WINDOWS / TERMINAL + APP", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "TYPING IS OPT-IN", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.eyebrow(88, 196, "01 / TERMINAL, MACOS")}
    ${C.terminal(88, 214, 700, 300, { os: "macos", title: "zsh — greensystems", lines: macLines, typing: true, fontSize: 13 })}
    ${C.eyebrow(812, 196, "02 / TERMINAL, WINDOWS")}
    ${C.terminal(812, 214, 700, 300, { os: "windows", title: "Windows PowerShell", fontSize: 13, prompt: "PS C:\\dev>", lines: winLines, typing: true, delay: macDuration })}
    ${C.eyebrow(88, 536, "03 / APPLICATION WINDOW, WINDOWS")}
    ${C.windowFrame(88, 554, 700, 270, { os: "windows", title: "Org chart — Platform", icon: "org-chart", content: orgContent })}
    ${C.eyebrow(812, 536, "04 / APPLICATION WINDOW, MACOS")}
    ${C.windowFrame(812, 554, 700, 270, { os: "macos", title: "SERVICE SHEET", titleFace: "tech", content: sheetContent })}
    ${C.text(88, 850, "With reduced motion, or in a viewer without CSS animation, both terminals show their final screen.", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", "letter-spacing": "0.06em" })}
    ${posterFooter(width, height, "WINDOW SYSTEM")}
  `;
  emit("examples/library-windows.svg", page(content, {
    width,
    height,
    title: "GreenSystems windows and terminals",
    description: "macOS and Windows window frames with typing terminals and application content",
    fonts: ["lazenby-computer-smooth"],
  }));
}

// --------------------------------------------------------- library/typography
{
  const width = 1600;
  const height = 1266;
  const sample = "DIRECCIÓN TÉCNICA · SEÑAL 0123456789";
  const faces = [
    { role: "BRAND", font: C.getFont("greensystems"), family: "var(--dt-font-brand)", token: "--dt-font-brand", weight: 400, size: 40, sample: "GreenSystems · Señal 2026" },
    { role: "BRAND / OUTLINE", font: C.getFont("greensystems-outline"), family: "var(--dt-font-brand-outline)", token: "--dt-font-brand-outline", weight: 400, size: 40, sample: "GreenSystems · Señal 2026", fill: theme.accent },
    { role: "DISPLAY", font: C.getFont("chakra-petch"), family: "var(--dt-font-display)", token: "--dt-font-display", weight: 600, size: 44 },
    { role: "TECH", font: C.getFont("lazenby-computer-smooth"), family: "var(--dt-font-tech)", token: "--dt-font-tech", weight: 400, size: 46 },
    { role: "TECH / ALTERNATE", font: C.getFont("lazenby-computer-liquid"), family: C.fontStack("lazenby-computer-liquid"), token: 'fontStack("lazenby-computer-liquid")', weight: 400, size: 46 },
  ];
  const rows = faces.map((face, index) => {
    const y = 214 + index * 128;
    return `<g>
      <line x1="88" y1="${y}" x2="1512" y2="${y}" stroke="${theme.surfaceRaised}" stroke-width="1"/>
      ${C.eyebrow(88, y + 26, `0${index + 1} / ${face.role}`)}
      ${C.text(88, y + 86, face.sample || sample, { size: face.size, weight: face.weight, family: face.family, "letter-spacing": face.sample ? "0" : "0.04em", ...(face.fill ? { fill: face.fill } : {}) })}
      ${C.text(1512, y + 26, face.font.label.toUpperCase(), { size: 11, weight: 600, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
      ${C.text(1512, y + 44, `${face.font.license} · BUNDLED · Ñ Á É ✓`, { size: 9, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
      ${C.text(1512, y + 60, face.token, { size: 9, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" })}
      ${C.text(1512, y + 104, face.font.usage, { size: 10, fill: theme.lineStrong, anchor: "end" })}
    </g>`;
  }).join("");
  const systemY = 214 + faces.length * 128;
  const system = [
    ["SANS", "var(--dt-font-sans)", "Space Grotesk, Inter, Arial", "Section headings, cards and controls", 600],
    ["BODY", "var(--dt-font-body)", "Inter, Arial", "Labels, descriptions and reading text", 500],
    ["MONO", "var(--dt-font-mono)", "IBM Plex Mono, Consolas", "Metadata, code, terminals and eyebrows", 400],
  ].map(([role, family, stack, usage, weight], index) => {
    const x = 88 + index * 480;
    return `<g>
      ${C.eyebrow(x, systemY + 26, `0${index + faces.length + 1} / ${role}`)}
      ${C.text(x, systemY + 62, "Dirección técnica 0123", { size: 24, weight, family })}
      ${C.text(x, systemY + 84, stack, { size: 9, fill: theme.lineStrong, family: "var(--dt-font-mono)" })}
      ${C.text(x, systemY + 100, usage, { size: 10, fill: theme.lineStrong })}
    </g>`;
  }).join("");
  const local = C.fontCatalog.filter((font) => !font.bundled);
  const localY = systemY + 146;
  const localRows = local.map((font, index) => {
    const y = localY + 58 + index * 30;
    return `<g>
      ${index > 0 ? `<line x1="88" y1="${y - 19}" x2="1512" y2="${y - 19}" stroke="${theme.surfaceRaised}" stroke-width="1"/>` : ""}
      ${C.text(88, y, font.label, { size: 12, weight: 600 })}
      ${C.text(360, y, font.id, { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)" })}
      ${C.text(640, y, font.license, { size: 10, fill: theme.lineStrong })}
      ${C.text(1512, y, "NOT BUNDLED · NO Ñ Á É", { size: 9, fill: theme.line, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
    </g>`;
  }).join("");
  const content = `
    ${posterHeader("Typography", "Five bundled faces with full Spanish coverage (the logo's own letters first), three system stacks, and a local slot for fonts that cannot be redistributed.", { eyebrow: "GREENSYSTEMS / TYPE" })}
    ${C.text(1528, 116, "BRAND / DISPLAY / TECH / SANS / BODY / MONO", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "POLYFORM NC + OFL 1.1 + CC BY-SA 4.0", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${rows}
    <line x1="88" y1="${systemY}" x2="1512" y2="${systemY}" stroke="${theme.surfaceRaised}" stroke-width="1"/>
    ${system}
    <line x1="88" y1="${localY}" x2="1512" y2="${localY}" stroke="${theme.surfaceRaised}" stroke-width="1"/>
    ${C.eyebrow(88, localY + 26, `${String(faces.length + 4).padStart(2, "0")} / LOCAL FACES`)}
    ${C.text(1512, localY + 26, "assets/fonts/local/ — ignored by git, never embedded in committed files", { size: 9, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end" })}
    ${localRows}
    ${posterFooter(width, height, "TYPE SYSTEM")}
  `;
  emit("examples/library-typography.svg", page(content, {
    width,
    height,
    title: "GreenSystems typography",
    description: "Bundled brand, display and tech faces, system stacks and local-only faces",
    fonts: ["greensystems", "greensystems-outline", "lazenby-computer-smooth", "lazenby-computer-liquid"],
  }));
}

// ------------------------------------------------------------ library/palette
{
  const width = 1600;
  const height = 830;
  const swatchWidth = 170;
  const swatchGap = 12;
  const startX = 78;
  const swatches = C.palette.map((color, index) => {
    const x = startX + index * (swatchWidth + swatchGap);
    return `<g>
      <rect x="${x}" y="214" width="${swatchWidth}" height="150" rx="10" fill="${color.hex}" stroke="${theme.line}" stroke-width="1"/>
      ${C.text(x, 392, color.name, { size: 14, weight: 600 })}
      ${C.text(x, 412, color.hex, { size: 11, fill: theme.lineStrong, family: "var(--dt-font-mono)" })}
      ${C.text(x, 430, color.role, { size: 10, fill: theme.lineStrong })}
      ${C.text(x, 448, color.token, { size: 9, fill: theme.line, family: "var(--dt-font-mono)" })}
    </g>`;
  }).join("");
  const barX = startX;
  const barWidth = 8 * swatchWidth + 7 * swatchGap;
  const barY = 520;
  const shares = [
    { share: C.paletteDistribution.background, label: "BACKGROUND", fill: "#171A1C", stroke: theme.line },
    { share: C.paletteDistribution.neutral, label: "WHITE AND GREY", fill: "#C7CCCE", stroke: "#C7CCCE" },
    { share: C.paletteDistribution["dark-grey"], label: "DARK GREY", fill: "#252A2D", stroke: theme.line },
    { share: C.paletteDistribution.accent, label: "LIME", fill: "#B9F21D", stroke: "#B9F21D" },
  ];
  let cursor = barX;
  const bar = shares.map((item) => {
    const segment = (barWidth * item.share) / 100;
    const x = cursor;
    cursor += segment;
    return `<g>
      <rect x="${x.toFixed(1)}" y="${barY}" width="${(segment - 4).toFixed(1)}" height="34" rx="4" fill="${item.fill}" stroke="${item.stroke}" stroke-width="1"/>
      ${C.text(Number(x.toFixed(1)), barY + 60, `${item.share} %`, { size: 18, weight: 600, family: "var(--dt-font-display)" })}
      ${C.text(Number(x.toFixed(1)), barY + 78, item.label, { size: 9, fill: theme.lineStrong, family: "var(--dt-font-mono)", "letter-spacing": "0.1em" })}
    </g>`;
  }).join("");
  const rules = [
    "Lime must not dominate the composition.",
    "White is reserved for important information.",
    "Grey draws structure and secondary elements.",
    "Green marks actions, states, active connections and relevant data.",
    "No multicolour gradients.",
  ].map((rule, index) => {
    const x = startX + (index % 3) * 480;
    const y = 690 + Math.floor(index / 3) * 34;
    return `<g>${C.icon("check", { x, y: y - 12, size: 14 })}${C.text(x + 24, y, rule, { size: 12, fill: theme.text })}</g>`;
  }).join("");
  const content = `
    ${posterHeader("Main palette", "Eight colours. Carbon and graphite carry the canvas, silver and white carry the information, and lime is spent only where it matters.", { eyebrow: "GREENSYSTEMS / COLOUR" })}
    ${C.text(1528, 116, "8 COLOURS / 65 · 20 · 8 · 7", { size: 10, fill: theme.lineStrong, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.text(1528, 134, "NO MULTICOLOUR GRADIENTS", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.1em" })}
    ${C.eyebrow(startX, 196, "01 / COLOURS")}
    ${swatches}
    ${C.eyebrow(startX, 500, "02 / DISTRIBUTION")}
    ${bar}
    ${C.eyebrow(startX, 654, "03 / RULES")}
    ${rules}
    ${posterFooter(width, height, "COLOUR SYSTEM")}
  `;
  emit("examples/library-palette.svg", page(content, {
    width,
    height,
    title: "GreenSystems main palette",
    description: "Eight palette colours, their target distribution and the rules for using them",
  }));
}

// ------------------------------------------------------------- cinematic/process
{
  const width = 1600;
  const height = 900;
  const content = `
    ${posterHeader("Request validation flow", "A clear workflow with a decision, a correction loop and one active path.", { eyebrow: "GREENSYSTEMS / WORKFLOW" })}
    ${C.brandMark(1452, 58, 56)}
    ${C.terminator(200, 410, "Start", { radius: 40, icon: "start" })}
    ${C.processStep(320, 350, "Receive request", { subtitle: "Ingress", icon: "download", width: 230, height: 120, number: 1 })}
    ${C.processStep(650, 350, "Validate input", { subtitle: "Rules engine", icon: "search", width: 230, height: 120, number: 2 })}
    ${C.decisionNode(1020, 410, "Valid?", { width: 190, height: 120 })}
    ${C.processStep(1240, 350, "Process request", { subtitle: "Execute", icon: "rocket", width: 250, height: 120, accent: true, number: 3 })}
    ${C.connector([[240, 410], [320, 410]], { color: theme.accent, width: 2 })}
    ${C.connector([[550, 410], [650, 410]], { color: theme.accent, width: 2 })}
    ${C.connector([[880, 410], [925, 410]], { color: theme.accent, width: 2 })}
    ${C.connector([[1115, 410], [1240, 410]], { color: theme.accent, width: 2, label: "YES" })}
    ${C.connector([[1020, 470], [1020, 620], [765, 620], [765, 470]], { color: theme.lineStrong, arrow: "open", label: "NO / RETURN FOR CORRECTION", labelPosition: { x: 890, y: 612, anchor: "middle" } })}
    ${C.text(800, 760, "Direction is left to right. Active path is lime; correction path is structural.", { size: 11, fill: theme.textMuted, anchor: "middle" })}
    ${posterFooter(width, height, "REQUEST FLOW / SAMPLE")}
  `;
  emit("examples/process-flow.svg", page(content, {
    width,
    height,
    title: "Request validation flow",
    description: "Illustrative workflow with a decision and correction loop",
  }));
}

// ------------------------------------------------------------ cinematic/org
{
  const width = 1600;
  const height = 900;
  const content = `
    ${posterHeader("Organizational structure", "A three-department hierarchy. Sample roles are placeholders.", { eyebrow: "GREENSYSTEMS / ORGANIZATION" })}
    ${C.brandMark(1452, 58, 56)}
    ${C.personCard(640, 215, { name: "Chief Executive", role: "Executive office", width: 320, height: 100, accent: true, icon: "user", status: "active" })}
    ${C.teamCard(160, 450, { name: "Operations", owner: "Operations Lead", members: "DEPARTMENT OWNER", icon: "briefcase", width: 340, height: 140 })}
    ${C.teamCard(630, 450, { name: "Technology", owner: "Technology Lead", members: "DEPARTMENT OWNER", icon: "code", width: 340, height: 140, accent: true })}
    ${C.teamCard(1100, 450, { name: "Finance", owner: "Finance Lead", members: "DEPARTMENT OWNER", icon: "chart-pie", width: 340, height: 140 })}
    ${C.hierarchyConnector(800, 315, [330, 800, 1270], 450, { color: theme.lineStrong })}
    ${C.text(330, 625, "01 / OPERATIONS", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "middle", "letter-spacing": "0.12em" })}
    ${C.text(800, 625, "02 / TECHNOLOGY", { size: 10, fill: theme.accent, family: "var(--dt-font-mono)", anchor: "middle", "letter-spacing": "0.12em" })}
    ${C.text(1270, 625, "03 / FINANCE", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "middle", "letter-spacing": "0.12em" })}
    ${C.text(800, 720, "Reporting relationships are illustrative and must be replaced with verified facts.", { size: 12, fill: theme.textMuted, anchor: "middle" })}
    ${posterFooter(width, height, "ORGANIZATION / SAMPLE")}
  `;
  emit("examples/organizational-chart.svg", page(content, {
    width,
    height,
    title: "Organizational structure",
    description: "Illustrative three-department hierarchy with placeholder roles",
  }));
}

// ------------------------------------------------------------ cinematic/system
{
  const width = 1600;
  const height = 900;
  const content = `
    ${posterHeader("System architecture", "Presentation, application and data layers with explicit interfaces.", { eyebrow: "GREENSYSTEMS / ARCHITECTURE" })}
    ${C.brandMark(1452, 58, 56)}
    ${C.architectureBoundary(70, 200, 1460, 150, "01 / PRESENTATION", { icon: "monitor" })}
    ${C.architectureBoundary(70, 390, 1460, 150, "02 / APPLICATION", { icon: "box", accent: true })}
    ${C.architectureBoundary(70, 580, 1460, 150, "03 / DATA", { icon: "database" })}
    ${C.serviceNode(110, 242, { name: "Web client", technology: "Browser", icon: "globe", width: 250, height: 82 })}
    ${C.serviceNode(410, 242, { name: "Mobile client", technology: "Native", icon: "smartphone", width: 250, height: 82 })}
    ${C.serviceNode(710, 242, { name: "Admin console", technology: "Internal", icon: "monitor", width: 250, height: 82 })}
    ${C.serviceNode(1090, 242, { name: "API gateway", technology: "HTTPS", kind: "gateway", icon: "network", width: 330, height: 82, accent: true })}
    ${C.serviceNode(110, 430, { name: "Identity", technology: "OIDC", kind: "auth", icon: "shield", width: 250, height: 82 })}
    ${C.serviceNode(440, 430, { name: "Service layer", technology: "Application services", icon: "box", width: 340, height: 82, accent: true })}
    ${C.serviceNode(850, 430, { name: "Event bus", technology: "Async", kind: "queue", icon: "workflow", width: 250, height: 82 })}
    ${C.serviceNode(1170, 430, { name: "Observability", technology: "Metrics · Logs", kind: "monitoring", icon: "activity", width: 250, height: 82 })}
    ${C.dataStore(110, 622, { name: "Operational DB", technology: "SQL", width: 280, height: 86 })}
    ${C.dataStore(450, 622, { name: "Object storage", technology: "Blobs", width: 280, height: 86 })}
    ${C.dataStore(790, 622, { name: "Analytics", technology: "Warehouse", width: 280, height: 86 })}
    ${C.connector([[360, 283], [410, 283]], { color: theme.accent, width: 2 })}
    ${C.connector([[660, 283], [710, 283]], { color: theme.accent, width: 2 })}
    ${C.connector([[960, 283], [1090, 283]], { color: theme.accent, width: 2, label: "TLS" })}
    ${C.connector([[1255, 324], [1255, 430]], { color: theme.accent, width: 2, label: "ROUTE" })}
    ${C.connector([[360, 471], [440, 471]], { color: theme.lineStrong, label: "TOKEN" })}
    ${C.connector([[780, 471], [850, 471]], { color: theme.accent, width: 2, label: "EMIT" })}
    ${C.connector([[1100, 471], [1170, 471]], { color: theme.lineStrong, label: "EVENTS" })}
    ${C.connector([[560, 512], [560, 560], [250, 560], [250, 622]], { color: theme.accent, width: 2, label: "SQL" })}
    ${C.connector([[660, 512], [660, 622]], { color: theme.lineStrong, label: "OBJECTS" })}
    ${C.connector([[975, 471], [975, 550], [930, 550], [930, 622]], { color: theme.lineStrong, dashed: true })}
    ${C.legend(72, 790, [
      { label: "PRIMARY PATH", color: theme.accent },
      { label: "SUPPORTING", color: theme.lineStrong },
      { label: "ASYNC / INDIRECT", color: theme.line, dash: "5 5" },
    ], { gap: 28 })}
    ${C.text(1528, 790, "COMPONENTS AND INTERFACES ARE PLACEHOLDERS", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.08em" })}
  `;
  emit("examples/system-architecture.svg", page(content, {
    width,
    height,
    title: "System architecture",
    description: "Illustrative three-layer architecture with placeholder components",
  }));
}

// ------------------------------------------------------------ cinematic/dashboard
{
  const width = 1600;
  const height = 900;
  const content = `
    ${posterHeader("Technical dashboard", "Illustrative sample values and trends; not real operational data.", { eyebrow: "GREENSYSTEMS / DASHBOARD" })}
    ${C.brandMark(1452, 58, 56)}
    ${C.metricCard(72, 200, { label: "System health", value: "98.4", unit: "%", delta: "Illustrative value", trend: "up", icon: "activity", width: 330, height: 130, accent: true })}
    ${C.metricCard(432, 200, { label: "Active services", value: "24", delta: "Illustrative value", trend: "neutral", icon: "server", width: 330, height: 130 })}
    ${C.metricCard(792, 200, { label: "Queue depth", value: "1,208", delta: "Illustrative value", trend: "down", icon: "workflow", width: 330, height: 130 })}
    ${C.metricCard(1152, 200, { label: "Deployment", value: "STABLE", delta: "Illustrative state", trend: "neutral", icon: "rocket", width: 330, height: 130 })}
    ${C.dashboardPanel(72, 382, 900, 390, "PERFORMANCE / SAMPLE TREND", { icon: "chart-line" })}
    ${C.lineChart(100, 442, 840, 250, [[42, 48, 45, 55, 52, 62, 58, 68, 72, 69, 78, 74], [30, 34, 32, 38, 36, 42, 40, 46, 48, 45, 51, 49]], {
      labels: ["T0", "T2", "T4", "T6", "T8", "T10", "T12"],
      colors: [theme.accent, theme.lineStrong],
    })}
    ${C.legend(100, 726, [{ label: "CURRENT", color: theme.accent }, { label: "BASELINE", color: theme.lineStrong }], { gap: 24 })}
    ${C.dashboardPanel(1012, 382, 516, 390, "SERVICE STATUS", { icon: "shield" })}
    ${C.statusBadge(1036, 444, "API", { status: "healthy", icon: "network" })}
    ${C.statusBadge(1150, 444, "Database", { status: "healthy", icon: "database" })}
    ${C.statusBadge(1280, 444, "Queue", { status: "warning", icon: "workflow" })}
    ${C.donutChart(1150, 590, 76, [{ value: 76, color: theme.accent }, { value: 18, color: theme.warning }, { value: 6, color: theme.line }], { thickness: 16, centerValue: "76%", centerLabel: "Ready" })}
    ${C.legend(1280, 540, [{ label: "READY", color: theme.accent }, { label: "DEGRADED", color: theme.warning }, { label: "OFFLINE", color: theme.line }], { direction: "vertical", gap: 24, swatch: "dot" })}
    ${C.text(1270, 700, "All values are illustrative.", { size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)" })}
    ${posterFooter(width, height, "DASHBOARD / SAMPLE")}
  `;
  emit("examples/technical-dashboard.svg", page(content, {
    width,
    height,
    title: "Technical dashboard",
    description: "Illustrative sample values and trend for a technical operations dashboard",
  }));
}

// ---------------------------------------------------------------------- brand
{
  const mark = C.svg(C.brandMark(16, 16, 96), {
    width: 128,
    height: 128,
    title: "GreenSystems mark",
    description: "Geometric N inside technical corner brackets",
    background: "transparent",
  });
  emit("assets/brand/logo-mark.svg", mark);

  const mono = C.svg(`<g transform="translate(16 16)">${C.brandMark(0, 0, 96, { color: "#F3F5F5", accent: "#F3F5F5", frameColor: "#62696D" })}</g>`, {
    width: 128,
    height: 128,
    title: "GreenSystems mark — monochrome",
    description: "Monochrome version of the GreenSystems mark",
    background: "transparent",
  });
  emit("assets/brand/logo-mark-mono.svg", mono);

  const lockup = C.svg(C.brandLockup(32, 44, { scale: 1.35, markSize: 64 }), {
    width: 640,
    height: 160,
    title: "GreenSystems lockup",
    description: "Mark and wordmark",
    background: "transparent",
    fontFace: displayFontFace,
  });
  emit("assets/brand/lockup.svg", lockup);

  const logoWidth = 640;
  const logoHeight = Math.ceil(C.brandLogoHeight(logoWidth));
  emit("assets/brand/logo.svg", C.svg(C.brandLogo(8, 8, logoWidth), {
    width: logoWidth + 16,
    height: logoHeight + 16,
    title: "GreenSystems",
    description: "GreenSystems logo: outlined GREEN in lime and SYSTEMS in white inside a technical frame",
    background: "transparent",
  }));

  const faviconContent = `<rect width="64" height="64" rx="14" fill="#101214"/><g transform="translate(8 8)">${C.brandMark(0, 0, 48, { stroke: 3 })}</g>`;
  const favicon = C.svg(faviconContent, {
    width: 64,
    height: 64,
    title: "GreenSystems",
    description: "Favicon",
    background: "transparent",
  });
  emit("assets/brand/favicon.svg", favicon);

  const socialContent = `
    ${grid(1280, 640, 64, 0.05)}
    ${C.cornerBrackets(36, 36, 1208, 568)}
    ${C.brandLockup(80, 78, { scale: 1.1, markSize: 58 })}
    ${C.eyebrow(80, 214, "DESIGN SYSTEM / V2.0.0")}
    ${C.heading(80, 286, "TECHNICAL CLARITY", { size: 58, face: "display" })}
    ${C.text(80, 330, "Diagrams, org charts, icons and statistical charts for dark technical products.", { size: 17, fill: theme.textMuted })}
    ${C.text(80, 386, "100+ ICONS  ·  7 TEMPLATES  ·  0 DEPENDENCIES", { size: 11, fill: theme.accent, family: "var(--dt-font-mono)", "letter-spacing": "0.14em" })}
    ${[["#101214", "CANVAS"], ["#171A1C", "SURFACE"], ["#62696D", "LINE"], ["#C7CCCE", "SILVER"], ["#F3F5F5", "TEXT"], ["#B9F21D", "ACCENT"]].map(([color, label], index) => `<g transform="translate(${80 + index * 115} 450)"><rect width="96" height="16" rx="3" fill="${color}" stroke="${theme.line}" stroke-width="1"/><text x="0" y="32" fill="${theme.textMuted}" font-size="8" font-family="var(--dt-font-mono)" letter-spacing="0.1em">${label}</text></g>`).join("")}
    ${["database", "chart-bar", "network", "sparkles", "workflow", "user", "shield", "file-text"].map((name, index) => `<g transform="translate(${80 + index * 58} 530)"><rect width="46" height="46" rx="9" fill="${theme.surface}" stroke="${theme.line}" stroke-width="1"/>${C.icon(name, { x: 12, y: 12, size: 22 })}</g>`).join("")}
    ${C.text(1200, 594, "GREENSYSTEMS", { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)", anchor: "end", "letter-spacing": "0.12em" })}
  `;
  emit("assets/brand/social-preview.svg", C.svg(socialContent, {
    width: 1280,
    height: 640,
    title: "GreenSystems — social preview",
    description: "Design system for diagrams, org charts, icons and technical charts",
    background: theme.canvas,
    fontFace: displayFontFace,
  }));

  emit("examples/library-brand.svg", C.brandBoard({
    width: 1280,
    height: 720,
    title: "GreenSystems brand board",
    description: "Mark, wordmark, palette, icons and typography",
    fontFace: displayFontFace,
  }));
}

if (check) {
  if (failures) {
    console.error(`\n${failures} generated asset(s) are out of date. Run: npm run build`);
    process.exit(1);
  }
  console.log("✓ Generated showcases and brand assets are up to date.");
} else {
  console.log(`✓ Built ${written} showcase and brand asset(s).`);
}
