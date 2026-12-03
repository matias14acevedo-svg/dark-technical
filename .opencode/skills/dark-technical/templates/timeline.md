# Timeline template

## When to use

History, roadmaps, incident chronologies, release sequences, and project phases.

## Structure

1. Header: subject, date range, owner.
2. Horizontal axis with proportional or equal intervals.
3. Event markers with labels.
4. Descriptions above or below the axis, consistently.
5. “Now” marker if relevant.
6. Footer: source and date.

## Content prompts

- Is the timeline historical or planned?
- Are intervals equal or proportional?
- Which events are milestones vs activities?
- What is the current position?
- Which event matters most?

## Layout

- Canvas: 1600 × 700 or 1200 × 600.
- Axis: 1.5 px `lineStrong` across the content width.
- Event marker: 10 px circle; accent for the key event.
- Label: 12 px body, date in 9 px mono.
- Spacing: equal intervals unless duration matters; if proportional, label the scale.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const events = [
  { x: 200, date: "2026-01", title: "Kickoff", text: "Scope agreed" },
  { x: 520, date: "2026-03", title: "Prototype", text: "First render" },
  { x: 840, date: "2026-05", title: "Beta", text: "Internal users", accent: true },
  { x: 1160, date: "2026-07", title: "Launch", text: "Public release" },
];

const content = `
  ${C.eyebrow(72, 66, "DARK TECHNICAL / ROADMAP")}
  ${C.heading(72, 116, "Delivery timeline", { size: 40, face: "display" })}
  <line x1="120" y1="360" x2="1480" y2="360" stroke="${theme.lineStrong}" stroke-width="1.5"/>
  ${events.map((event, index) => `
    <circle cx="${event.x}" cy="360" r="${event.accent ? 7 : 5}" fill="${event.accent ? theme.accent : theme.canvas}" stroke="${event.accent ? theme.accent : theme.lineStrong}" stroke-width="1.5"/>
    <text x="${event.x}" y="${index % 2 ? 410 : 320}" fill="${theme.text}" font-size="13" font-weight="600" text-anchor="middle" font-family="var(--dt-font-body)">${event.title}</text>
    <text x="${event.x}" y="${index % 2 ? 430 : 340}" fill="${theme.textMuted}" font-size="10" text-anchor="middle" font-family="var(--dt-font-mono)">${event.date}</text>
    <text x="${event.x}" y="${index % 2 ? 452 : 362}" fill="${theme.textMuted}" font-size="11" text-anchor="middle" font-family="var(--dt-font-body)">${event.text}</text>
  `).join("")}
`;

const output = C.svg(content, {
  width: 1600, height: 700,
  title: "Delivery timeline",
  description: "Milestones from kickoff to launch.",
});
```

## Checks

- [ ] Interval logic is explicit.
- [ ] Dates are complete and consistent.
- [ ] Event labels do not collide.
- [ ] “Now” is unambiguous.
- [ ] Historical and planned events are visually distinct if mixed.

## Anti-patterns

- Equal spacing for unequal durations without a note.
- Alternating labels with no rule.
- A timeline used for a process with loops.
- More than one “now” marker.
- Decorative milestone icons of different styles.
