// Illustration explorer: every line drawing, moving, with search, groups,
// optional text on the drawing and copy or download of each one.
import {
  svg,
  illustration,
  illustrationCategories,
  illustrationRegistry,
  illustrationNames,
  illustrationsWithText,
  findIllustrations,
} from "../src/svg/index.js";
import { illustrationPatch } from "../src/editor/model.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

const toast = $(".toast");
let toastTimer = null;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

async function copyText(value, success = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.append(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
  showToast(success);
}

function downloadFile(filename, content, type = "image/svg+xml") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The kinds of motion a drawing uses, in order of appearance. */
const motionsOf = (name) => [...new Set([...(illustrationRegistry[name]?.body || "").matchAll(/class="m-([a-z]+)"/g)].map((match) => match[1]))];

/** One drawing as a complete SVG, with a margin around it. */
function artDocument(name, { live = true, draw = false, text = "", width = null, background = "none", pad = 0 } = {}) {
  const entry = illustrationRegistry[name];
  if (!entry) return "";
  const w = width || entry.w;
  const h = Math.round(w * entry.h / entry.w);
  const options = { live, draw, text: entry.slot ? text : "" };
  return svg(illustration(name, pad, pad, w, h, options), {
    width: w + pad * 2,
    height: h + pad * 2,
    title: entry.label,
    description: `Dark Technical illustration: ${entry.label}`,
    idPrefix: `art-${name}`,
    background,
  });
}

/** The diagram node that draws this illustration, sized like the editor's. */
function artNode(name, { live = true, draw = false, text = "" } = {}) {
  const entry = illustrationRegistry[name];
  const { width, height } = illustrationPatch(name);
  const node = { type: "illustration", art: name, label: entry.label };
  if (entry.slot && text) node.subtitle = text;
  if (draw) node.draw = true;
  if (live) node.live = true;
  return { ...node, width, height };
}

function initIllustrationExplorer() {
  const grid = $("#art-grid");
  if (!grid) return;

  const search = $("#art-search");
  const textInput = $("#art-text");
  const chips = $("#art-chips");
  const count = $("#art-count");
  const liveButton = $("#art-live");
  const drawButton = $("#art-draw");
  const replayButton = $("#art-replay");
  const preview = $("#art-preview");
  const categoryLabel = $("#art-category");
  const nameLabel = $("#art-name");
  const description = $("#art-desc");
  const keywords = $("#art-keywords");
  const code = $("#art-code");
  const sizeLabel = $("#art-size");
  const motionLabel = $("#art-motion");
  const slotLabel = $("#art-slot");

  $("#art-total").textContent = String(illustrationNames.length);
  $("#art-text-total").textContent = String(illustrationsWithText.length);

  const categories = new Map(illustrationCategories.map((category) => [category.id, category]));
  const state = { query: "", category: "all", text: "", live: true, draw: false, selected: illustrationNames[0] };

  chips.innerHTML = [
    `<button class="chip" type="button" data-category="all" aria-pressed="true">All · ${illustrationNames.length}</button>`,
    ...illustrationCategories.map((category) => {
      const total = illustrationNames.filter((name) => illustrationRegistry[name].category === category.id).length;
      return `<button class="chip" type="button" data-category="${category.id}" aria-pressed="false">${category.label} · ${total}</button>`;
    }),
  ].join("");

  const options = () => ({ live: state.live, draw: state.draw, text: state.text });

  function selectArt(name, { scroll = false } = {}) {
    const entry = illustrationRegistry[name];
    if (!entry) return;
    state.selected = name;
    for (const tile of $$(".art-tile", grid)) {
      tile.setAttribute("aria-pressed", String(tile.dataset.name === name));
    }
    preview.innerHTML = artDocument(name, { ...options(), width: 260 });
    const category = categories.get(entry.category);
    const motions = motionsOf(name);
    categoryLabel.textContent = category?.label || entry.category;
    nameLabel.textContent = entry.label;
    description.textContent = `${category?.description || ""} Moves: ${motions.join(", ") || "none"}. ${entry.slot ? "Takes text on the drawing." : "No text on the drawing."}`;
    keywords.innerHTML = [...new Set([name, ...entry.keywords])].map((keyword) => `<span>${escapeHtml(keyword)}</span>`).join("");
    code.textContent = JSON.stringify(artNode(name, options()), null, 2);
    sizeLabel.textContent = `${entry.w} × ${entry.h}`;
    motionLabel.textContent = (motions.join(" · ") || "STILL").toUpperCase();
    slotLabel.textContent = entry.slot ? "TEXT SLOT" : "NO TEXT";
    if (location.hash !== `#${name}`) history.replaceState(null, "", `#${name}`);
    if (scroll) $(`.art-tile[data-name="${name}"]`, grid)?.scrollIntoView({ block: "nearest" });
  }

  function render() {
    const results = findIllustrations(state.query)
      .filter((name) => state.category === "all" || illustrationRegistry[name].category === state.category);
    count.textContent = String(results.length);
    if (!results.length) {
      grid.innerHTML = `<div class="empty"><b>No illustrations found.</b>Try a broader keyword or reset the group filter.</div>`;
      return;
    }
    grid.innerHTML = results.map((name) => {
      const entry = illustrationRegistry[name];
      const pressed = name === state.selected;
      return `<button class="art-tile" type="button" data-name="${name}" aria-pressed="${pressed}" title="${escapeHtml(entry.label)}">
        <span class="art-tile__art">${artDocument(name, { ...options(), width: 180 })}</span>
        <span class="art-tile__meta">
          <span class="art-tile__name">${name}</span>
          <span class="art-tile__cat">${categories.get(entry.category)?.label || entry.category}${entry.slot ? " · text" : ""}</span>
        </span>
      </button>`;
    }).join("");
    selectArt(results.includes(state.selected) ? state.selected : results[0]);
  }

  grid.addEventListener("click", (event) => {
    const tile = event.target.closest(".art-tile");
    if (tile) selectArt(tile.dataset.name);
  });

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.dataset.category;
    for (const button of $$(".chip", chips)) button.setAttribute("aria-pressed", String(button === chip));
    render();
  });

  search.addEventListener("input", () => {
    state.query = search.value;
    render();
  });

  textInput.addEventListener("input", () => {
    state.text = textInput.value.trim();
    render();
  });

  liveButton.addEventListener("click", () => {
    state.live = !state.live;
    liveButton.setAttribute("aria-pressed", String(state.live));
    render();
  });

  drawButton.addEventListener("click", () => {
    state.draw = !state.draw;
    drawButton.setAttribute("aria-pressed", String(state.draw));
    render();
  });

  // Rebuilding the drawings restarts their animations.
  replayButton.addEventListener("click", render);

  const fileOf = (name) => artDocument(name, { ...options(), background: "#101214", pad: 24 });

  $("#copy-art").addEventListener("click", () => copyText(fileOf(state.selected), `Copied ${state.selected}.svg`));
  $("#download-art").addEventListener("click", () => {
    downloadFile(`${state.selected}.svg`, fileOf(state.selected));
    showToast(`Downloaded ${state.selected}.svg`);
  });
  $("#copy-node").addEventListener("click", () => copyText(code.textContent, "Copied diagram node"));

  for (const button of $$("[data-copy-target]")) {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.copyTarget);
      if (target) copyText(target.textContent.trim());
    });
  }

  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash && illustrationRegistry[hash]) state.selected = hash;
  render();
  if (hash && illustrationRegistry[hash]) selectArt(hash, { scroll: true });

  // A link to another drawing on this page changes only the hash.
  window.addEventListener("hashchange", () => {
    const name = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!illustrationRegistry[name] || name === state.selected) return;
    if (!$(`.art-tile[data-name="${name}"]`, grid)) {
      state.query = search.value = "";
      state.category = "all";
      for (const button of $$(".chip", chips)) button.setAttribute("aria-pressed", String(button.dataset.category === "all"));
      state.selected = name;
      render();
    }
    selectArt(name, { scroll: true });
  });
}

initIllustrationExplorer();
