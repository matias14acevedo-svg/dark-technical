# Template — interactive org chart

Use for an organization, team or ownership structure that people will explore or present. Replace every bracketed value with verified information. Leave a field out instead of guessing it.

## Facts to collect first

- Each unit or person: name, role or scope, who it reports to.
- For each one, the sentence that answers “what does this unit do”.
- Two to four facts per unit that readers ask for: head count, location, lead, on-call, contact.
- The order in which the structure should be explained.

## Specification

Write the nodes without `x` and `y`, then run `layoutTree()` once and save the result. Cards of 176 × 88 hold a two-line label and a subtitle.

```json
{
  "$schema": "../schema/diagram.schema.json",
  "title": "[Organization name]",
  "description": "[One sentence: what this chart shows and as of when.]",
  "lang": "en",
  "width": 1280,
  "height": 720,
  "motion": "build",
  "presentation": { "progressive": true },
  "nodes": [
    {
      "id": "lead", "label": "[Role]", "subtitle": "[Office]", "icon": "crown", "accent": true,
      "width": 288, "height": 88,
      "info": "[What this role is responsible for.]",
      "details": [["Reports to", "[Role]"], ["Direct reports", "[n]"]]
    },
    {
      "id": "dept-a", "label": "[Department]", "subtitle": "[Scope]", "icon": "code",
      "width": 176, "height": 88,
      "info": "[What this department does.]",
      "details": [["Teams", "[n]"], ["Lead", "[Name]"]]
    },
    {
      "id": "team-a1", "label": "[Team]", "subtitle": "[Scope]", "icon": "users",
      "width": 176, "height": 88,
      "info": "[What this team owns.]",
      "details": [["People", "[n]"]]
    }
  ],
  "edges": [
    { "from": "lead", "to": "dept-a", "arrow": false, "info": "Reporting line." },
    { "from": "dept-a", "to": "team-a1", "arrow": false, "info": "Reporting line." }
  ],
  "slides": [
    { "title": "[Leadership]", "notes": "[What the lead is accountable for.]", "focus": ["lead"] },
    { "title": "[Departments]", "notes": "[How the work is divided.]", "focus": ["lead", "dept-a"] },
    { "title": "[Department A]", "notes": "[What its teams do.]", "focus": ["dept-a", "team-a1"] },
    { "title": "[The whole organization]", "notes": "[Units and levels.]", "focus": [] }
  ],
  "annotations": [
    { "text": "[AS OF DATE · SOURCE]", "x": 48, "y": 672 }
  ]
}
```

## Layout and output

```js
import fs from "node:fs";
import { layoutTree } from "./src/generator/layout.js";
import { validateSpec } from "./src/generator/validate.js";

const draft = JSON.parse(fs.readFileSync("org.draft.json", "utf8"));
const spec = layoutTree(draft, { top: 88, gapX: 24, gapY: 96, margin: 48 });
const { ok, errors } = validateSpec(spec);
if (!ok) throw new Error(errors.join("\n"));
fs.writeFileSync("org.json", `${JSON.stringify(spec, null, 2)}\n`);
```

```bash
npm run generate -- org.json --interactive   # dist/org.interactive.html
npm run generate -- org.json --svg           # the same chart as a static SVG
```

## Rules

- Reporting lines have no arrowheads (`"arrow": false`) and leave the bottom of the parent to enter the top of the child. `layoutTree()` sets both ports.
- One accent card: the root, or the unit the chart is about.
- Dotted-line relationships are `"dashed": true` edges with an `info` that names the relationship. Add them after `layoutTree()`: the layout reads every edge as a parent-to-child link.
- A person's name, photo or contact detail is personal data: include it only when the user provides it for this purpose.
- If names or numbers are placeholders, keep an `ILLUSTRATIVE` annotation on the canvas.

A complete example is `examples/org-chart-interactive.json`.
