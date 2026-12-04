# Entity relationship diagram template

## When to use

Data models, database schemas, domain models, and API resource relationships where the reader needs fields, keys, and cardinality.

## Structure

1. Header: schema or bounded-context name, scope, date or version.
2. Entity cards: one per table, keys first.
3. Relationship connectors with cardinality at both ends.
4. Verb labels on relationships.
5. Cardinality legend.
6. Footer: “illustrative schema” if the fields are placeholders.

## Content prompts

- Which entities belong in this diagram, and which belong in another context?
- What are the primary and foreign keys?
- For each relationship: how many on each side, and is either side optional?
- Which fields does the reader need? (Omit audit columns unless they matter.)
- Which entity is the subject of the diagram?

## Layout

- Direction: parents left or top, children right or bottom.
- Canvas: 1280 × 800 for up to 6 entities, 1600 × 1080 for up to 10.
- Entity card: 280–340 px wide; `height ≈ 46 + 18 × fields`.
- Gap between entities: at least 110 px so both arrowheads and the label fit.
- Keep related entities on a shared row or column so connectors stay straight.
- Legend: bottom-left, one sample per head shape used.

## Cardinality

| End | Head | Meaning |
|---|---|---|
| one | `bar` | exactly one |
| many | `crowfoot` | one or more |
| optional | `circle` | zero or one |
| whole-part | `diamond` | composition or ownership |

Set heads per end: `arrow: { start: "bar", end: "crowfoot" }` reads “one … to many …”.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.connector([[400, 255], [520, 255]], {
    label: "places",
    arrow: { start: "bar", end: "crowfoot" },
  })}
  ${C.entity(100, 160, 300, 190, "CUSTOMER", {
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "email", type: "text" },
      { name: "name", type: "text" },
    ],
  })}
  ${C.entity(520, 160, 300, 190, "ORDER", {
    accent: true,
    fields: [
      { name: "id", type: "uuid", key: "PK" },
      { name: "customer_id", type: "uuid", key: "FK" },
      { name: "total", type: "decimal" },
    ],
  })}
  ${C.legendItem(100, 420, { label: "ONE", arrow: { shape: "bar", at: "end" }, width: 54 })}
  ${C.legendItem(300, 420, { label: "MANY", arrow: { shape: "crowfoot", at: "end" }, width: 54 })}
`;

const output = C.svg(content, {
  width: 960,
  height: 480,
  title: "Sales schema",
  description: "Customers place many orders; each order belongs to one customer.",
});
```

## Generator recipe

```json
{
  "$schema": "../schema/diagram.schema.json",
  "title": "Sales schema",
  "description": "Customers place many orders.",
  "width": 960,
  "height": 480,
  "nodes": [
    { "id": "customer", "type": "entity", "label": "CUSTOMER", "x": 100, "y": 160, "width": 300, "height": 190,
      "fields": [{ "name": "id", "type": "uuid", "key": "PK" }, { "name": "email", "type": "text" }] },
    { "id": "order", "type": "entity", "label": "ORDER", "x": 520, "y": 160, "width": 300, "height": 190, "accent": true,
      "fields": [{ "name": "id", "type": "uuid", "key": "PK" }, { "name": "customer_id", "type": "uuid", "key": "FK" }] }
  ],
  "edges": [
    { "from": "customer", "to": "order", "label": "places", "arrow": { "start": "bar", "end": "crowfoot" } }
  ]
}
```

See `examples/er-diagram.json` for a five-entity schema and `examples/library-er.svg` for the composed showcase.

## Checks

- [ ] Every entity, field, key, and relationship is verified against the real schema.
- [ ] Each relationship has a head at both ends and a verb label.
- [ ] Foreign keys point to an entity that is on the diagram.
- [ ] No `+N more` line hides a field the reader needs.
- [ ] One accent entity at most.
- [ ] The legend covers every head shape used.
- [ ] Sample schemas are marked illustrative.

## Anti-patterns

- Inventing fields or keys to fill a card.
- Triangles on ER relationships; direction is not cardinality.
- Listing every column of a wide table.
- Crossing relationships that a reorder would remove.
- Animating relationships; a schema is structure, not flow.
