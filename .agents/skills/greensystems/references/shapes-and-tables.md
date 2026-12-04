# Shapes and tables

The core primitives (`rect`, `decision`, `event`, `database`, `hexagon`, `entity`) cover most diagrams. The extended catalogue adds twenty shapes with fixed meanings and four tables for the facts a diagram cannot carry.

## Shapes

Every shape takes its bounding box and a label:

```js
import { shape, shapeCatalog } from "../src/svg/index.js";

shape("document", 120, 80, 180, 72, "Approval record");
shape("queue", 120, 200, 200, 68, "Provisioning queue", { subtitle: "FIFO", accent: true });
shape("block-arrow", 120, 320, 160, 60, "Migrate", { direction: "left" });
```

Options shared by all shapes: `accent` (lime outline), `subtitle` (mono line under the label), `fill`, `stroke`, `dash`, `size` (label size, default 13). Named functions exist too (`parallelogram`, `documentShape`, `multiDocument`, `manualInput`, `offPage`, `blockArrow`, …) and take the same arguments.

### Flow

| Id | Meaning | Use it for | Do not use it for |
|---|---|---|---|
| `parallelogram` | data in / out | inputs, outputs, data handed to a step | processing steps |
| `trapezoid` | manual operation | a step a person performs by hand | automated steps |
| `manual-input` | typed or keyed data | forms, prompts, operator entry | any other input |
| `document` | document | reports, contracts, exported files | databases |
| `multi-document` | document set | batches, packets, attachments | a single file |
| `subprocess` | predefined process | a step detailed in another diagram | ordinary steps |
| `stadium` | start / end | terminators with a readable label | steps in the middle |
| `delay` | wait | timers, approval queues, cooling-off periods | decisions |
| `off-page` | continues elsewhere | a link to another page or diagram | the end of a process |
| `merge` | merge / extract | several paths joining into one | decisions |
| `octagon` | stop / hard gate | blocking controls, mandatory reviews | ordinary end states |
| `step` | phase | chevron chains for stages and roadmaps | flow with branches |
| `block-arrow` | major direction | emphasised movement between zones | ordinary connectors |

`step` takes `first: true` for the opening step of a chain (flat left edge). `block-arrow` takes `direction`: `right`, `left`, `up`, `down` or `both`.

### System

| Id | Meaning | Use it for |
|---|---|---|
| `cloud` | external network | internet, SaaS, third-party platforms |
| `queue` | queue or stream | message buses, topics, buffers |
| `card` | record | tickets, cases, single records |

### Annotation

| Id | Meaning | Use it for |
|---|---|---|
| `note` | annotation | assumptions, caveats, explanations |
| `callout` | comment | a remark that points at one element |
| `bracket` | span | grouping rows or nodes under one label |

`bracket` uses the width as its depth (about 10 px) and takes `side: "left"` or `"right"`. The label sits outside the bracket.

### People

| Id | Meaning | Use it for |
|---|---|---|
| `actor` | person or role | external users and roles outside the hierarchy |

Inside an org chart use `personCard` and `teamCard`. `actor` is for people the chart does not own: customers, auditors, vendors.

### Rules

- One meaning per shape, everywhere in the document. If a reader has to check a legend for a parallelogram, the diagram failed.
- A diagram rarely needs more than five shape types. Reach for a new shape only when the meaning is different.
- Size siblings alike: 160–200 × 60–76 px for flow shapes.
- At most one accent shape per row, usually the outcome.
- In the generator, connectors end on the outline of slanted and curved shapes, not on the bounding box.
- Annotation shapes never receive connectors, except a `callout` tail pointing at its subject.

## Tables

All tables share one frame: a graphite card, a Dark Steel header band and dividers, Silver for secondary text, white for the row label. `tableHeight(rows, { rowHeight, headerHeight })` returns the height before you render, for layout.

### Comparison matrix

```js
matrixTable(88, 214, {
  width: 680,
  corner: "Capability",
  columns: ["Basic", "Team", "Enterprise"],
  highlight: 1,
  rows: [
    { label: "Org chart export", cells: [true, true, true] },
    { label: "Single sign-on", cells: [false, "partial", true] },
    { label: "Seats", cells: ["5", "50", "500"] },
  ],
});
```

A cell is `true` (lime check), `false` (grey dash), `"partial"` (silver ring) or a short string. `highlight` marks one recommended column. Keep it to seven columns and twelve rows; beyond that, split the table.

### RACI matrix

```js
raciMatrix(832, 214, {
  width: 680,
  roles: ["Lead", "Design", "Platform", "Support"],
  legend: true,
  tasks: [
    { label: "Define the structure", assign: ["A", "R", "C", "I"] },
    { label: "Publish the diagram", assign: ["I", "C", "A", "R"] },
  ],
});
```

- R is Responsible (does the work), A is Accountable (owns the outcome), C is Consulted, I is Informed.
- Exactly one A per row. More than one means nobody is accountable.
- At least one R per row. R and A may be the same role: write `A`.
- An empty cell is correct when a role is not involved. Never fill a cell to make the table look complete.
- `legend: true` draws the key under the table and adds 26 px.
- Pair it with an org chart: the chart shows reporting lines, the RACI shows who decides.

### Key-value sheet

```js
keyValueTable(88, 504, [
  ["Owner", "Platform team"],
  ["Runtime", "Node 18 or newer"],
  { key: "Status", value: "Active", accent: true },
], { width: 420, title: "Service sheet" });
```

Use it next to the node it describes, or inside a window. One accent value at most.

### Roster

```js
rosterTable(572, 504, [
  { name: "Ada Moreno", role: "Head of Platform", team: "Platform", location: "Santiago", status: "active", lead: true },
  { name: "Bruno Díaz", role: "Site reliability", team: "Platform", location: "Santiago" },
], { width: 940, columns: ["role", "team", "location"] });
```

`lead: true` gives the avatar a lime ring; `status: "active"` gives a lime dot. Initials come from the name. Names, roles and locations are personal data: use only what the user provided, and never invent people.

### In the generator

A `table` node renders a key-value sheet: `label` is the title and `rows` are `[key, value]` pairs or `{ key, value, accent }`. Size it as `height ≈ 34 + 28 × rows`. Matrix, RACI and roster tables are library components; compose them in a script.

## Checks

- [ ] Every shape is used for its catalogue meaning.
- [ ] No more than five shape types in one diagram.
- [ ] Each RACI row has exactly one A and at least one R.
- [ ] Table values come from the user or are marked illustrative.
- [ ] No table cell is truncated with an ellipsis the reader needs.
- [ ] Lime marks only the recommended column, the accountable role, a key value or an active person.
