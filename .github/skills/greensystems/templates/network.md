# Network map template

## When to use

Ecosystems, integrations, dependency graphs, and many-to-many relationships. Not for reporting lines or sequential processes.

## Structure

1. Header: network name, scope, date.
2. Central hub or a small set of hubs.
3. 3–7 satellites, grouped by domain if needed.
4. Labelled relationships.
5. Legend for relationship types.
6. Footer: source and boundary note.

## Content prompts

- What is the centre of gravity?
- Which relationships are directional?
- Which links are critical vs incidental?
- What is inside vs outside the boundary?
- Which nodes are external?

## Layout

- Canvas: 1200 × 800 or 1600 × 900.
- Hub: 180–220 px wide.
- Satellite: 160–200 px wide.
- Radial distance: 220–300 px.
- Use orthogonal or gently curved connectors; no random diagonals.
- Keep labels on the outside of the ring.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const satellites = [
  { x: 600, y: 150, label: "Identity", icon: "shield" },
  { x: 950, y: 320, label: "Billing", icon: "chart-line" },
  { x: 840, y: 640, label: "Events", icon: "workflow" },
  { x: 360, y: 640, label: "Storage", icon: "database" },
  { x: 250, y: 320, label: "Clients", icon: "globe" },
];

const content = `
  ${C.rect(500, 360, 200, 80, "Core platform", { accent: true, icon: "box" })}
  ${satellites.map((node) => `
    ${C.connector([[600, 400], [node.x + 90, node.y + 40]], {
      color: node.label === "Events" ? theme.accent : theme.lineStrong,
      width: node.label === "Events" ? 2 : 1.6,
      label: node.label === "Events" ? "ASYNC" : null,
    })}
    ${C.rect(node.x, node.y, 180, 80, node.label, { icon: node.icon })}
  `).join("")}
`;

const output = C.svg(content, {
  width: 1200, height: 800,
  title: "Platform ecosystem",
  description: "Core platform and its surrounding integrations.",
});
```

## Checks

- [ ] The hub is obvious.
- [ ] Every edge has a meaning; non-obvious edges are labelled.
- [ ] No line crosses a node.
- [ ] External nodes are outside the boundary.
- [ ] The legend explains line styles.
- [ ] The map does not exceed 7 satellites without grouping.

## Anti-patterns

- Hairball graphs with no hierarchy.
- Unlabelled many-to-many links.
- Mixing org and system relationships.
- Two rings of equal visual weight.
- Icons with no semantic role.
