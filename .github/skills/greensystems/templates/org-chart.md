# Organization chart template

## When to use

Reporting structure, department hierarchy, team topology, and executive org charts.

## Structure

1. Header: organization name, scope, date.
2. Top role.
3. Trunk-and-branch connector.
4. Department or team cards.
5. Second level only if verified.
6. Footer: “roles are illustrative” if the data is a placeholder.

## Content prompts

- Who reports to whom?
- Which units are departments vs teams?
- What are the verified names and titles?
- Is this a reporting chart or a collaboration chart? (If collaboration, use a network map.)
- How many direct reports does each manager have?

## Layout

- Direction: top → bottom.
- Canvas: 1100 × 680 or 1600 × 900.
- Person card: 240–320 × 84–100 px.
- Team card: 260–340 × 120–140 px.
- Gap between siblings: 24–40 px.
- Trunk: from parent bottom centre to a shared horizontal bus.
- Branch: vertical drops to child top centres.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.personCard(430, 65, {
    name: "Chief Technology Officer", role: "Technology", width: 240, height: 84,
    accent: true, icon: "user", status: "active",
  })}
  ${C.teamCard(95, 255, {
    name: "Engineering", owner: "Director · Platform", members: "12 MEMBERS",
    icon: "code", width: 260, height: 132,
  })}
  ${C.teamCard(460, 255, {
    name: "Data & AI", owner: "Director · Analytics", members: "8 MEMBERS",
    icon: "database", width: 260, height: 132,
  })}
  ${C.hierarchyConnector(550, 149, [225, 590], 255, { color: theme.lineStrong })}
`;

const output = C.orgChart(content, {
  width: 1100,
  height: 680,
  title: "Technology organization",
  description: "Reporting structure for the technology organization.",
});
```

## Animated recipe

Use when the chart is shown in a browser and the order of the hierarchy matters. The structure builds once, top to bottom, and holds.

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const teams = [
  { x: 95, name: "Engineering", owner: "Director · Platform", icon: "code" },
  { x: 460, name: "Data & AI", owner: "Director · Analytics", icon: "database" },
];

const content = `
  ${C.hierarchyConnector(550, 149, [225, 590], 255, {
    color: theme.lineStrong, animate: "draw", delay: 0.7, duration: 0.9,
  })}
  ${C.reveal(C.personCard(430, 65, {
    name: "Chief Technology Officer", role: "Technology", width: 240, height: 84,
    accent: true, icon: "user",
  }), { delay: 0.2 })}
  ${teams.map((team, index) => C.reveal(
    C.teamCard(team.x, 255, { ...team, width: 260, height: 132 }),
    { delay: 1.5, order: index },
  )).join("")}
`;
```

Timeline: leader at 0.2 s, reporting lines from 0.7 s to 1.6 s, teams from 1.5 s. For a JSON spec, add `"motion": "build"` and let the generator compute the same sequence; see `examples/org-chart-animated.json` and `examples/library-organigram-motion.svg`.

## Checks

- [ ] Every reporting line is verified.
- [ ] Direct reports share a row and a card size.
- [ ] The trunk is centred on the parent.
- [ ] No matrix reporting is implied unless explicitly labelled.
- [ ] Placeholder names are marked as placeholders.
- [ ] Vacant roles are shown as vacant, not filled with invented names.
- [ ] If animated: parents appear before children, the build takes under 5 seconds, and the final frame is complete.

## Anti-patterns

- Inferring reporting lines from job titles.
- Mixing people and teams in the same node style.
- Diagonal connectors.
- More than two hierarchy levels on one poster.
- Using an org chart for informal collaboration.
- Looping motion on reporting lines; structure draws once.
