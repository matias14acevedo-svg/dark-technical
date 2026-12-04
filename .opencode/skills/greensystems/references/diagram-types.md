# Diagram types

Choose the structure before choosing the components. The same facts can require a flowchart, a matrix, or a timeline; the wrong structure makes correct content unreadable.

## Decision table

| The reader needs to… | Use | Primary module |
|---|---|---|
| follow a process with decisions | flowchart / swimlane | `flowchart.js` |
| understand reporting lines | org chart | `org-chart.js` |
| see services, boundaries, interfaces | architecture map | `architecture.js` |
| compare quantities | bar chart | `charts.js` |
| show a trend over time | line / area chart | `charts.js` |
| show a distribution | histogram / normal curve | `charts.js` |
| show parts of a whole | donut / stacked bar | `charts.js` |
| monitor states and KPIs | dashboard | `dashboard.js` |
| explain a sequence of events | timeline | primitives + `connector` |
| show relationships in a network | network map | `icons.js` + `connector` |
| present a concept with evidence | infographic | all modules |
| explain a code/system flow | architecture + sequence | `architecture.js` |
| understand a data model | entity relationship diagram | `entity` + `connector` |

## Flowchart

Use for procedures, approvals, incident response, and decision paths.

- Start and end with circles or rounded terminators.
- Use rectangles for actions, diamonds for decisions, parallelograms only if the audience expects them (otherwise use rectangles with a mono tag).
- Label every decision branch `YES` / `NO` or with the actual condition.
- Route the exception path outside the main row.
- One direction: left → right or top → bottom.
- Keep decision diamonds large enough for the label; wrap to two lines before widening.

## Swimlane

Use when more than one owner participates.

- 2–4 lanes; each lane has a named owner.
- Lane label in a tab at the top-left.
- Steps sit inside the lane of the owner who performs them.
- Handoffs cross lanes vertically; label the handoff if the reason is not obvious.
- Do not use a swimlane for a single-owner process.

## Organization chart

Use for reporting structure, not for informal collaboration.

- Senior role above subordinates.
- One card style for people, one for teams.
- Show name, role, and optionally location or headcount; do not invent any of them.
- Use a trunk-and-branch connector, not a mesh.
- Keep sibling cards the same size.
- If there are more than 8 direct reports, group them or switch to a directory.

## Architecture map

Use for software and platform structure.

- Group by layer, trust boundary, or deployment unit — not all three at once.
- Show clients at the edge, services in the middle, data at the bottom.
- Label interfaces (`HTTPS`, `gRPC`, `SQL`, `events`) on the connector.
- Mark external systems outside the main boundary.
- One accent path for the primary request flow.
- Do not draw every possible dependency; draw the ones the reader needs.

## Dashboard

Use for a small set of operational signals.

- One primary metric, 2–4 supporting metrics.
- Every metric needs a unit and a time window.
- Status badges pair colour with a label.
- Charts must have labelled axes or explicit values.
- Sample data must be labelled as illustrative.
- Do not mix more than two chart types in one row.

## Timeline

Use for history, roadmaps, and incident chronologies.

- One horizontal axis; time increases left → right.
- Use proportional spacing when durations matter; otherwise equal spacing with explicit dates.
- Events above the axis, descriptions below (or vice versa), never alternating randomly.
- Mark “now” with a single accent line.
- Do not use a timeline for a process with loops; use a flowchart.

## Network map

Use for ecosystems, integrations, and dependencies.

- One central node or a small set of hubs.
- 3–7 satellites; beyond that, group by domain.
- Label the relationship type on the edge, not just the node.
- Use icons only when they add recognition.
- Avoid two-ring layouts unless the outer ring is clearly secondary.

## Infographic

Use to explain a concept with a small amount of evidence.

- One headline claim, supported by 2–4 facts or charts.
- A clear reading path: top-left → bottom-right.
- Alternate text and data panels; do not stack five charts.
- Keep the same card header pattern throughout.
- Cite the source and date for every external number.

## Entity relationship diagram

Use for data models: tables or domain entities, their fields, and how many of one relate to another.

- One `entity` card per table; list only the fields the reader needs, keys first.
- Mark keys with a badge (`PK`, `FK`); put the data type on the right.
- Cardinality lives on the connector ends: `bar` is one, `crowfoot` is many, `circle` is zero or optional, `diamond` is composition.
- Label the relationship with a verb read from the “one” side (`places`, `contains`).
- Accent the entity the diagram is about, not every table.
- Include a cardinality legend; do not assume the reader knows crow's-foot notation.
- More than 8–10 entities: split by bounded context.

## Sequence diagram

Use for request/response interactions between actors.

- Actors across the top; lifelines vertical.
- Messages horizontal, ordered top → bottom.
- Label the message, not the arrow style.
- Use dashed lines for responses and async messages.
- Keep to 4–6 actors; split the diagram otherwise.

## Comparison matrix

Use when the reader must compare options across criteria.

- Criteria as rows, options as columns (or the reverse, if one orientation is much shorter).
- Consistent cell size; no merged cells unless the meaning is obvious.
- Use a check, cross, or short value — not colour alone.
- Highlight the recommended option with one accent border, not a full lime fill.

## Choosing by content

- If the content has **decisions**, use a flowchart.
- If it has **owners**, use swimlanes.
- If it has **reporting lines**, use an org chart.
- If it has **quantities**, use a chart.
- If it has **time**, use a timeline.
- If it has **interfaces**, use an architecture map.
- If it has **tables, keys and cardinality**, use an entity relationship diagram.
- If it has **many-to-many links**, use a network or matrix.
- If it has **one claim and evidence**, use an infographic.
