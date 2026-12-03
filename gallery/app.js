import {
  iconInline,
  iconSvg,
  iconCategories,
  iconRegistry,
  iconNames,
  findIcons,
} from "../src/svg/icons.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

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

function renderPillars() {
  for (const slot of $$("[data-icon-slot]")) {
    const name = slot.dataset.iconSlot;
    if (!iconRegistry[name]) continue;
    slot.innerHTML = iconInline(name, { size: 28, color: "currentColor", title: iconRegistry[name].label });
  }
}

function renderPreview() {
  const host = $("[data-icon-preview]");
  if (!host) return;
  const featured = [
    "database", "cloud", "shield", "network", "workflow", "chart-line",
    "sparkles", "git-branch", "server", "user", "rocket", "activity",
    "file-text", "cpu", "lock", "globe", "terminal", "team",
    "histogram", "target", "layers", "code", "clock", "prompt",
  ];
  host.innerHTML = featured.map((name) => {
    const meta = iconRegistry[name];
    if (!meta) return "";
    return `<a class="icon-cell" href="icons.html#${name}" title="${meta.label}">${iconInline(name, {
      size: 24,
      color: "currentColor",
      title: meta.label,
    })}</a>`;
  }).join("");
}

function initCopyButtons() {
  for (const button of $$("[data-copy-target]")) {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.copyTarget);
      if (!target) return;
      copyText(target.textContent.trim());
    });
  }
}

function initIconExplorer() {
  const grid = $("#icon-grid");
  if (!grid) return;

  const search = $("#icon-search");
  const chips = $("#category-chips");
  const count = $("#icon-count");
  const size = $("#icon-size");
  const sizeOutput = $("#icon-size-output");
  const preview = $("#inspector-preview");
  const categoryLabel = $("#inspector-category");
  const nameLabel = $("#inspector-name");
  const description = $("#inspector-desc");
  const keywords = $("#inspector-keywords");
  const code = $("#inspector-code");
  const copyButton = $("#copy-icon");
  const downloadButton = $("#download-icon");

  const categoryNames = new Map(iconCategories.map((category) => [category.id, category.label]));
  const categoryDescriptions = new Map(iconCategories.map((category) => [category.id, category.description]));
  const state = {
    query: "",
    category: "all",
    size: Number(size?.value) || 28,
    selected: "database",
  };

  if (!iconRegistry[state.selected]) state.selected = iconNames[0];

  chips.innerHTML = [
    `<button class="chip" type="button" data-category="all" aria-pressed="true">All · ${iconNames.length}</button>`,
    ...iconCategories.map((category) => {
      const total = iconNames.filter((name) => iconRegistry[name].category === category.id).length;
      return `<button class="chip" type="button" data-category="${category.id}" aria-pressed="false">${category.label} · ${total}</button>`;
    }),
  ].join("");

  function selectIcon(name) {
    const meta = iconRegistry[name];
    if (!meta) return;
    state.selected = name;
    for (const tile of $$(".icon-tile", grid)) {
      tile.setAttribute("aria-pressed", String(tile.dataset.name === name));
    }
    preview.innerHTML = iconInline(name, {
      size: 72,
      color: "currentColor",
      title: meta.label,
    });
    categoryLabel.textContent = categoryNames.get(meta.category) || meta.category;
    nameLabel.textContent = meta.label;
    description.textContent = `${categoryDescriptions.get(meta.category) || ""} Keywords: ${meta.keywords.join(", ")}.`;
    keywords.innerHTML = meta.keywords.map((keyword) => `<span>${keyword}</span>`).join("");
    code.textContent = `icon("${name}", { x: 0, y: 0, size: ${state.size} })`;
  }

  function render() {
    const results = findIcons(state.query, state.category);
    count.textContent = String(results.length);
    if (!results.length) {
      grid.innerHTML = `<div class="empty"><b>No icons found.</b>Try a broader keyword or reset the category filter.</div>`;
      return;
    }
    grid.innerHTML = results.map((name) => {
      const meta = iconRegistry[name];
      const pressed = name === state.selected;
      return `<button class="icon-tile" type="button" data-name="${name}" aria-pressed="${pressed}" title="${meta.label}">
        ${iconInline(name, { size: state.size, color: "currentColor", title: meta.label })}
        <span class="icon-tile__name">${name}</span>
        <span class="icon-tile__cat">${meta.category}</span>
      </button>`;
    }).join("");
    if (!results.includes(state.selected)) {
      selectIcon(results[0]);
    } else {
      selectIcon(state.selected);
    }
  }

  grid.addEventListener("click", (event) => {
    const tile = event.target.closest(".icon-tile");
    if (!tile) return;
    selectIcon(tile.dataset.name);
  });

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.dataset.category;
    for (const button of $$(".chip", chips)) {
      button.setAttribute("aria-pressed", String(button === chip));
    }
    render();
  });

  search.addEventListener("input", () => {
    state.query = search.value;
    render();
  });

  size.addEventListener("input", () => {
    state.size = Number(size.value);
    sizeOutput.textContent = size.value;
    render();
  });

  copyButton.addEventListener("click", () => {
    const svg = iconSvg(state.selected, { color: "#F3F5F5", accent: "#B9F21D" });
    copyText(svg, `Copied ${state.selected}.svg`);
  });

  downloadButton.addEventListener("click", () => {
    const svg = iconSvg(state.selected, { color: "#F3F5F5", accent: "#B9F21D" });
    downloadFile(`${state.selected}.svg`, svg);
    showToast(`Downloaded ${state.selected}.svg`);
  });

  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash && iconRegistry[hash]) state.selected = hash;

  render();
}

// One-shot SVG animations restart when the image is requested again.
function initReplay() {
  for (const button of $$("[data-replay]")) {
    button.addEventListener("click", () => {
      const image = document.getElementById(button.dataset.replay);
      if (!image) return;
      const source = image.getAttribute("src").split("?")[0];
      image.setAttribute("src", `${source}?replay=${Date.now()}`);
    });
  }
}

renderPillars();
renderPreview();
initReplay();
initCopyButtons();
initIconExplorer();
