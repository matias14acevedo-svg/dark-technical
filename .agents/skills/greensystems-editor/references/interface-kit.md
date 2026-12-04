# Interface kit

The editor screen is built from a small set of classes in `editor/editor.css`. They use the design tokens in `assets/css/tokens.css` and the same visual grammar as the gallery: Carbon Black canvas, Graphite panels, hairline borders, mono uppercase labels, one lime accent. Compose new panels from these classes before writing new CSS.

## Screen

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ .ed-bar   brand · title · tools                                    60 px │
├──────────────┬────────────────────────────────────────┬──────────────────┤
│ .ed-side     │ .ed-canvas                             │ .ed-side         │
│ library      │   .ed-stage  (one SVG, the camera)     │ inspector        │
│ 248 px       │   fills the rest                       │ 304 px           │
├──────────────┴────────────────────────────────────────┴──────────────────┤
│ .ed-status   state · selection · pointer                           32 px │
└──────────────────────────────────────────────────────────────────────────┘
```

- Below 1080 px the side panels narrow to 200 and 260 px. Below 820 px the library hides and the inspector moves under the canvas.
- The page never scrolls; each panel scrolls on its own.
- The canvas background is the 64 px technical grid at 9% Technical Grey. The page being edited sits on it with a 1 px outline.

## Tokens used

| Role | Token |
|---|---|
| Screen and canvas background, input background | `--dt-canvas` |
| Side panels, menus, cards | `--dt-surface` |
| Hover fill, dividers inside a panel | `--dt-surface-raised` |
| Panel and control borders | `--dt-line-subtle` |
| Control border on hover | `--dt-line` |
| Icons, secondary text | `--dt-line-strong` |
| Primary text | `--dt-text` |
| Field labels, hints, status bar | `--dt-text-muted` |
| Selection, focus, primary action, active state | `--dt-accent` |
| Slide focus outline | `--dt-accent-secondary` |
| Invalid document indicator | `--dt-warning` |
| Fonts | `--dt-font-display`, `--dt-font-sans`, `--dt-font-body`, `--dt-font-mono` |

No other colour is declared, apart from the lighter lime the gallery's primary button already uses on hover. A new colour is a change to the design system and does not belong in an editor stylesheet.

## Components

| Class | Use |
|---|---|
| `.ed-bar` | Top bar. Brand on the left, document title, tools on the right. |
| `.ed-brand`, `.ed-brand__word`, `.ed-brand__mark` | The GreenSystems logo (`assets/brand/logo.svg`), and on narrow screens the square mark (`logo-mark.svg`), linking back to the gallery. |
| `.ed-title`, `.ed-eyebrow`, `.ed-title__input` | Mono eyebrow over the editable document title. |
| `.ed-tools`, `.ed-sep`, `.ed-zoom` | Tool group, 1 px separator, zoom percentage. |
| `.ed-btn` | 36 px square icon button with a hairline border. Hover, `aria-pressed="true"` and `aria-expanded="true"` turn the border and icon lime. |
| `.ed-btn--text` | Button with an icon and a mono uppercase label. |
| `.ed-btn--accent` | The one primary action of a bar: lime fill, dark text. |
| `.ed-btn--wide` | Full-width button for inspector actions. |
| `.ed-side`, `.ed-tabs`, `.ed-tab`, `.ed-pane` | Side panel with two tabs; the selected tab has a lime underline. |
| `.ed-group`, `.ed-label` | A titled section inside a pane. |
| `.ed-shapes`, `.ed-shape`, `.ed-shape__art`, `.ed-shape__name` | Two-column library grid; each tile shows a rendered thumbnail and its type name. |
| `.ed-canvas`, `.ed-stage` | Canvas host and the element that holds the SVG. |
| `.ed-heading`, `.ed-hint` | Inspector title and its one-line explanation. |
| `.ed-field`, `.ed-input` | A labelled control. Inputs, selects and textareas share `.ed-input`. |
| `.ed-row` | Two fields side by side (X and Y, width and height). |
| `.ed-check` | A checkbox with its label. |
| `.ed-rule` | 1 px divider between groups of fields. |
| `.ed-actions` | Stack of wide buttons at the end of the inspector. |
| `.ed-slide`, `.ed-slide__head`, `.ed-slide__num`, `.ed-slide__title`, `.ed-slide__count`, `.ed-slide__body`, `.ed-mini` | A slide in the list: number, title, focus count; when open, its fields and a row of small buttons. |
| `.ed-status`, `.ed-status__state`, `.ed-status__right` | Status bar. The state button has a dot: lime when valid, warning when not. |
| `.ed-card` | Floating surface: menus and toasts. 12 px radius, hairline border. |
| `.ed-menu`, `.ed-menu__label`, `.ed-item`, `.ed-item__mark`, `.ed-item__label`, `.ed-problem` | Dropdown menu. An item has a short mono mark (`SVG`, `PNG`) and a label. |
| `.ed-toast` | One-line message at the bottom centre; disappears on its own. |

## Canvas overlay

These are SVG elements the editor adds inside the diagram. Strokes do not scale with zoom.

| Class | Use |
|---|---|
| `.ed-page` | Outline of the exported area. |
| `.ed-hit` | 16 px transparent stroke over a connection, for the pointer. |
| `.ed-select` | Lime outline of a selected node. |
| `.ed-select--focus` | Dashed outline of a node in the open slide's focus. |
| `.ed-edge-select` | Wide translucent stroke under a selected connection. |
| `.ed-handle--resize`, `.ed-handle--connect` | Square corner handle and round side handle. |
| `.ed-wire` | Dashed line while a connection is being drawn. |

## Icons

Toolbar icons come from the registry with `iconInline(name, { size: 16, tone: "mono" })`. In markup, `data-icon="name"` on a button is filled at start-up.

| Action | Icon |
|---|---|
| Undo, redo | `arrow-left`, `arrow-right` |
| Zoom out, zoom in, fit | `minus`, `plus`, `expand` |
| Snap to grid | `grid` |
| Tidy the hierarchy, add a report | `org-chart` |
| Insert image, open, export, preview | `image`, `folder-open`, `download`, `monitor` |
| Duplicate, delete | `copy`, `trash` |
| Slide focus from selection, show focus | `target`, `eye` |
| Move a slide | `arrow-up`, `arrow-down` |

Use an icon for one meaning only. If no registry icon fits, use a text button; do not draw a new icon for one screen.

## Type

| Text | Style |
|---|---|
| Document title, inspector heading | display face, 600 |
| Field values, menu labels | body face, 13 px |
| Field labels, tabs, status bar, button labels, marks | mono, 9–10 px, uppercase, wide letter-spacing |

## Markup patterns

```html
<button class="ed-btn" type="button" data-act="fit" data-icon="expand" aria-label="Fit to screen" title="Fit to screen · 0"></button>

<button class="ed-btn ed-btn--text ed-btn--accent" type="button" data-act="preview">
  <span data-icon="monitor"></span><span>Preview</span>
</button>

<label class="ed-field"><span>Label</span><input class="ed-input" type="text" data-key="label"></label>

<div class="ed-row">
  <label class="ed-field"><span>X</span><input class="ed-input" type="number" step="8" data-key="x"></label>
  <label class="ed-field"><span>Y</span><input class="ed-input" type="number" step="8" data-key="y"></label>
</div>
```

One delegated listener on `document` handles every `[data-act]` button through the `actions` map, so a new button needs no listener of its own.
