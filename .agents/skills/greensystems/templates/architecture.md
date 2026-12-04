# Architecture map template

## When to use

Software platforms, service topology, deployment boundaries, integration landscapes, and data flows.

## Structure

1. Header: eyebrow, system name, one-sentence scope, date/version.
2. Two to four horizontal bands: experience, application, data, operations.
3. Boundaries for trust or deployment zones.
4. Services as cards with name + technology + icon.
5. Data stores as cylinders.
6. External systems outside the main boundary.
7. One accent route for the primary request path.
8. Legend for connector meanings.

## Content prompts

- What are the entry points?
- Which services own which capabilities?
- Where does state live?
- What is synchronous vs asynchronous?
- What is external?
- Which interface protocol connects each pair?
- What is the primary path the reader should follow?

## Layout

- Canvas: 1280 × 800 or 1600 × 900.
- Side margins: 60–72 px.
- Band height: 140–170 px.
- Node width: 220–260 px; height: 78–86 px.
- Gap inside a band: 16–24 px.
- Boundaries: 1 px dashed `line`, 6 5 dash, label tab top-left.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.architectureBoundary(60, 190, 1160, 150, "EXPERIENCE", { icon: "monitor" })}
  ${C.architectureBoundary(60, 390, 1160, 160, "APPLICATION", { icon: "box", accent: true })}
  ${C.serviceNode(100, 235, {
    name: "Web client", technology: "React · SSR", icon: "globe",
    width: 230, height: 78, status: "active",
  })}
  ${C.serviceNode(360, 438, {
    name: "Core service", technology: "Node.js", icon: "box",
    width: 250, height: 78, accent: true,
  })}
  ${C.dataStore(100, 642, { name: "Operational DB", technology: "PostgreSQL", width: 250, height: 84 })}
  ${C.connector([[330, 274], [380, 274]], { color: theme.accent, width: 2, label: "TLS" })}
  ${C.connector([[610, 477], [660, 477]], { color: theme.accent, width: 2, label: "EMIT" })}
`;

const output = C.architecture(content, {
  width: 1280,
  height: 800,
  title: "Platform architecture",
  description: "Clients, services, data stores and their interfaces.",
});
```

## Checks

- [ ] Each service has a clear owner/capability.
- [ ] Protocols are labelled.
- [ ] External systems are outside the main boundary.
- [ ] Only one route is accented.
- [ ] No service card is used for a data store.
- [ ] The primary request path can be followed without a legend.

## Anti-patterns

- Drawing every dependency.
- Mixing layer and team boundaries.
- Unlabelled arrows between services.
- Using a database icon for a queue.
- Putting the legend inside the architecture.
