# Interaction rules

An editor is judged by what happens under the pointer. These rules are what the reference editor implements; keep them when you extend it, and apply them when you build another canvas tool.

## Pointer

| Press on | Without moving | Dragging |
|---|---|---|
| A node | Selects it. With Shift, adds it to or removes it from the selection. | Moves every selected node together. |
| A connection | Selects it. | Nothing: a connection follows its nodes. |
| The corner handle of a selected node | — | Resizes from the bottom-right corner. |
| The side handle of a selected node | — | Draws a dashed wire. Release over another node to connect. |
| Empty canvas | Clears the selection. | Pans the view. |

- A press becomes a drag after 4 screen pixels. Below that it is a click, so a slightly shaky click never nudges a node.
- Capture the pointer on press, so a drag keeps working when the cursor leaves the canvas.
- Find the target with `closest("[data-node]")`, never with coordinates. The renderer already knows the true outline of each shape.
- Connections get a 16 px transparent stroke on top. A 1.5 px line is not a fair target.
- Handles appear only for a single selected node. With several nodes selected there is nothing to resize or connect from, so nothing is shown.
- Double-click on a node moves the keyboard focus to its label field. Text is edited in the inspector, not on the canvas, which keeps one place for text and avoids a second text renderer.

## Snapping

- Movement and size snap to 8 px, the spacing unit of the design system, so cards align without effort.
- Snap the **delta** of a move, not each node's position. Nodes that were aligned stay aligned, and a node that was deliberately off-grid keeps its offset.
- The grid button turns snapping off (1 px). Arrow keys always move by exactly 8 px, or 40 px with Shift.
- Minimum size is 24 × 24, the validator's minimum.

## Connections

- Connect by dragging from the source to the target. Direction is the direction of the drag.
- Refuse a link from a node to itself and a second link in the same direction between the same two nodes. A new connection is selected so its label and arrowhead can be set at once.
- Routing belongs to the generator: orthogonal, from border to border. The editor sets `fromPort` and `toPort` only when the person chooses a side in the inspector.
- When one end of a connection with hand-drawn `points` moves, drop the points and let it route again. When both ends move together, move the points with them.
- Org chart reporting lines are connections with `arrow: false`, from the bottom of the parent to the top of the child. “Add a direct report” and “Tidy” create them that way.

## Camera

- Wheel zooms at the pointer. `+` and `−` zoom at the centre. `0` fits the page.
- Zoom between 10% and 800%. Show the percentage next to the zoom buttons.
- Keep the page outline visible: a 1 px rectangle the size of the canvas, so the person sees what will be exported.
- Resizing the window keeps the centre of the view and its scale.

## Keyboard

| Key | Action |
|---|---|
| `Ctrl Z`, `Ctrl Shift Z` or `Ctrl Y` | Undo, redo |
| `Ctrl D` | Duplicate the selection, offset by 24 px, with the connections between the copies |
| `Ctrl A` | Select every node |
| `Ctrl S` | Download the JSON specification |
| `Delete` or `Backspace` | Remove the selected nodes or connection |
| Arrows | Move the selection by 8 px; with `Shift`, 40 px |
| `+` `−` `0` | Zoom in, zoom out, fit |
| `Esc` | Close the open menu, then leave the field, then clear the selection |

Shortcuts do nothing while the focus is in a text field, except `Esc` and `Ctrl S`. Undo inside a field is the browser's own text undo.

## Feedback

- Selection is a lime outline 4 px outside the node. A selected connection is a wide translucent lime stroke under the line.
- The focus of the open slide is a dashed outline in the secondary lime, so it is never confused with the selection.
- The status bar always says whether the document is valid. Problems are a count that opens the list; they are never a blocking dialog.
- Confirmations are a short toast at the bottom (“Fix 2 problems before exporting”). No modal dialogs for anything that can be undone.
- Deleting needs no confirmation because undo exists. Opening a file replaces the document and resets the history, which is the one moment to be explicit about.

## Accessibility

- Every toolbar button has an `aria-label` and a `title` with its shortcut. Toggle buttons expose `aria-pressed`; buttons that open a menu expose `aria-expanded`.
- Tabs use `role="tab"` and `aria-selected`. The canvas is focusable and labelled.
- Everything that can be done with a drag can be done from the keyboard and the inspector: position and size are number fields, connections can be removed with `Delete`, slides have buttons.
- Respect `prefers-reduced-motion`: the canvas is static while editing, and menus appear without transitions.
- Focus rings are a 1.5 px lime outline with a 2 px offset. Do not remove outlines; text fields show focus with a lime border instead.

## What an editor of this kind does not do

- No free rotation, no free-form curves, no per-node colours. The design system has one accent and orthogonal lines; an editor that offered more would produce diagrams outside the system.
- No text editing on the canvas, no rich text. Labels are plain strings.
- No auto-layout on every change. Layout is an explicit action (“Tidy”), because moving what a person placed by hand is the fastest way to lose their trust.
- No accounts, no network. A document is a file.
