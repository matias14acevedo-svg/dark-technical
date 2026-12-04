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
| Library | Every node type and preset, drawn by the real renderer, with search. Groups: text (heading, subheading, paragraph, eyebrow, animated, typewriter), geometry, basic shapes, cards, charts (bar, line, area, donut, progress), tables (key-value, data, matrix, RACI, roster), connectors, flow, system, notes and windows. Click to add. |
| Connectors | Fourteen styles. With a connection selected, a click restyles it; with two or more nodes selected, it connects them in order; otherwise it becomes the style of new connections. |
| Icons | Every registry icon, with search and a category filter. With one node selected, a click sets its icon; otherwise it adds an icon node. |
| Words | For text: choose Words or Sentences, pick chips, then a colour from the eight palette colours and a weight. Select all and Clear style. Below, appear by word, sentence, line or letter with fade, rise, ink or type, step and delay. |
| Play | Plays the animations on the canvas once (`P` or the toolbar), then returns to the static view. |
| Canvas | Select, Shift-select, drag on an 8 px grid, resize from the corner handle, connect from the side handle, pan on empty space, zoom with the wheel. |
| Properties | Label, subtitle, type, icon, accent, hover text, facts, link, position and size. For a connection: label, hover text, arrowhead, motion, sides, dashed, accent. For the diagram: title, description, size or page format, language, build animation and presentation options. Per type: text style, chart values and labels, table grid, people. Every node: appear on entry and delay. |
| Slides | Add, rename, reorder, delete. Set a slide's focus from the selection. |
| Text style | With a text selected, “Text style” shows the library text styles (Headline, Subheading, Paragraph, Label, Animated words, Typewriter). One click restyles that text — size, weight, font, colour, capitals, spacing and appear animation — and keeps its words, position and width. Animated words colours the second word only when the text has no coloured words yet. |
| Terminal lines | In “Lines”, `$ ` starts a command (accent prompt), `# ` a banner, and output lines keep a colour with `+ ` (accent), `* ` (strong white) or `~ ` (muted grey). Below, “Colour of each line” sets the same colours with one button per line. |
| Illustrations | The library groups Computers, Components, Network and space, and Buildings and energy, Security and errors, People, Office apps and App icons hold 107 line drawings (monitor, desktop tower, laptops, processors, graphics cards, memory, drives, routers, switches from 5 to 24 ports, access point, PoE injector, RJ45 connector, patch cable, wall jack, satellite dish, buildings, solar panel, battery, virus, antivirus, bug, error, no connection, firewall, people, support agent, office app windows…). Search finds them by brand or product too (Intel, AMD, NVIDIA, Starlink, MacBook, Cisco, Ubiquiti, Word, Excel, Teams…), but the drawings carry no logos: the office apps are windows that show the kind of work, with the app's name written in the title bar, and the office suite has its apps floating around a hub that takes the suite's name (365, for example). App icons are square tiles with an original drawing of each kind of app (Word finds the documents icon, Excel the spreadsheet, Teams the chat); put the app's name in the label. The inspector sets the drawing, Text on the drawing (a model name such as RTX 4090, a percentage on the battery, a name on a person or an app's name in its title bar; 54 drawings have room for it), the label under it, accent, Trace the lines when it appears, Moving parts (fans turn, lights blink, signals pulse, people blink, the bug wiggles) and, on switches, the enterprise router, the satellite router, the PoE injector and the wall jack, Ports that blink: a grid laid out like the device (odd ports on top on two-row switches) where you click the ports to show where to connect, with All and None. Picked ports turn lime and blink, the others dim; the first port picked also turns Moving parts on. The canvas stays still while you edit; Play shows the motion, and “Animations in the presentation” (or `A` in the presentation) turns every animation off. |
| Images | The Insert image button in the toolbar (`I`) and the Image card in the library upload a PNG, JPEG, GIF, WebP or SVG file (up to 12 MB); dropping files on the canvas or pasting an image does the same. Pictures are embedded in the document, scaled to 1600 px on the long side. The image inspector sets fit (whole image, or fill and crop), frame, Replace image and Palette from this image. |
| Palette | With nothing selected, “Diagram palette” changes the colours of the open document only, never the editor's: eight colour fields, Dark or Light, ready-made palettes (Blue and gold: #0A327A and #EAB424, kept exact in both modes), From an image… (takes the main colours of a picture and builds a harmonic, legible palette), the colours found (click for the main accent, Shift+click for the second) and Original palette. The palette is saved in the JSON as `theme` and travels with every export. |
| Presentation animations | “Animations in the presentation” off makes Preview and the interactive page change slides without camera moves or animation; viewers can switch it with the sparkles button or `A`. |
| Sheets | Several independent sheets in one document. Tabs under the canvas switch between them and `+` adds one. With nothing selected, the properties panel names the open sheet and duplicates, moves or deletes it. SVG and PNG export the open sheet; the ZIP holds every sheet in every format; the interactive page and Preview present every sheet in order. |
| Org charts | “Add a direct report” under the selected card, and “Tidy” to arrange the hierarchy as a tree. |
| History | Undo and redo. The document is kept in the browser's local storage between visits. |
| Status | Valid, or the number of problems with the list one click away. |
| Open | A JSON file, or a bundled example. |
| Export | JSON, SVG, PNG and [interactive HTML](interactive.md). SVG and PNG at the original size or fitted to 1:1, 16:9, 9:16, 3:4 or 4:5, and one ZIP with every format as SVG and PNG. Preview opens the interactive page in a new tab. |
| Language | English or Spanish, from the toolbar; the choice is remembered. Default labels of new nodes follow it; your own text never changes. |

| Key | Action |
|---|---|
| `Ctrl Z`, `Ctrl Shift Z` | Undo, redo |
| `Ctrl D`, `Ctrl A` | Duplicate, select all |
| `Ctrl S` | Download the JSON |
| `Delete` | Remove the selection |
| Arrows, `Shift` + arrows | Move by 8 px, by 40 px |
| `+` `−` `0` | Zoom in, zoom out, fit |
| `P` | Play the animations |
| `I` | Insert an image |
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
