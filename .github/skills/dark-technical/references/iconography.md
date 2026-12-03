# Iconography

Dark Technical ships **163 outline icons** on a 24 × 24 grid. Each icon has a 1.6 px stroke, rounded caps and joins, and one restrained lime detail. The set is designed for technical diagrams, not general UI decoration.

## Rules

- Use icons from `src/svg/icons.js` only. Do not mix families.
- One accent detail per icon. Use `tone: "mono"` when the icon must be entirely white.
- Render at 16, 20, 24, 28, 32, 40, or 56 px.
- Inside a card, place the icon in a 30–38 px tile with a subtle raised fill.
- Do not use an icon as the only label for an action. Pair it with text.
- Do not add an icon to every node; use them to aid recognition.
- Keep the stroke weight visually consistent with the surrounding linework.

## API

```js
import {
  icon, iconInline, iconTile, iconBadge, iconSvg, iconSpriteSvg,
  iconNames, iconCategories, iconRegistry, findIcons,
} from "./src/svg/icons.js";

icon("database", { x: 24, y: 24, size: 28, tone: "accent" });
iconInline("database", { size: 28, title: "Database" });
iconTile(24, 24, { name: "database", size: 40, accent: true });
iconBadge(120, 80, 24, { name: "sparkles" });
iconSvg("database", { color: "#F3F5F5", accent: "#B9F21D" });
```

- `icon()` returns an inline `<g>` fragment, positioned at `x`/`y`, scaled from the 24 px grid.
- `iconInline()` returns a complete, HTML-safe `<svg>` element for DOM injection.
- `iconTile()` returns a rounded tile plus icon.
- `iconBadge()` returns a circular badge plus icon.
- `iconSvg()` returns a standalone accessible SVG document.
- `iconSpriteSvg()` returns a `<symbol>` sprite for all icons.
- `findIcons(query, category)` filters by name, label, and keywords.

Generated assets live in `assets/icons/`: one SVG per icon, `sprite.svg`, and `index.json` with categories, keywords, and file paths.

## Categories and catalogue

### Navigation (13)

`arrow-right`, `arrow-up-right`, `arrow-down`, `chevron-right`, `corner-down-right`, `external-link`, `expand`, `refresh`, `arrow-left`, `arrow-up`, `arrows-horizontal`, `chevrons-right`, `move`

Use for direction, navigation, outbound links, and retry. Do not use arrows as bullets. `arrow-left`, `arrow-up` and `arrows-horizontal` complete the directions; `chevrons-right` is skip or fast-forward; `move` is reposition.

### Actions (12)

`plus`, `minus`, `check`, `x`, `search`, `filter`, `settings`, `sliders`, `copy`, `trash`, `download`, `upload`

Use for interface actions and editing. `check` means success or approval; `x` means close or reject. Pair both with text when the consequence is destructive.

### Files (11)

`file`, `files`, `file-text`, `file-check`, `file-x`, `folder`, `folder-open`, `clipboard`, `book`, `image`, `archive`

Use for documents, records, validation states, and documentation. `image` is a picture, photo or logo file. Do not use a file icon for a database; use `database`.

### Data (22)

`database`, `database-replica`, `bucket`, `cache`, `queue`, `table`, `chart-bar`, `chart-line`, `chart-pie`, `chart-scatter`, `histogram`, `sigma`, `gauge`, `layers`, `activity`, `trend-up`, `trend-down`, `table-rows`, `table-columns`, `grid`, `list`, `checklist`

Use for data stores, analytics, performance, and trends. `database` is a primary store; `database-replica` is a read replica or failover copy; `bucket` is object storage; `cache` is temporary fast storage; `queue` is a message or event stream. `activity` is a health/pulse signal; `gauge` is a threshold or speed indicator. Do not use `trend-up` as a generic positive decoration. `table-rows`, `table-columns` and `grid` describe the structure of a table; `list` and `checklist` are ordered content and task lists.

### Infrastructure (11)

`cpu`, `gpu`, `memory`, `server`, `server-rack`, `server-tower`, `container`, `cluster`, `hard-drive`, `network`, `cloud`

Use for compute, servers, and hosting. `server` is a generic host; `server-rack` is a physical rack or cabinet; `server-tower` is a standalone tower; `container` is a container or VM; `cluster` is a group of hosts. `network` is a topology; `cloud` is a hosted service. `globe` belongs to connectivity.

### Networking (6)

`load-balancer`, `router`, `switch`, `api`, `gateway`, `cdn`

Use for traffic management and service boundaries. `load-balancer` distributes traffic; `router` and `switch` are network devices; `api` is a service interface; `gateway` is an entry point; `cdn` is an edge delivery network. Do not use `network` when a specific device or boundary is meant.

### Security and connectivity (11)

`globe`, `shield`, `lock`, `key`, `wifi`, `cloud-upload`, `link`, `unlink`, `firewall`, `logs`, `monitoring`

Use for trust, access, identity, network connections, and observability. `shield` is protection, `lock` is access control, `key` is a credential, `firewall` is a network boundary, `logs` is a record stream, `monitoring` is active observation. Do not use `lock` for a database.

### Devices (10)

`monitor`, `laptop`, `smartphone`, `browser`, `tablet`, `sensor`, `window`, `window-stack`, `keyboard`, `printer`

Use for clients, endpoints, and field devices. `browser` is a web client; `smartphone` and `tablet` are mobile clients; `monitor` and `laptop` are desktop surfaces; `sensor` is an IoT or telemetry endpoint. Do not use a device icon for a service. `window` and `window-stack` are application windows; `keyboard` is manual entry; `printer` is paper output.

### Development (9)

`code`, `terminal`, `git-branch`, `git-merge`, `git-commit`, `bug`, `package`, `rocket`, `box`

Use for source, delivery, defects, and artifacts. `rocket` means deploy or launch, not “cool”. `box` and `package` are containers/artifacts; choose one per diagram.

### AI and models (9)

`sparkles`, `brain`, `neural`, `robot`, `prompt`, `vector`, `scan`, `waveform`, `model`

Use for models, agents, prompts, embeddings, and signals. `sparkles` is generation or AI assistance; `brain` is reasoning; `robot` is an agent or automation. Do not use `sparkles` for every AI node.

### People and organization (19)

`user`, `users`, `user-check`, `team`, `briefcase`, `building`, `org-chart`, `id-badge`, `user-plus`, `user-x`, `user-cog`, `crown`, `headset`, `award`, `vacancy`, `mail`, `phone`, `chat`, `location`

Use for people, teams, roles, and structures. `user-check` means verified or approved identity. `building` is an organization or office, not a service. `user-plus` is a hire or an invitation, `user-x` a departure and `user-cog` an administrator. `crown` marks the head of a unit and `vacancy` an open position; `award` is recognition. `headset` is support. `mail`, `phone`, `chat` and `location` are contact details: show them only when the user provided them.

### Flow (17)

`workflow`, `decision`, `start`, `split`, `merge`, `loop`, `flag`, `milestone`, `process`, `subprocess`, `input-output`, `connector`, `parallel`, `timer`, `stop`, `swimlanes`, `end-event`

Use for process structure and state. `split` and `merge` describe branches; `loop` is iteration; `flag` and `milestone` are checkpoints. Do not use `decision` inside a decision diamond. `process`, `subprocess`, `input-output`, `connector`, `parallel`, `timer`, `stop`, `swimlanes` and `end-event` mirror the flowchart shapes, for legends and compact lists; in the diagram itself draw the shape.

### Status (13)

`alert-triangle`, `info`, `clock`, `calendar`, `eye`, `target`, `lightning`, `check-circle`, `x-circle`, `help-circle`, `bell`, `star`, `ban`

Use for state, time, observability, and goals. `alert-triangle` is a warning; `info` is neutral context; `lightning` is a fast event, not a generic accent. `check-circle` and `x-circle` are pass and fail; `help-circle` is unknown; `bell` is a notification; `star` is a priority; `ban` is not allowed.

## Sizing and colour

| Context | Size | Tone |
|---|---|---|
| Inline metadata | 16 px | mono |
| Node header tile | 18–22 px icon in 30–38 px tile | accent |
| Panel header | 18 px | accent |
| Feature card | 24–28 px | accent |
| Icon explorer / sheet | 28–40 px | accent |
| Hero or empty state | 48–72 px | accent |

Accent icons use `var(--dt-accent)` for one detail and `var(--dt-text)` for the rest. Mono icons use a single colour. On lime fills, invert to canvas.

## Anti-patterns

- Mixing filled and outline icons.
- Scaling a 24 px icon to 12 px; redraw or choose a simpler icon.
- Rotating icons at arbitrary angles.
- Using icons without labels for destructive actions.
- Adding shadow, gradient, or multiple accent colours.
- Using the same icon for two different concepts in one diagram.
