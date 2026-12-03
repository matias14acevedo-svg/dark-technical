# Template — editor screen

A starting point for a new canvas tool in the Dark Technical system. It is the reference editor reduced to its skeleton. Copy the three files from `editor/` when you want everything; use this when you want to understand or rebuild the core.

## Before writing code

- [ ] What is being edited: org chart, flow, architecture, another diagram type?
- [ ] Which node types go in the library, and in which groups?
- [ ] Which two or three actions are specific to this domain (add a report, add a branch, wrap in a group)?
- [ ] Which fields does the inspector show for a node and for a connection?
- [ ] Which exports are needed: JSON always; SVG, PNG, interactive HTML?

## Structure — `index.html`

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>[Tool name]</title>
  <link rel="stylesheet" href="../assets/css/tokens.css">
  <link rel="stylesheet" href="../editor/editor.css">
</head>
<body>
  <header class="ed-bar">
    <div class="ed-title">
      <span class="ed-eyebrow">[Tool name]</span>
      <input class="ed-title__input" type="text" data-field="title" aria-label="Diagram title">
    </div>
    <nav class="ed-tools" aria-label="Tools">
      <button class="ed-btn" type="button" data-act="undo" data-icon="arrow-left" aria-label="Undo" title="Undo · Ctrl Z"></button>
      <button class="ed-btn" type="button" data-act="redo" data-icon="arrow-right" aria-label="Redo" title="Redo · Ctrl Shift Z"></button>
      <span class="ed-sep" aria-hidden="true"></span>
      <button class="ed-btn" type="button" data-act="fit" data-icon="expand" aria-label="Fit to screen" title="Fit to screen · 0"></button>
      <button class="ed-btn ed-btn--text ed-btn--accent" type="button" data-act="export"><span data-icon="download"></span><span>Export</span></button>
    </nav>
  </header>

  <div class="ed-body">
    <aside class="ed-side ed-side--left" aria-label="Library"><div class="ed-pane" data-pane="shapes"></div></aside>
    <main class="ed-canvas" tabindex="0" aria-label="Diagram canvas"><div class="ed-stage"></div></main>
    <aside class="ed-side ed-side--right" aria-label="Properties"><div class="ed-inspector"></div></aside>
  </div>

  <footer class="ed-status">
    <button class="ed-status__state" type="button" data-act="problems"><i aria-hidden="true"></i><span data-status></span></button>
    <span data-selection></span>
  </footer>

  <script type="module" src="tool.js"></script>
</body>
</html>
```

## Behaviour — `tool.js`

```js
import { renderDiagram } from "../src/generator/render.js";
import { validateSpec } from "../src/generator/validate.js";
import { iconInline } from "../src/svg/icons.js";
import * as M from "../src/editor/model.js";

const $ = (selector, scope = document) => scope.querySelector(selector);
const stage = $(".ed-stage");

// 1. Document and view state.
const history = M.createHistory(M.emptySpec());
const ui = { selection: new Set(), draft: null, gesture: null };
const current = () => ui.draft || history.current();

// 2. The only way to change the document.
function commit(next) {
  ui.draft = null;
  history.push(next);
  render();
}

// 3. Everything on screen is derived from the specification.
function render() {
  const spec = current();
  stage.innerHTML = renderDiagram(M.staticSpec(spec), { interactive: true });
  const { ok, errors } = validateSpec(spec);
  $("[data-status]").textContent = ok ? "Valid specification" : `${errors.length} problem${errors.length === 1 ? "" : "s"}`;
  $("[data-selection]").textContent = ui.selection.size ? `${ui.selection.size} selected` : "";
  // …selection overlay and inspector go here.
}

// 4. Actions: one name, one function, used by buttons and shortcuts alike.
const actions = {
  undo: () => { history.undo(); render(); },
  redo: () => { history.redo(); render(); },
  delete: () => commit(M.removeNodes(history.current(), [...ui.selection])),
};
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-act]");
  if (button && actions[button.dataset.act]) actions[button.dataset.act]();
  const add = event.target.closest("[data-add]");
  if (add) {
    const { spec, id } = M.addNode(history.current(), add.dataset.add, { x: 320, y: 200 });
    ui.selection = new Set([id]);
    commit(spec);
  }
});

// 5. Gestures compute a draft from the specification at pointer-down.
const toDiagram = (event) => {
  const svg = stage.firstElementChild;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: point.x, y: point.y };
};
stage.addEventListener("pointerdown", (event) => {
  const node = event.target.closest("[data-node]");
  ui.selection = new Set(node ? [node.dataset.node] : []);
  ui.gesture = node ? { start: toDiagram(event) } : null;
  if (node) stage.setPointerCapture(event.pointerId);
  render();
});
stage.addEventListener("pointermove", (event) => {
  if (!ui.gesture) return;
  const point = toDiagram(event);
  ui.draft = M.moveNodes(history.current(), [...ui.selection], point.x - ui.gesture.start.x, point.y - ui.gesture.start.y);
  render();
});
stage.addEventListener("pointerup", () => {
  ui.gesture = null;
  if (ui.draft) commit(ui.draft);
});

// 6. Library and start. The reference editor draws a thumbnail per type instead of a name.
for (const type of ["rect", "decision", "person"]) {
  const button = document.createElement("button");
  button.className = "ed-shape";
  button.type = "button";
  button.dataset.add = type;
  button.textContent = type;
  $('[data-pane="shapes"]').append(button);
}
for (const holder of document.querySelectorAll("[data-icon]")) holder.innerHTML = iconInline(holder.dataset.icon, { size: 16, tone: "mono" });
render();
```

The reference `editor/editor.js` adds to this skeleton, in the same shape: a viewBox camera with pan and zoom, the selection overlay and handles, resize and connect gestures, the inspector, slides, menus, browser storage, exports and keyboard shortcuts.

## Order of work

1. Skeleton above: render, add, select, move, undo.
2. Camera: fit, wheel zoom, pan on empty drag.
3. Overlay: selection outline, then the resize and connect handles.
4. Inspector for a node, then a connection, then the diagram.
5. Domain actions, each as a tested function in `src/editor/model.js`.
6. Export menu and “Open”.
7. Keyboard shortcuts, then the status bar's problem list.
8. Browser check of every row in `references/interaction.md`, then `npm run check`.

## Rules

- Serve the page with `npm run gallery`; ES modules do not load from `file:`.
- Keep `tool.js` importing only from `../src/`. No packages, no CDN.
- Reuse `editor/editor.css`. Add a rule only for a component the kit does not have, using tokens.
- Leave `gallery/` and the existing pages as they are; a new tool is a new folder.
