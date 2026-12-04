# Connectors

Connectors are the grammar of a diagram. A wrong connector is worse than a missing one.

## Principles

1. **Orthogonal only.** Horizontal and vertical segments with 90° bends. No diagonal lines except deliberate annotation leaders.
2. **Boundary to boundary.** Start at a node edge and end at a node edge. Never route through a node.
3. **One meaning per style.** Weight, colour, and dash must map to semantics, not mood.
4. **Label the non-obvious.** Decision branches, interfaces, protocols, and async paths need labels.
5. **Fewer crossings.** Reroute, group, or split the diagram before adding a bridge.

## Style map

| Style | Meaning | Example |
|---|---|---|
| `lineStrong`, 1.6 px, solid | primary structural link | service → database |
| `accent`, 2 px, solid | active / critical path | request route |
| `line`, 1.5 px, dashed `5 5` | async, indirect, optional | event propagation |
| `danger`, 1.5 px, dashed | failure or rollback | error branch |
| no arrow | undirected association | grouping, peers |

Use at most two weights and three colours in one diagram.

## Motion

Motion is optional and only for browser-rendered SVG. Keep static diagrams static unless the presentation needs a cue.

| Intent | `animate` | Rule |
|---|---|---|
| Directional hand-off | `"flow"` | One pulse per diagram, moving with the reading direction. |
| Permanent structure | `"draw"` | Draw once, then hold; do not loop attention forever. |
| Optional / indirect | `"dash"` | Slow marching dashes; never use on the critical path. |
| Events / checkpoints | `"node"` | Sequential dot pulses; keep the order meaningful. |
| Active / attention | `"pulse"` | Slow opacity breathing; reserve for a live or critical path. |
| Packet / signal | `"travel"` | One dot moving along the route; use for request/response or telemetry. |

`nodes: true` adds a dot at every point. `svg()` includes the motion CSS automatically, and every animation stops under `prefers-reduced-motion`. Do not animate error or rollback paths, and do not combine more than two motion types in one diagram.

### Timing

Every animated connector accepts `duration` and `delay` in seconds. Use them to sequence a diagram; leave them out for the defaults.

```js
connector(points, { animate: "draw", delay: 0.7, duration: 0.9, label: "reports to" });
```

A drawn connector reveals its arrowheads and its label when the stroke arrives, never before.

### Node entrance

`reveal(content, { delay, order, step, duration })` wraps any fragment in a one-shot entrance: a 0.6 s fade with an 8 px rise. `order` multiplies `step` (default 0.12 s) so siblings enter in sequence.

```js
reveal(personCard(430, 65, { name: "Chief Technology Officer" }), { delay: 0.2 });
teams.map((team, index) => reveal(teamCard(team.x, 255, team), { delay: 1.5, order: index }));
```

### Hierarchies

`hierarchyConnector(parentX, parentY, childCenters, childY, { animate, duration, delay })` animates a trunk-and-branch connector from the parent towards the children.

| `animate` | Result |
|---|---|
| `"draw"` or `true` | the tree grows from the parent to every child, once |
| `"flow"` / `"travel"` | one signal leaves the parent and splits at the bus, looping |
| `"pulse"` | the whole connector breathes |
| `"dash"` | marching dashes from parent to children |
| `"node"` | dots pulse at the parent, the bus and each child |

Use `"draw"` for reporting lines. Reserve `"flow"` and `"travel"` for a hierarchy that carries something, such as delegation or a broadcast.

### Whole-diagram build

In a JSON spec, `"motion": "build"` choreographs the diagram: nodes reveal level by level from the roots, and each edge draws after its source appears. Tune it with `{ "preset": "build", "step": 0.5, "start": 0.2 }`. An edge with its own `animate` keeps it; `"animate": false` keeps one edge static.

### Choreography rules

- Follow the reading order: top to bottom for hierarchy, left to right for flow.
- A parent appears before its children; a line never finishes before its source is visible.
- Stagger siblings by 0.08–0.12 s; separate levels by 0.4–0.6 s.
- Keep the whole build under 5 seconds.
- Structure plays once and holds (`reveal`, `draw`). Only state loops (`flow`, `pulse`, `travel`, `dash`, `node`).
- The final frame is the deliverable: it must be complete and correct with motion disabled.
- Do not animate entity relationship diagrams, chart data, or text on its own.

## Ports

Attach to the centre of an edge:

```text
        top
         │
  left ──┼── right
         │
       bottom
```

- Horizontal flow: `right` → `left`.
- Vertical flow: `bottom` → `top`.
- Auto routing: choose the axis with the larger centre-to-centre delta.
- Explicit ports: set `fromPort` / `toPort` when auto-routing produces a detour.
- Never attach two connectors to the exact same point; offset by 8–12 px or use separate ports.

## Routing patterns

### Straight

Use when ports align on the same axis. The cleanest option.

```text
[A]──────────▶[B]
```

### Z-route

Use for offset nodes on the same row. Split the horizontal run at the midpoint.

```text
[A]──────┐
         │
         └──────▶[B]
```

### U-route

Use for feedback loops and returns. Route below or above the content, not through it.

```text
[A]──┐
     │
┌────┘
▼
[B]
```

### Trunk and branch

Use for hierarchies. One trunk from the parent, one horizontal bus, then vertical drops.

```text
        [A]
         │
   ┌─────┴─────┐
   │           │
  [B]         [C]
```

## Labels

- Place labels on the longest segment, 6–8 px above a horizontal line or 8 px to the right of a vertical line.
- Use 9–10 px mono, uppercase for short branch labels (`YES`, `NO`, `TLS`), sentence case for phrases.
- Add a canvas-coloured halo (`stroke-width: 4`, `paint-order: stroke`) so the label survives a crossing.
- Keep labels off arrowheads and corners.
- If a label is longer than the segment, move it to a legend or annotate the node.

## Arrowheads

Shape carries meaning. Default to the triangle; use the other heads only when the relationship needs the distinction. The catalogue has eighteen heads in three families; `arrowheadCatalog` exports them with a `family`.

**Direction** — how something moves.

| Shape | Meaning | Use |
|---|---|---|
| `triangle` | Directed flow | Default for process, request and dependency paths. |
| `open` | Light direction | Secondary movement or an inferred relationship. |
| `chevron` | Accelerated flow | Fast, high-priority or time-critical paths. |
| `double` | Bulk or fast-forward | Batch transfers, replication and skips. |
| `harpoon` | One-way message | Asynchronous signals and half of a paired exchange. |
| `cross` | Blocked | Denied, removed or terminated paths. |

**Structure** — how two things are related.

| Shape | Meaning | Use |
|---|---|---|
| `diamond` | Composition | Ownership: the part cannot exist without the whole. |
| `diamond-open` | Aggregation | Membership: the part also exists on its own. |
| `triangle-open` | Inheritance | Generalisation: a role or class that extends another. |
| `circle-open` | Interface / socket | A provided interface or an optional attachment. |
| `square` | Fixed endpoint | Ports, pins and hard-wired terminations. |

**Cardinality** — how many, for entity relationship diagrams.

| Shape | Meaning | Use |
|---|---|---|
| `bar` | One | Exactly one, and explicit stop points. |
| `circle` | Zero / optional | Optional endpoints. |
| `crowfoot` | Many | One-to-many fan-out. |
| `one-only` | One and only one | Mandatory single. |
| `zero-one` | Zero or one | Optional single. |
| `one-many` | One or many | Mandatory many. |
| `zero-many` | Zero or many | Optional many. |

The four compound heads combine two marks in one head, so an ER relationship needs only one head per end: `arrow: { start: "one-only", end: "zero-many" }`. Hollow heads are filled with the canvas colour, so use them on the canvas, not on a card.

Placement is explicit:

```js
connector(points, { arrow: "triangle" }); // end, default
connector(points, { arrow: { shape: "open", at: "start" } });
connector(points, { arrow: { shape: "triangle", at: "both" } });
connector(points, { arrow: { start: "circle", end: "crowfoot" } }); // ER
```

- Match the connector colour exactly.
- Point to the node edge, not into the node.
- Omit arrowheads on undirected relationships and on hierarchy trunks where the direction is implied.
- Use at most two head shapes in one diagram, and add a legend entry for every shape other than the triangle.
- Never use cardinality heads (`bar`, `circle`, `crowfoot` and the compound heads) for ordinary process flow.
- Use structure heads for class, role and component models, not for flow.
- In an org chart, reporting lines have no heads; use `triangle-open` only for a “kind of” relation between roles and `open` for a dotted, non-reporting line.

## Crossing reduction

1. Reorder siblings to reduce crossings.
2. Move a node to another row or lane.
3. Route the edge around the outside.
4. Use a bridge (small arc) only when the crossing is unavoidable.
5. Split the diagram if crossings exceed roughly 15% of edges.

## Connector labels and decision branches

```js
connector([[520, 280], [575, 280]], {
  color: theme.accent,
  width: 2,
  label: "YES",
});

connector([[650, 326], [650, 420], [410, 420], [410, 472]], {
  color: theme.lineStrong,
  label: "NO / CLARIFY",
  labelPosition: { x: 530, y: 412, anchor: "middle" },
});
```

## Generator routing

The generator selects ports from node centres:

- If the horizontal delta is larger, use `right` / `left`.
- Otherwise use `bottom` / `top`.
- Routes are Z-shaped with a midpoint split.
- Explicit `points` override routing entirely.
- Edges render before nodes, so lines sit behind cards.

Use explicit ports when the automatic choice is semantically wrong:

```json
{ "from": "gateway", "to": "core", "fromPort": "bottom", "toPort": "top" }
```

## Anti-patterns

- Diagonal connectors.
- Lines entering the middle of a card.
- Arrowheads floating away from the target.
- Labels sitting on top of a line without a halo.
- Dashed lines used as decoration.
- Mixing arrow and no-arrow on the same semantic relationship.
- Using a crow's foot or bar for ordinary process flow.
- Mixing three or more arrowhead shapes in one diagram.
- Connectors that pass through unrelated nodes.
