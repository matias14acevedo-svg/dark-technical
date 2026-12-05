// Interactive HTML export: one self-contained page with hover details,
// pan and zoom, slide navigation and in-page export. Pure string composition,
// so it runs in Node and in the browser alike.
import { renderDiagram, buildSequence, VERSION } from "./render.js";
import { motionStyles } from "../svg/components.js";
import { iconInline } from "../svg/icons.js";
import { escapeXml, toNumber } from "../svg/utils.js";
import { interactiveStyles } from "../interactive/styles.js";
import { runtime } from "../interactive/runtime.js";
import { soundEngine } from "../interactive/sound.js";
import { soundTimeline } from "./sound.js";
import { musicEngine } from "../interactive/music.js";
import { FILE_MUSIC_GAIN, isAudioDataUri, isFileTrack, musicOptions } from "./music.js";
import { isPaged, mergePages } from "./pages.js";
import { pageColors } from "../svg/theme.js";
import { brandMark } from "../svg/brand.js";
import { logoAccent, logoLight, logoSize } from "../svg/logo.js";

export const interactiveLanguages = ["en", "es"];

const LABELS = {
  en: {
    eyebrow: "Interactive diagram",
    tools: "Diagram tools",
    search: "Search",
    searchPlaceholder: "Find a node…",
    noResults: "No matches",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to screen",
    replay: "Replay animation",
    present: "Present",
    exportLabel: "Export",
    help: "Keyboard shortcuts",
    close: "Close",
    details: "Details",
    connections: "Connections",
    incoming: "Incoming",
    outgoing: "Outgoing",
    node: "Node",
    edge: "Connection",
    group: "Group",
    members: "elements",
    pin: "Click to pin",
    open: "Open link",
    prev: "Previous slide",
    next: "Next slide",
    exit: "Exit presentation",
    fullscreen: "Full screen",
    play: "Autoplay",
    pause: "Pause",
    motion: "Animations",
    motionOn: "Animations on",
    motionOff: "Animations off",
    soundOn: "Sound on",
    soundOff: "Sound off",
    soundKey: ["S", "Turn the motion sounds on or off (replays the animation)"],
    musicKey: ["S", "Turn the sound and the background music on or off"],
    slide: "Slide",
    of: "of",
    overview: "Overview",
    link: "Copy link",
    copied: "Link copied",
    copiedImage: "Image copied",
    failed: "Not available in this browser",
    exports: [
      ["svg", "SVG", "Vector, with its animations"],
      ["png", "PNG", "Still image, high resolution"],
      ["copy", "COPY", "Image to the clipboard"],
      ["json", "JSON", "Editable specification"],
      ["print", "PDF", "Print or save as PDF"],
      ["link", "LINK", "Link to this view"],
    ],
    shortcuts: [
      ["Hover / Tab", "Preview a node and its connections"],
      ["Click / Enter", "Pin the details panel"],
      ["Drag · Wheel · Pinch", "Pan and zoom"],
      ["+  −  0", "Zoom in, zoom out, fit to screen"],
      ["/  or  Ctrl K", "Search"],
      ["P", "Start or leave the presentation"],
      ["→ ↓ Space  ·  ← ↑", "Next and previous slide"],
      ["1 – 9  ·  Home  End", "Jump to a slide"],
      ["F", "Full screen"],
      ["R", "Replay the animation"],
      ["A", "Turn animations on or off"],
      ["E", "Export"],
      ["Esc", "Close the panel, then leave the presentation"],
    ],
  },
  es: {
    eyebrow: "Diagrama interactivo",
    tools: "Herramientas del diagrama",
    search: "Buscar",
    searchPlaceholder: "Buscar un nodo…",
    noResults: "Sin coincidencias",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Ajustar a la pantalla",
    replay: "Repetir la animación",
    present: "Presentar",
    exportLabel: "Exportar",
    help: "Atajos de teclado",
    close: "Cerrar",
    details: "Detalle",
    connections: "Conexiones",
    incoming: "Entrantes",
    outgoing: "Salientes",
    node: "Nodo",
    edge: "Conexión",
    group: "Grupo",
    members: "elementos",
    pin: "Clic para fijar",
    open: "Abrir enlace",
    prev: "Diapositiva anterior",
    next: "Diapositiva siguiente",
    exit: "Salir de la presentación",
    fullscreen: "Pantalla completa",
    play: "Reproducir",
    pause: "Pausar",
    motion: "Animaciones",
    motionOn: "Animaciones activadas",
    motionOff: "Animaciones desactivadas",
    soundOn: "Sonido activado",
    soundOff: "Sonido desactivado",
    soundKey: ["S", "Activar o quitar los sonidos de movimiento (repite la animación)"],
    musicKey: ["S", "Activar o quitar el sonido y la música de fondo"],
    slide: "Diapositiva",
    of: "de",
    overview: "Vista general",
    link: "Copiar enlace",
    copied: "Enlace copiado",
    copiedImage: "Imagen copiada",
    failed: "No disponible en este navegador",
    exports: [
      ["svg", "SVG", "Vectorial, con sus animaciones"],
      ["png", "PNG", "Imagen fija en alta resolución"],
      ["copy", "COPIAR", "Imagen al portapapeles"],
      ["json", "JSON", "Especificación editable"],
      ["print", "PDF", "Imprimir o guardar como PDF"],
      ["link", "ENLACE", "Enlace a esta vista"],
    ],
    shortcuts: [
      ["Cursor / Tab", "Vista previa de un nodo y sus conexiones"],
      ["Clic / Enter", "Fijar el panel de detalle"],
      ["Arrastrar · Rueda · Pellizco", "Desplazar y hacer zoom"],
      ["+  −  0", "Acercar, alejar, ajustar a la pantalla"],
      ["/  o  Ctrl K", "Buscar"],
      ["P", "Iniciar o salir de la presentación"],
      ["→ ↓ Espacio  ·  ← ↑", "Diapositiva siguiente y anterior"],
      ["1 – 9  ·  Inicio  Fin", "Ir a una diapositiva"],
      ["F", "Pantalla completa"],
      ["R", "Repetir la animación"],
      ["A", "Activar o quitar las animaciones"],
      ["E", "Exportar"],
      ["Esc", "Cerrar el panel y luego salir de la presentación"],
    ],
  },
};

const text = (value) => (value === undefined || value === null ? "" : String(value));

function normalizeDetails(details) {
  if (!Array.isArray(details)) return [];
  return details
    .map((item) => (Array.isArray(item) ? { key: text(item[0]), value: text(item[1]) } : { key: text(item && item.key), value: text(item && item.value) }))
    .filter((item) => item.key);
}

/** A file-name-safe version of the title. */
export function slugify(value) {
  const slug = text(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "diagram";
}

/**
 * Slides for a specification that declares none: an overview, then one slide
 * per level of the graph, in the order `"motion": "build"` reveals them.
 */
export function autoSlides(spec, labels = LABELS.en) {
  const nodes = (spec.nodes || []).filter((node) => node && node.id).map((node) => ({ id: String(node.id), label: text(node.label || node.id) }));
  const sequence = buildSequence(nodes, Array.isArray(spec.edges) ? spec.edges : [], "build");
  const levels = new Map();
  for (const node of nodes) {
    const depth = sequence.depth.get(node.id) || 0;
    if (!levels.has(depth)) levels.set(depth, []);
    levels.get(depth).push(node);
  }
  const slides = [{ title: text(spec.title) || labels.overview, notes: text(spec.description), focus: [] }];
  if (levels.size < 2) return slides;
  for (const depth of [...levels.keys()].sort((a, b) => a - b)) {
    const level = levels.get(depth);
    const names = level.slice(0, 3).map((node) => node.label).join(" · ");
    slides.push({
      title: level.length > 3 ? `${names} +${level.length - 3}` : names,
      notes: "",
      focus: level.map((node) => node.id),
    });
  }
  return slides;
}

/** The data the page runtime works from. Exposed for tests and for editors. */
export function interactiveData(spec = {}) {
  const lang = interactiveLanguages.includes(spec.lang) ? spec.lang : "en";
  const labels = LABELS[lang];
  const width = toNumber(spec.width, 1100);
  const height = toNumber(spec.height, 680);
  const nodes = (Array.isArray(spec.nodes) ? spec.nodes : []).filter((node) => node && node.id).map((node) => {
    const details = normalizeDetails(node.details);
    const entry = {
      id: String(node.id),
      label: text(node.label || node.id),
      type: node.type || "rect",
      subtitle: text(node.subtitle),
      technology: text(node.technology),
      kind: text(node.kind),
      info: text(node.info),
      href: /^(https?:|mailto:|#)/i.test(text(node.href)) ? text(node.href) : "",
      details,
      x: toNumber(node.x, 0),
      y: toNumber(node.y, 0),
      width: Math.max(24, toNumber(node.width, 180)),
      height: Math.max(24, toNumber(node.height, 64)),
    };
    entry.search = [entry.label, entry.subtitle, entry.technology, entry.info, entry.id, ...details.map((item) => `${item.key} ${item.value}`)].join(" ").toLowerCase();
    return entry;
  });
  const known = new Set(nodes.map((node) => node.id));
  // Edge indexes must match the data-edge attributes written by the renderer,
  // so an edge to an unknown node keeps its slot and is marked as missing.
  const edges = (Array.isArray(spec.edges) ? spec.edges : []).map((edge, index) => {
    const from = text(edge && edge.from);
    const to = text(edge && edge.to);
    if (!known.has(from) || !known.has(to)) return { index, from: "", to: "", label: "", info: "", missing: true };
    return { index, from, to, label: text(edge.label), info: text(edge.info) };
  });
  const groups = (Array.isArray(spec.groups) ? spec.groups : []).map((group, index) => {
    const box = { x: toNumber(group && group.x, 0), y: toNumber(group && group.y, 0), width: toNumber(group && group.width, 100), height: toNumber(group && group.height, 100) };
    return {
      index,
      label: text(group && group.label),
      info: text(group && group.info),
      members: nodes
        .filter((node) => {
          const cx = node.x + node.width / 2;
          const cy = node.y + node.height / 2;
          return cx >= box.x && cx <= box.x + box.width && cy >= box.y && cy <= box.y + box.height;
        })
        .map((node) => node.id),
    };
  });
  const declared = Array.isArray(spec.slides) && spec.slides.length > 0;
  const slides = (declared ? spec.slides : autoSlides(spec, labels)).map((slide) => ({
    title: text(slide && slide.title),
    notes: text(slide && slide.notes),
    focus: (Array.isArray(slide && slide.focus) ? slide.focus : []).map(String).filter((id) => known.has(id)),
    // A sheet of a document with pages: the frame the camera fits.
    ...["box", "within"].reduce((out, key) => {
      const value = slide && slide[key];
      if (value && ["x", "y", "w", "h"].every((side) => Number.isFinite(value[side]))) out[key] = { x: value.x, y: value.y, w: value.w, h: value.h };
      return out;
    }, {}),
  }));
  const options = spec.presentation && typeof spec.presentation === "object" ? spec.presentation : {};
  return {
    title: text(spec.title) || "GreenSystems diagram",
    description: text(spec.description),
    lang,
    slug: slugify(spec.title),
    width,
    height,
    nodes,
    edges,
    groups,
    slides,
    autoSlides: !declared,
    presentation: {
      progressive: Boolean(options.progressive),
      autoplay: Math.max(0, toNumber(options.autoplay, 0)),
      loop: Boolean(options.loop),
      // false: slides change without camera moves and nothing in the diagram moves.
      animate: options.animate !== false,
    },
    labels,
    // The motion sounds, when the document turns them on (see sound.js).
    sound: soundTimeline(spec),
    // The background music, when the document has some (see music.js).
    music: musicOptions(spec),
    spec,
  };
}

const icon = (name, className = "") => iconInline(name, { size: 16, tone: "mono", className });

function button(action, label, name, { extra = "" } = {}) {
  return `<button class="dti-btn" type="button" data-act="${action}" aria-label="${escapeXml(label)}" title="${escapeXml(label)}"${extra}>${icon(name)}</button>`;
}

/**
 * Render a specification as a standalone interactive HTML document.
 * `fontFace` takes data-URI `@font-face` rules, as `renderDiagram` does.
 * `musicSource` is the data URI of the user's own audio file when the
 * document's music is "file:Name" (the editor passes it); without it that
 * music stays out of the page.
 */
export function renderInteractive(spec = {}, { fontFace = "", musicSource = "" } = {}) {
  // A document with pages is presented sheet by sheet on one canvas; the
  // JSON export still gives back the document as written.
  const data = isPaged(spec) ? { ...interactiveData(mergePages(spec, { buildSequence }).spec), spec } : interactiveData(spec);
  if (data.music && isFileTrack(data.music.track)) {
    data.music = isAudioDataUri(musicSource) ? { ...data.music, src: musicSource, gain: FILE_MUSIC_GAIN } : null;
  }
  const L = data.labels;
  const diagram = renderDiagram(spec, { fontFace, interactive: true });
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  const title = escapeXml(data.title);
  const rows = (items, attribute) => items.map(([id, mark, label]) => `<button class="dti-row" type="button" ${attribute}="${id}"><span class="dti-row__mark">${escapeXml(mark)}</span><span class="dti-row__label">${escapeXml(label)}</span></button>`).join("");
  const dots = data.slides.map((slide, index) => `<button class="dti-dot" type="button" data-slide-dot="${index}" aria-label="${escapeXml(`${L.slide} ${index + 1}: ${slide.title}`)}" title="${escapeXml(slide.title)}"></button>`).join("");
  const audible = Boolean(data.sound || data.music);
  const keys = (audible ? [...L.shortcuts.slice(0, -1), data.music ? L.musicKey : L.soundKey, ...L.shortcuts.slice(-1)] : L.shortcuts).map(([combo, label]) => `<dt>${escapeXml(combo)}</dt><dd>${escapeXml(label)}</dd>`).join("");

  const body = [
    `<header class="dti-bar">`,
    `<div class="dti-brand"><svg class="dti-mark" viewBox="0 0 64 64" aria-hidden="true">${brandMark(0, 0, 64, { accent: "var(--a)", frameColor: "var(--l)", stroke: 3 })}</svg><svg class="dti-word" viewBox="0 0 ${logoSize.width} ${logoSize.height}" role="img" aria-label="GreenSystems"><path fill="var(--a)" fill-rule="evenodd" d="${logoAccent}"/><path fill="var(--t)" fill-rule="evenodd" d="${logoLight}"/></svg></div>`,
    `<div class="dti-heading"><span class="dti-eyebrow">${escapeXml(L.eyebrow)}</span><h1>${title}</h1></div>`,
    `<nav class="dti-tools" aria-label="${escapeXml(L.tools)}">`,
    button("search", L.search, "search", { extra: ' aria-expanded="false"' }),
    `<span class="dti-sep" aria-hidden="true"></span>`,
    button("zoom-out", L.zoomOut, "minus"),
    `<span class="dti-zoom" data-zoom aria-hidden="true">100%</span>`,
    button("zoom-in", L.zoomIn, "plus"),
    button("fit", L.fit, "expand"),
    `<span class="dti-sep" aria-hidden="true"></span>`,
    button("replay", L.replay, "refresh"),
    // Off until a click: browsers only play sound after one.
    audible ? button("sound", L.soundOff, "waveform", { extra: ' aria-pressed="false"' }) : "",
    button("export", L.exportLabel, "download", { extra: ' aria-expanded="false"' }),
    button("help", L.help, "keyboard", { extra: ' aria-expanded="false"' }),
    `<button class="dti-btn dti-btn--text dti-btn--accent dti-present" type="button" data-act="present" aria-label="${escapeXml(L.present)}" title="${escapeXml(L.present)}">${icon("monitor")}<span>${escapeXml(L.present)}</span></button>`,
    `</nav></header>`,
    `<main class="dti-stage" aria-label="${title}">${diagram}</main>`,
    `<div class="dti-tip dti-card" role="tooltip" hidden></div>`,
    `<aside class="dti-panel dti-card" aria-label="${escapeXml(L.details)}" hidden><div class="dti-panel__head"><span>${escapeXml(L.details)}</span>${button("close-panel", L.close, "x")}</div><div class="dti-panel__body"></div></aside>`,
    `<div class="dti-menu dti-card" role="menu" aria-label="${escapeXml(L.exportLabel)}" hidden>${rows(L.exports, "data-export")}</div>`,
    `<div class="dti-search dti-card" hidden><input type="search" placeholder="${escapeXml(L.searchPlaceholder)}" aria-label="${escapeXml(L.search)}" autocomplete="off" spellcheck="false"><div class="dti-search__list"></div></div>`,
    `<div class="dti-help" hidden><div class="dti-help__card dti-card" role="dialog" aria-label="${escapeXml(L.help)}"><div class="dti-help__head"><h2>${escapeXml(L.help)}</h2>${button("close-help", L.close, "x")}</div><dl class="dti-keys">${keys}</dl></div></div>`,
    `<footer class="dti-deck dti-card" aria-label="${escapeXml(L.present)}" hidden>`,
    `<div class="dti-deck__nav">${button("prev", L.prev, "arrow-left")}<span class="dti-deck__count" data-slide-count>01 / 01</span>${button("next", L.next, "arrow-right")}</div>`,
    `<div class="dti-deck__text"><h2 class="dti-deck__title" data-slide-title></h2><p class="dti-deck__notes" data-slide-notes></p></div>`,
    `<div class="dti-deck__tools">`,
    data.presentation.autoplay
      ? `<button class="dti-btn dti-play" type="button" data-act="play" aria-pressed="false" aria-label="${escapeXml(L.play)}" title="${escapeXml(L.play)}">${icon("start", "dti-ico--start")}${icon("stop", "dti-ico--stop")}</button>`
      : `<button class="dti-btn dti-play" type="button" data-act="play" aria-pressed="false" hidden></button>`,
    button("motion", data.presentation.animate ? L.motionOn : L.motionOff, "sparkles", { extra: ` aria-pressed="${data.presentation.animate}"` }),
    button("fullscreen", L.fullscreen, "expand"),
    button("exit", L.exit, "x"),
    `</div><div class="dti-dots">${dots}</div></footer>`,
    `<div class="dti-toast dti-card" hidden></div>`,
    `<div class="dti-live dti-sr" aria-live="polite"></div>`,
    `<script type="application/json" id="dti-data">${json}</script>`,
    data.sound ? `<script>window.GSSound=(${soundEngine.toString()})();</script>` : "",
    data.music && !data.music.src ? `<script>window.GSMusic=(${musicEngine.toString()})();</script>` : "",
    `<script>(${runtime.toString()})();</script>`,
  ].join("");

  // A custom palette dresses the whole page: bars, panels, menus and the stage.
  const colors = pageColors(spec.theme);
  const stage = colors ? `:root{color-scheme:${colors.scheme};--c:${colors.canvas};--s:${colors.surface};--r:${colors.raised};--ls:${colors.subtle};--l:${colors.line};--lst:${colors.lineStrong};--t:${colors.text};--m:${colors.muted};--a:${colors.accent};--a2:${colors.accentSecondary};--hover:${colors.hover};--bar:${colors.bar};--veil:${colors.veil};--grid:${colors.grid};--shadow:${colors.shadow}}.dti-stage{background:${colors.canvas}}` : "";
  return `<!doctype html><html lang="${escapeXml(data.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="${colors ? colors.scheme : "dark"}"><meta name="generator" content="GreenSystems ${VERSION}"><title>${title}</title>${data.description ? `<meta name="description" content="${escapeXml(data.description)}">` : ""}<style>${interactiveStyles}${motionStyles.replace(/\s+/g, " ").trim()}${stage}</style></head><body>${body}</body></html>`;
}
