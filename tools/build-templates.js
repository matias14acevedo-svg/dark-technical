#!/usr/bin/env node
// Builds the announcement templates in examples/templates/{en,es}/: each one a
// document with two sheets, a 9:16 story (1080 × 1920) and a 1:1 post
// (1080 × 1080), animated so it can go out as PNG, video or GIF. Facts are
// left as [placeholders] in brackets: the templates never invent a date, a
// service or a channel. `--check` only compares.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(".");
const check = process.argv.includes("--check");
let failures = 0;
let written = 0;

/** The templates, word for word in each language, each with the sound style that fits its message. */
export const templates = [
  {
    id: "maintenance",
    art: "server-rack",
    sound: "corporate",
    text: {
      es: {
        title: "Mantenimiento programado",
        eyebrow: "[Área] · Mantenimiento",
        headline: "Mantenimiento programado",
        mark: "programado",
        lead: "[Servicio] no estará disponible mientras trabajamos en él.",
        rows: [
          ["calendar", "[Fecha]", "[Hora de inicio] a [Hora de término]"],
          ["server", "Qué se ve afectado", "[Servicio afectado]"],
          ["check-circle", "Qué hacer", "Guarda tu trabajo antes de [Hora de inicio]"],
        ],
        footer: "Consultas: [Canal de soporte]",
      },
      en: {
        title: "Scheduled maintenance",
        eyebrow: "[Team] · Maintenance",
        headline: "Scheduled maintenance",
        mark: "maintenance",
        lead: "[Service] will be unavailable while we work on it.",
        rows: [
          ["calendar", "[Date]", "[Start time] to [End time]"],
          ["server", "What is affected", "[Affected service]"],
          ["check-circle", "What to do", "Save your work before [Start time]"],
        ],
        footer: "Questions: [Support channel]",
      },
    },
  },
  {
    id: "new-system",
    art: "laptop",
    sound: "cheerful",
    text: {
      es: {
        title: "Nuevo sistema disponible",
        eyebrow: "[Área] · Novedad",
        headline: "Nuevo sistema disponible",
        mark: "disponible",
        lead: "[Nombre del sistema] reemplaza a [Sistema anterior] desde el [Fecha].",
        rows: [
          ["calendar", "Desde el [Fecha]", "Tu acceso queda listo ese día"],
          ["globe", "Dónde entrar", "[Enlace]"],
          ["book", "Guía de uso", "[Enlace a la guía]"],
        ],
        footer: "Consultas: [Canal de soporte]",
      },
      en: {
        title: "New system available",
        eyebrow: "[Team] · What's new",
        headline: "New system available",
        mark: "available",
        lead: "[System name] replaces [Previous system] from [Date].",
        rows: [
          ["calendar", "From [Date]", "Your access is ready that day"],
          ["globe", "Where to sign in", "[Link]"],
          ["book", "User guide", "[Guide link]"],
        ],
        footer: "Questions: [Support channel]",
      },
    },
  },
  {
    id: "phishing",
    art: "phishing",
    sound: "serious",
    text: {
      es: {
        title: "Alerta de phishing",
        eyebrow: "[Área] · Seguridad",
        headline: "Alerta de phishing",
        mark: "phishing",
        lead: "Circula un correo falso que suplanta a [Remitente suplantado].",
        rows: [
          ["mail", "Asunto del correo", "[Asunto]"],
          ["ban", "No abras enlaces ni adjuntos", "Y nunca entregues tu contraseña"],
          ["alert-triangle", "¿Ya hiciste clic?", "Avísanos en [Canal de soporte]"],
        ],
        footer: "Reporta correos sospechosos a [Correo de reporte]",
      },
      en: {
        title: "Phishing alert",
        eyebrow: "[Team] · Security",
        headline: "Phishing alert",
        mark: "Phishing",
        lead: "A fake email is impersonating [Impersonated sender].",
        rows: [
          ["mail", "Email subject", "[Subject]"],
          ["ban", "Don't open links or attachments", "And never share your password"],
          ["alert-triangle", "Already clicked?", "Tell us at [Support channel]"],
        ],
        footer: "Report suspicious emails to [Report address]",
      },
    },
  },
  {
    id: "outage",
    art: "no-connection",
    sound: "serious",
    text: {
      es: {
        title: "Servicio interrumpido",
        eyebrow: "[Área] · Incidente",
        headline: "Servicio interrumpido",
        mark: "interrumpido",
        lead: "Estamos trabajando para restablecer [Servicio] lo antes posible.",
        rows: [
          ["alert-triangle", "Afectado", "[Servicio] · [Alcance]"],
          ["clock", "Desde las [Hora]", "Solución estimada: [Hora estimada]"],
          ["bell", "Te avisaremos", "cuando el servicio se restablezca"],
        ],
        footer: "Estado y consultas: [Canal de soporte]",
      },
      en: {
        title: "Service disruption",
        eyebrow: "[Team] · Incident",
        headline: "Service disruption",
        mark: "disruption",
        lead: "We are working to restore [Service] as soon as possible.",
        rows: [
          ["alert-triangle", "Affected", "[Service] · [Scope]"],
          ["clock", "Since [Time]", "Estimated fix: [Estimated time]"],
          ["bell", "We will let you know", "when the service is back"],
        ],
        footer: "Status and questions: [Support channel]",
      },
    },
  },
];

const words = {
  es: { story: "Historia 9:16", post: "Post 1:1", description: "Plantilla de comunicado en 9:16 (historia) y 1:1 (post), animada. Cambia los textos entre corchetes por los datos reales." },
  en: { story: "Story 9:16", post: "Post 1:1", description: "Announcement template in 9:16 (story) and 1:1 (post), animated. Replace the text in brackets with the real details." },
};

/**
 * Where each piece goes on a sheet. The story keeps clear of the top 220 px
 * and the bottom 340 px, where phone apps lay their own buttons.
 */
const layouts = {
  story: {
    width: 1080, height: 1920,
    eyebrow: { x: 80, y: 230, width: 920, height: 34, size: 26 },
    headline: { x: 80, y: 284, width: 920, height: 230, size: 96 },
    lead: { x: 80, y: 530, width: 920, height: 110, size: 36 },
    art: { x: 240, y: 680, width: 600, height: 400 },
    rows: { x: 80, y: 1130, step: 130, icon: 72, gap: 32, title: 38, detail: 28, width: 820 },
    footer: { x: 80, y: 1530, width: 920, height: 32, size: 24 },
  },
  post: {
    width: 1080, height: 1080,
    eyebrow: { x: 80, y: 90, width: 560, height: 28, size: 22 },
    headline: { x: 80, y: 134, width: 560, height: 170, size: 64 },
    lead: { x: 80, y: 318, width: 560, height: 120, size: 28 },
    art: { x: 680, y: 110, width: 320, height: 320 },
    rows: { x: 80, y: 520, step: 120, icon: 60, gap: 28, title: 32, detail: 24, width: 820 },
    footer: { x: 80, y: 950, width: 920, height: 28, size: 22 },
  },
};

function sheet(name, box, text, art) {
  const nodes = [
    { id: "eyebrow", type: "text", label: text.eyebrow, ...box.eyebrow, font: "mono", uppercase: true, tracking: 0.16, color: "accent", weight: 500, animate: "reveal" },
    {
      id: "headline", type: "text", label: text.headline, ...box.headline, font: "display", weight: 700, lineHeight: 1.1,
      marks: [{ match: text.mark, color: "accent" }],
      textMotion: { by: "word", effect: "rise", step: 0.12, delay: 0.3 },
    },
    { id: "lead", type: "text", label: text.lead, ...box.lead, font: "body", weight: 400, lineHeight: 1.4, color: "lineStrong", animate: "reveal", delay: 0.9 },
    { id: "art", type: "illustration", label: text.title, art, ...box.art, draw: true, live: true, delay: 1.1 },
  ];
  const r = box.rows;
  text.rows.forEach(([icon, title, detail], index) => {
    const y = r.y + index * r.step;
    const delay = Number((1.7 + index * 0.25).toFixed(2));
    const left = r.x + r.icon + r.gap;
    nodes.push(
      { id: `row-${index + 1}-icon`, type: "icon", icon, label: title, x: r.x, y, width: r.icon, height: r.icon, accent: index === 0, animate: "reveal", delay },
      { id: `row-${index + 1}-title`, type: "text", label: title, x: left, y: y + 2, width: r.width, height: Math.round(r.title * 1.3), size: r.title, font: "sans", weight: 600, animate: "reveal", delay },
      { id: `row-${index + 1}-detail`, type: "text", label: detail, x: left, y: y + Math.round(r.title * 1.35), width: r.width, height: Math.round(r.detail * 1.4), size: r.detail, font: "body", color: "lineStrong", animate: "reveal", delay: Number((delay + 0.1).toFixed(2)) },
    );
  });
  nodes.push({ id: "footer", type: "text", label: text.footer, ...box.footer, font: "mono", color: "lineStrong", animate: "reveal", delay: 2.7 });
  return { name, width: box.width, height: box.height, nodes };
}

export function buildTemplate(template, lang) {
  const text = template.text[lang];
  return {
    $schema: "../../../schema/diagram.schema.json",
    title: text.title,
    description: words[lang].description,
    lang,
    sound: { style: template.sound },
    pages: [
      sheet(words[lang].story, layouts.story, text, template.art),
      sheet(words[lang].post, layouts.post, text, template.art),
    ],
  };
}

function emit(relativePath, content) {
  const target = path.join(root, relativePath);
  if (check) {
    const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n") : null;
    if (current === null) console.error(`✗ missing ${relativePath}`);
    else if (current !== content) console.error(`✗ stale ${relativePath}`);
    if (current !== content) failures += 1;
    return;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  written += 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(root, "tools", "build-templates.js")) {
  for (const template of templates) {
    for (const lang of ["en", "es"]) {
      emit(`examples/templates/${lang}/${template.id}.json`, `${JSON.stringify(buildTemplate(template, lang), null, 2)}\n`);
    }
  }
  if (check) {
    if (failures) {
      console.error(`${failures} template file(s) out of date: run npm run build`);
      process.exit(1);
    }
    console.log(`✓ ${templates.length * 2} templates up to date`);
  } else {
    console.log(`wrote ${written} templates`);
  }
}
