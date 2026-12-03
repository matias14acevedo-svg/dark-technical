# Interactive fields

The interactive export reads the same JSON specification as the static generator (`dark-technical/references/generator.md`). These fields are the additions. The validator and `schema/diagram.schema.json` check all of them.

## Node

| Field | Type | Rule |
|---|---|---|
| `info` | string | Hover and panel text. Plain text; markup is shown as written, never interpreted. |
| `details` | array | `[key, value]` pairs or `{ "key": "…", "value": "…" }` objects. `key` is required. |
| `href` | string | Starts with `http:`, `https:`, `mailto:` or `#`. Opens in a new tab from the panel. |

The page also reads the fields a node already has: `label` as the title, `subtitle`, `type`, `technology` and `kind` as the small line above the title, and `id` for links and search.

## Edge

| Field | Type | Rule |
|---|---|---|
| `info` | string | Shown when the reader hovers or selects the connection. |

A connection is easy to hit: the page adds an invisible 18 px stroke over every line. Its card shows `From → To`, the `label` and the `info`.

## Group

| Field | Type | Rule |
|---|---|---|
| `info` | string | Shown when the reader hovers or selects the group boundary. |

A group lists the nodes whose centre is inside its box as its members, and highlights them.

## Diagram

| Field | Type | Rule |
|---|---|---|
| `slides` | array | Each slide: `title` (required, non-empty), `notes` (string), `focus` (array of existing node ids). |
| `presentation.progressive` | boolean | Hide nodes until a slide focuses them. |
| `presentation.loop` | boolean | After the last slide, go back to the first. |
| `presentation.autoplay` | number | Seconds per slide. Minimum 2. Omit to advance by hand. |
| `lang` | `"en"` or `"es"` | Language of the page controls. Any other value falls back to English. |
| `motion` | preset | `"build"` plays once on load; the Replay button plays it again. |

## Validation messages

```text
nodes[0].href: must be an http, https, mailto or # link
nodes[1].details[0]: must be a [key, value] pair
slides[0].title: is required
slides[1].focus[0]: unknown node "ghost"
presentation.autoplay: must be >= 2
```

## What the generator derives

`interactiveData(spec)` returns exactly what the page works from, which is useful in tests and in tools built on top:

- `nodes[]`: id, label, type, subtitle, technology, kind, info, href, details, box, and a lower-case `search` string.
- `edges[]`: `index`, `from`, `to`, `label`, `info`. The index matches `data-edge` in the SVG; an edge to an unknown node keeps its slot with `missing: true`.
- `groups[]`: `index`, `label`, `info`, `members`.
- `slides[]`: the declared slides, or automatic ones (`autoSlides: true`): an overview, then one slide per level of the graph.
- `presentation`, `labels`, `slug` (file name for exports) and the original `spec` (the JSON export).

## Markup contract

`renderDiagram(spec, { interactive: true })` wraps each element without changing how it looks:

```html
<g class="dt-node" data-node="cto">…</g>
<g class="dt-edge" data-edge="0" data-from="cto" data-to="eng">…</g>
<g class="dt-group" data-group="0">…</g>
```

The runtime marks state with classes on those wrappers: `is-hot` (hovered or selected), `is-live` (a connection of the hot node), `is-dim` (out of focus) and `is-off` (not revealed yet). Everything the runtime adds to the SVG carries a `dti-` class, and the exporters remove all of it, so an exported SVG is the clean diagram.

## Exports

| Item | What it writes |
|---|---|
| SVG | The diagram with its build animation, without page state. |
| PNG | A still frame at up to 3× the diagram size, capped at 16 megapixels. |
| Copy | The same image on the clipboard, where the browser allows it. |
| JSON | The specification the page was generated from. |
| PDF | The browser print dialog with a print stylesheet: the complete diagram, no controls. |
| Link | The current address with `#node=` or `#slide=`. |
