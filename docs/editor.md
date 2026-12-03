# Diagram editor

`editor/` is a reference editor for Dark Technical diagrams and org charts. It is a working tool and, at the same time, the example the `dark-technical-editor` skill builds from: a thin interface over the same renderer, validator and JSON specification the rest of the library uses.

```bash
npm run gallery          # or: npm run editor
# http://localhost:4173/editor/
```

It needs the local server because it loads ES modules. There is no build step and no dependency.

## What it does

| Area | Behaviour |
|---|---|
| Library | Every node type, drawn by the real renderer. Click to add. |
| Canvas | Select, Shift-select, drag on an 8 px grid, resize from the corner handle, connect from the side handle, pan on empty space, zoom with the wheel. |
| Properties | Label, subtitle, type, icon, accent, hover text, facts, link, position and size. For a connection: label, hover text, arrowhead, motion, sides, dashed, accent. For the diagram: title, description, size, language, build animation and presentation options. |
| Slides | Add, rename, reorder, delete. Set a slide's focus from the selection. |
| Org charts | “Add a direct report” under the selected card, and “Tidy” to arrange the hierarchy as a tree. |
| History | Undo and redo. The document is kept in the browser's local storage between visits. |
| Status | Valid, or the number of problems with the list one click away. |
| Open | A JSON file, or a bundled example. |
| Export | JSON, SVG, PNG and [interactive HTML](interactive.md). Preview opens the interactive page in a new tab. |

| Key | Action |
|---|---|
| `Ctrl Z`, `Ctrl Shift Z` | Undo, redo |
| `Ctrl D`, `Ctrl A` | Duplicate, select all |
| `Ctrl S` | Download the JSON |
| `Delete` | Remove the selection |
| Arrows, `Shift` + arrows | Move by 8 px, by 40 px |
| `+` `−` `0` | Zoom in, zoom out, fit |
| `Esc` | Close the menu, leave the field, clear the selection |

## How it is built

```text
editor/index.html      structure
editor/editor.css      styles, from the design tokens
editor/editor.js       pointer, keyboard and view state
src/editor/model.js    editing operations and undo history (pure, tested)
src/generator/layout.js  tidy tree layout
```

- **The specification is the document.** The canvas is `renderDiagram(spec)`, the status bar is `validateSpec(spec)`, saving is `JSON.stringify(spec)`.
- **Every change is a pure function.** `addNode`, `updateNode`, `moveNodes`, `resizeNode`, `duplicateNodes`, `removeNodes`, `connect`, `updateEdge`, `removeEdge`, `addReport`, `addSlide`, `updateSlide`, `moveSlide`, `removeSlide` take a specification and return a new one.
- **View state stays out of the document.** Selection, zoom and the open tab are never saved in the JSON.

```js
import * as M from "./src/editor/model.js";
import { layoutTree } from "./src/generator/layout.js";

let spec = M.emptySpec();
const lead = M.addNode(spec, "person", { x: 320, y: 80 });
spec = M.updateNode(lead.spec, lead.id, { label: "Head of Product", info: "Owns the roadmap." });
const report = M.addReport(spec, lead.id);       // card below, reporting line without arrowhead
spec = layoutTree(report.spec);                  // centred tree
```

The model has no DOM, so it also works in scripts and tests.

## Scope

The editor produces diagrams inside the design system. It has no free rotation, curves, per-node colours or rich text, and it never re-arranges nodes unless asked. Text is edited in the properties panel, not on the canvas.

Documents live in the browser and in the files you export. Nothing is uploaded.

## Extending it

Add the operation to `src/editor/model.js` with a test, then wire one entry in the `actions` map of `editor/editor.js` and a button with `data-act`. The skill at `.agents/skills/dark-technical-editor/` documents the architecture, the interaction rules, the interface classes and a minimal template for a new tool.

The gallery links to the editor from its navigation. Its pages are otherwise not part of the editor and are left unchanged by it.
