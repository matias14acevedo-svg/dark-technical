# Editor architecture

Three layers, each replaceable without touching the others.

| Layer | Files | Knows about | Never does |
|---|---|---|---|
| Document model | `src/editor/model.js`, `src/generator/layout.js` | the JSON specification | touch the DOM, read the pointer, keep state |
| Rendering and rules | `src/generator/render.js`, `validate.js`, `interactive.js`, `src/svg/` | how a specification looks and when it is valid | know that an editor exists |
| Interface | `editor/index.html`, `editor.css`, `editor.js` | the DOM, the pointer, the keyboard, view state | draw nodes, change the specification directly |

The first two layers run in Node, which is why they are tested with `node --test` and no browser.

## State

```js
// The document: every version of the specification.
const history = M.createHistory(load() || M.emptySpec());

// The view: nothing here is ever saved in the document.
const ui = {
  selection: new Set(), // node ids
  edge: null,           // index of the selected connection
  view: null,           // { x, y, w, h } of the canvas viewBox
  snap: true,           // 8 px grid
  slide: null,          // slide open in the Slides tab
  draft: null,          // specification shown during a drag, before it is committed
  gesture: null,        // drag in progress
};
```

`history` exposes `current()`, `push(spec)`, `undo()`, `redo()`, `canUndo()`, `canRedo()` and `reset(spec)`. Pushing a specification equal to the current one is ignored, so a click without movement is not an undo step.

## One way in: `commit`

```js
function commit(next) {
  ui.draft = null;
  history.push(next);           // undo step
  save(history.current());      // browser storage, best effort
  dropStaleSelection();         // ids that no longer exist
  renderAll();                  // canvas, overlay, inspector, slides, status
}
```

Every action ends in `commit(M.someOperation(history.current(), …))`. Nothing else writes to the document. “Open” and “New” call `replace(spec)`, which resets the history first so undo cannot return to another file.

## Drafts: smooth drags, one undo step

A drag would create dozens of undo steps if every pointer move were committed. Instead:

1. `pointerdown` records the start position and the specification at that moment.
2. `pointermove` computes `ui.draft = M.moveNodes(start, ids, dx, dy)` from the **start** specification, never from the previous draft, and re-renders. Deltas do not accumulate rounding errors this way.
3. `pointerup` calls `commit(ui.draft)`. A press without movement commits nothing.

Resize and connect use the same three steps. `current()` returns the draft while one exists, so the canvas and inspector follow the drag.

## Rendering the canvas

```js
stage.innerHTML = renderDiagram(M.staticSpec(spec), { interactive: true });
```

- `staticSpec` removes motion, so the canvas does not replay a build animation on every keystroke. The saved document keeps its motion.
- `interactive: true` wraps elements in `<g data-node>`, `<g data-edge>` and `<g data-group>`. The editor finds what the pointer hit with `event.target.closest("[data-node]")`.
- The editor then appends, inside the same SVG so they share its coordinates: a page rectangle, a wide transparent stroke over each connection so thin lines are easy to hit, and one `<g class="ed-overlay">` for selection outlines and handles.
- Overlay strokes use `vector-effect: non-scaling-stroke` and handles are sized in screen pixels, so they look the same at any zoom.

Re-rendering the whole SVG on every change is intentional. It is simple, it is always correct, and a diagram of a few hundred nodes renders in milliseconds. Optimise only with a measurement in hand.

## The camera

The canvas is one SVG whose `viewBox` is the camera: `{ x, y, w, h }` in diagram units. The viewBox always has the aspect ratio of the stage, so one number is the scale: `stage.width / view.w`.

- Fit: frame the page with a margin.
- Zoom at the pointer: keep the diagram point under the cursor fixed while `w` and `h` change.
- Screen to diagram: `x = view.x + (clientX - stage.left) / scale`. Every gesture converts once at the edge and works in diagram units afterwards.

## The inspector

`inspectorModel()` returns plain data for the current scope: `edge`, `node`, `many` or `diagram`.

```js
{ scope: "node", id: "cto", heading: "Node",
  fields: [["Label", "label", "Chief Technology Officer"], ["Type", "type", "rect", { type: "select", options }], …],
  actions: [["report", "org-chart", "Add a direct report"], ["duplicate", "copy", "Duplicate"], ["delete", "trash", "Delete"]] }
```

`renderInspector()` builds controls from it. When the scope and the list of fields are unchanged it updates values in place, so the field being typed in keeps its focus and caret. One delegated `change` listener maps a control back to an operation by its scope and key.

Fields with their own grammar are converted at the edge: facts are edited as `Key: value` lines (`parseDetails` / `formatDetails`), terminal lines as text with `$ ` and `# ` prefixes.

## Exports

| Format | How |
|---|---|
| JSON | `JSON.stringify(spec, null, 2)`. Always available, even when the document is invalid. |
| SVG | `renderDiagram(spec, { fontFace })`, with the bundled fonts a diagram uses embedded as data URIs. |
| PNG | The SVG drawn on a canvas at up to 3×, capped at 16 megapixels. |
| Interactive HTML | `renderInteractive(spec, { fontFace })`: the page described by the `dark-technical-interactive` skill. |

SVG, PNG and HTML are refused while the document has validation errors, with a message that says how many.

## Tests to keep

- Each operation: result, and that the input is unchanged.
- Id rename updates connections and slides; removing a node removes its connections and its mentions in slides.
- `connect` refuses self-links, duplicates and unknown ends.
- History: no step for an unchanged document, redo cleared by a new change, limit respected.
- `layoutTree`: parents centred, unlinked nodes untouched, cycles do not hang, result is valid.
- The editor page imports only from `src/`, and every toolbar icon exists in the registry.
