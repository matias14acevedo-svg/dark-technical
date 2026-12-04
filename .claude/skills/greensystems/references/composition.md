# Composition

Composition is the argument. The reader should understand what the diagram is, where to start, and what matters before reading every label.

## Standard poster layout

```text
┌──────────────────────────────────────────────────────────┐
│  eyebrow                                      mark/date   │  header
│  DISPLAY TITLE                                           │
│  One sentence of scope.                                  │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  groups / layers / lanes                                 │  content
│  nodes and orthogonal connectors                         │
│                                                          │
├──────────────────────────────────────────────────────────┤
│  legend / notes                              page mark   │  footer
└──────────────────────────────────────────────────────────┘
```

- Header: 120–190 px. Eyebrow 10 px mono, title 32–44 px display, description 13–15 px.
- Content: the remaining space, with 40–72 px side margins.
- Footer: 40–64 px, 9–10 px mono, muted.

## Reading direction

Choose one direction and keep it:

- **Left → right:** processes, request flows, pipelines, timelines.
- **Top → bottom:** hierarchy, layers, dependency trees.
- **Centre → out:** network maps and ecosystems, sparingly.
- **Grid:** dashboards, comparisons, icon sheets.

If the diagram mixes directions, label the axes or use lanes.

## Hierarchy patterns

### Layer stack

Three to four horizontal bands, each with a mono label on the left or top-left. Use for architecture, platforms, and operating models. Keep band heights equal unless content demands otherwise.

### Hub and spoke

One central node, 3–7 satellites. Use for ecosystems and integrations. Limit to one ring; two rings become a hairball.

### Swimlanes

Two to four lanes, each named for an owner. Use for cross-functional processes. Place the lane label in a tab at the top-left. Do not use swimlanes when all steps belong to one owner.

### Matrix

Rows and columns with consistent cell sizes. Use for comparisons and responsibility maps. Add row/column headers in mono. Avoid more than 6 × 6 cells in a poster.

### Timeline

A single horizontal axis with event markers. Use evenly spaced intervals when time is uniform; use true proportional spacing when durations matter and label the scale.

## Focal point

Every composition needs one focal point:

- The active path in a flow.
- The system under change in an architecture.
- The decision in a process.
- The headline metric in a dashboard.
- The selected icon in a sheet.

Use lime, size, or isolation for the focal point — not all three.

## Whitespace

- Leave at least one empty “breathing” quadrant or band.
- Do not expand nodes to fill available width.
- Keep a 24 px minimum gap between a connector label and any node.
- If the canvas feels full, remove a node before shrinking the type.

## Balance

- Distribute visual weight across the canvas; avoid a heavy top-left and empty bottom-right.
- Put the legend opposite the visual weight.
- Align the footer to the same margins as the content.
- Use corner brackets or a thin frame only on posters, never on dense diagrams.

## Multi-panel pages

For infographics and dashboards:

- 12-column grid, 16 px gutters.
- One primary panel spanning 7–8 columns; supporting panels 4–5 columns.
- Repeat the same card header pattern across panels.
- Keep chart heights equal within a row.
- Do not mix more than two chart types per row.

## Edge cases

- **Wide labels:** wrap to two lines, then truncate with an ellipsis. Never shrink below 11 px to fit.
- **Many siblings:** switch from a tree to a grouped list or a matrix.
- **Cycles:** route the return edge around the outside with a dashed line and label it.
- **External systems:** place them outside the main boundary, connected by one labelled interface.
- **Empty states:** show a quiet placeholder, not a fake metric.

## Anti-patterns

- Centring everything.
- Equal emphasis on every node.
- Decorative frames around already-bordered cards.
- Legends inside the flowchart area.
- Connectors crossing labels.
- Posters with no title or context.
- “Sample” data presented as real.
