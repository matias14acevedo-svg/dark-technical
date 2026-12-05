# Diagram editor

`editor/` is a reference editor for GreenSystems diagrams and org charts. It is a working tool and, at the same time, the example the `greensystems-editor` skill builds from: a thin interface over the same renderer, validator and JSON specification the rest of the library uses.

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
| Words | For text: choose Words or Sentences, pick chips, then a colour from the eight palette colours and a weight. Select all and Clear style. Below, appear by word, sentence, line or letter with fade, rise, ink, type, scramble, mask (colour flowing inside the letters), marquee, variable weight or split letters, step, delay and duration (for a marquee, seconds per pass). |
| Play | Plays the animations on the canvas once (`P` or the toolbar), then returns to the static view. |
| Canvas | Select, Shift-select, drag on an 8 px grid, resize from the corner handle, connect from the side handle, pan on empty space, zoom with the wheel. |
| Phone and tablet | Up to 820 px wide (and on a phone on its side) the canvas takes the screen and a dock at the bottom switches between Library, Canvas and Properties (its arrow folds the open panel away and brings it back), which open as a sheet under the canvas (beside it on a phone on its side). The toolbar becomes one row of evenly sized buttons that always fits the screen (undo, redo, fit, play, open, export, More and Preview); zoom, snap, tidy, image and the language wait in “More”. The bar keeps clear of the notch. One finger works like the mouse; two fingers pinch to zoom and drag to pan. What you add from the library appears in the middle of the canvas with its properties open; a double tap on a node opens its properties; a dot on Properties shows that something is selected. Handles are bigger for fingers, fields use 16 px text so the phone does not zoom in, and menus such as Export open as a sheet above the dock. The canvas keeps its zoom and centre when a panel opens. |
| Properties | Label, subtitle, type, icon, accent, hover text, facts, link, position and size. For a connection: label, hover text, arrowhead, motion, delay and duration, thickness in px (empty = 1.6, or 2 for an accent; arrowheads grow with lines over 2 px), neon glow in a palette colour (Electric Lime, Lime Dark, Technical White or Silver), label text size, sides, dashed, accent. For the diagram: title, description, size or page format, language, build animation, presentation options and the video and GIF length of the sheet (empty = automatic, from the animations). Per type: text style, chart values and labels, table grid, people; charts, tables, rosters, key-value tables, windows and terminals also take a text size in % (100 = as designed). Every node: appear on entry, delay and duration (how long its entrance or tracing lasts; empty = the animation's own length). |
| Slides | Add, rename, reorder, delete. Set a slide's focus from the selection. |
| Text style | With a text selected, “Text style” shows the library text styles (Headline, Subheading, Paragraph, Label, Animated words, Typewriter). One click restyles that text — size, weight, font, colour, capitals, spacing and appear animation — and keeps its words, position and width. Animated words colours the second word only when the text has no coloured words yet. |
| Typeface from a file | In a text's Typeface menu, “+ Add typeface from file…” loads a .ttf, .otf, .woff or .woff2 (up to 20 MB). Its family name is read from the file, it appears in the menu as “From file — name” and the text uses it. The file stays in this browser (IndexedDB) and is never uploaded; SVG, PNG, ZIP and the interactive page embed it when the drawing uses it. “Remove … from this browser” takes it out; where the file is not loaded the text falls back to the body face and the menu says so. |
| Terminal lines | In “Lines”, `$ ` starts a command (accent prompt), `# ` a banner, and output lines keep a colour with `+ ` (accent), `* ` (strong white) or `~ ` (muted grey). Below, “Colour of each line” sets the same colours with one button per line. |
| Illustrations | The library groups Computers, Components, Network and space, Servers, data and code, Buildings and energy, Security and errors, People, Photos, video and music, Tools and vehicles, Office apps and App icons hold 150 line drawings (monitor, desktop tower, laptops, processors, graphics cards, memory, drives, routers, switches from 5 to 24 ports, access point, PoE injector, RJ45 connector, patch cable, wall jack, satellite dish, buildings, solar panel, battery, virus, antivirus, bug, error, no connection, firewall, people, support agent, office app windows, servers, databases, code files, terminals, cameras, music, headphones, USB drives, screwdrivers, safety helmet, electric car and pickup…). Search finds them by brand or product too (Intel, AMD, NVIDIA, Starlink, MacBook, Cisco, Ubiquiti, Word, Excel, Teams, Python, Tesla, Cybertruck, iPhone, Android…), but the drawings carry no logos: the office apps are windows that show the kind of work, with the app's name written in the title bar, and the office suite has its apps floating around a hub that takes the suite's name (365, for example). App icons are square tiles with an original drawing of each kind of app (Word finds the documents icon, Excel the spreadsheet, Teams the chat); put the app's name in the label. The inspector sets the drawing, Text on the drawing (a model name such as RTX 4090, a percentage on the battery, a name on a person or an app's name in its title bar; the code file takes the language, PY, JS or SQL, and the audio and video files MP3 or MP4; 64 drawings have room for it), the label under it, accent, Trace the lines when it appears, Moving parts (fans turn, lights blink, signals pulse, people blink, the bug wiggles) and, on switches, the enterprise router, the satellite router, the PoE injector and the wall jack, Ports that blink: a grid laid out like the device (odd ports on top on two-row switches) where you click the ports to show where to connect, with All and None. Picked ports turn lime and blink, the others dim; the first port picked also turns Moving parts on. The canvas stays still while you edit; Play shows the motion, and “Animations in the presentation” (or `A` in the presentation) turns every animation off. |
| Images | The Insert image button in the toolbar (`I`) and the Image card in the library upload a PNG, JPEG, GIF, WebP or SVG file (up to 12 MB); dropping files on the canvas or pasting an image does the same. Pictures are embedded in the document, scaled to 1600 px on the long side. The image inspector sets fit (whole image, or fill and crop), frame, Replace image and Palette from this image. |
| Palette | With nothing selected, “Diagram palette” changes the colours of the open document only, never the editor's: eight colour fields, Dark or Light, ready-made palettes (Blue and gold: #0A327A and #EAB424, kept exact in both modes), From an image… (takes the main colours of a picture and builds a harmonic, legible palette), the colours found (click for the main accent, Shift+click for the second) and Original palette. The palette is saved in the JSON as `theme` and travels with every export. |
| Presentation animations | “Animations in the presentation” off makes Preview and the interactive page change slides without camera moves or animation; viewers can switch it with the sparkles button or `A`. |
| Sheets | Several independent sheets in one document. Tabs under the canvas switch between them and `+` adds one. With nothing selected, the properties panel names the open sheet and duplicates, moves or deletes it. SVG and PNG export the open sheet; the ZIP holds every sheet in every format; the interactive page and Preview present every sheet in order. Next to the tabs, the format button shows the sheet's format (16:9, 9:16, 1:1, 3:4, 4:5, or its size) and opens a menu that turns the sheet into another format to work in it: the sheet takes the format's size and, with “Fit the content to the new format” on, the content is centred and, if it does not fit, shrunk as one block (boxes, text sizes, routes and groups). The Page format field in the properties does the same. |
| Org charts | “Add a direct report” under the selected card, and “Tidy” to arrange the hierarchy as a tree. |
| History | Undo and redo. The document is kept in the browser's local storage between visits, unless “Start with an empty canvas on every visit” is on in the Open menu: then the saved design is deleted when you leave the editor and every visit starts empty. |
| Status | Valid, or the number of problems with the list one click away. |
| Open | A JSON file, a bundled example, or an announcement template: scheduled maintenance, new system available, phishing alert and service disruption, in the editor's language. Each template has two animated sheets, a 9:16 story (1080 × 1920, with the top 220 px and bottom 340 px left clear for phone apps) and a 1:1 post (1080 × 1080). Facts are written as [placeholders] in brackets, to be replaced with the real details. |
| Export | JSON, SVG, PNG, PDF, video, GIF and [interactive HTML](interactive.md). SVG, PNG, PDF, video and GIF at the original size or fitted to 1:1, 16:9, 9:16, 3:4 or 4:5, and one ZIP with every format as SVG and PNG. Video gives the open sheet's animations at up to 30 frames per second with the long side at 1920 px (encoded frame by frame where the browser can; see below): MP4 where the browser can (Chrome, Edge, Safari), WebM otherwise (Firefox). It lasts as long as the animations plus a short hold (3 to 60 s, with a 0.8 s still opening); keep the tab open while it records. Reduced motion does not apply to the video file. **Instagram Reels** and **Instagram Story** export the open sheet as a vertical 1080 × 1920 MP4 at 30 frames per second (H.264, with AAC sound when the sheet has sound on), fitted inside a safe margin so the app's own bars, buttons and caption do not cover it: Reels keeps 220 px clear at the top, 420 px at the bottom, 140 px on the right (the button column) and 60 px on the left; Story keeps 250 px at the top and bottom and 60 px at the sides. A Story lasts at most 60 s. Where the browser can encode H.264 (Chrome, Edge, and other browsers with WebCodecs), every video, Reels and Story is encoded frame by frame: each frame is drawn at its exact moment, so the file never drops or repeats a frame on a slow machine, at about 16 Mbit/s, with a key frame every 2 s and the index at the front of the file; the motion sounds are rendered offline and encoded as AAC. Elsewhere the browser's recorder films the sheet in real time as before (and may give WebM, which Instagram may not accept). GIF draws the same animations frame by frame at exact moments (not in real time), with the long side at 720 px, about 14 frames per second and one palette of up to 256 colours; it loops, holds the finished sheet for 1.5 s and plays where video does not, such as mail, chat and intranet pages. PDF puts every sheet in one file, one page each, the page the size of the sheet (or of the chosen format) at 96 px to the inch, the picture at twice the size and stored without loss; animations show finished. Preview opens the interactive page in a new tab. |
| Language | English or Spanish, from the toolbar (in “More” when the window is narrower than 1240 px); the choice is remembered. Default labels of new nodes follow it; your own text never changes. |
| Narrow windows | The toolbar never pushes the title out: below 1240 px snap, tidy, image and the language move into “More” (the sliders button, which lists only the tools the bar is hiding), below 1080 px the logo becomes its mark and the zoom readout hides, and below 1000 px Preview keeps only its icon. |
| Your own music | With nothing selected, “Background music” ends with “+ Upload my own music…”: pick an MP3, M4A, AAC, WAV, OGG, Opus, FLAC or WebM file (up to 40 MB). It is kept in this browser (IndexedDB), never uploaded, and listed as “My music — Name”; the document saves `"music": "file:Name"`. It plays under Play and goes into video, Reels, Story, the HTML export and Preview, looped with a fade in and out; “Music volume, %” sets its level. “Remove … from this browser” deletes it. In another browser the menu shows it as not in this browser until it is uploaded again. Use only music you have the rights to. |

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

Add the operation to `src/editor/model.js` with a test, then wire one entry in the `actions` map of `editor/editor.js` and a button with `data-act`. The skill at `.agents/skills/greensystems-editor/` documents the architecture, the interaction rules, the interface classes and a minimal template for a new tool.

The gallery links to the editor from its navigation. Its pages are otherwise not part of the editor and are left unchanged by it.
