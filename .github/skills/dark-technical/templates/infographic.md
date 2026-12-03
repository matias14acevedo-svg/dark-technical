# Infographic template

## When to use

Explain one concept, system, or argument with a small amount of supporting evidence. Not for exhaustive documentation.

## Structure

1. Header: eyebrow, headline claim, one-sentence context.
2. Lead visual: the primary diagram or chart, spanning 7–9 columns.
3. Supporting panel: 2–4 facts, definitions, or secondary charts.
4. Short takeaway or callout.
5. Footer: sources, date, “illustrative” note.

## Content prompts

- What is the one claim?
- What are the three facts that support it?
- What should the reader do with this?
- Which visual carries the argument?
- What can be removed without weakening the claim?

## Layout

- Canvas: 1600 × 900.
- 12-column grid, 16 px gutters, 64 px margins.
- Lead panel: 8 columns; support panel: 4 columns.
- Header: 190–230 px.
- Footer: 48–64 px.
- One accent element per panel.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.eyebrow(72, 66, "DARK TECHNICAL / EXPLAINER")}
  ${C.heading(72, 116, "The request path", { size: 42, face: "display" })}
  ${C.text(72, 148, "One route, three services, one data store.", { size: 14, fill: theme.textMuted })}
  ${C.dashboardPanel(72, 210, 900, 420, "PRIMARY PATH", { icon: "workflow" })}
  ${C.dashboardPanel(1000, 210, 528, 420, "KEY FACTS", { icon: "info" })}
  ${C.dashboardPanel(72, 660, 1456, 120, "TAKEAWAY", { icon: "target" })}
  ${C.text(100, 720, "The gateway is the only public entry point.", { size: 18, weight: 600 })}
  ${C.text(72, 840, "Source: internal architecture review · 2026", {
    size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)",
  })}
`;

const output = C.svg(content, {
  width: 1600,
  height: 900,
  title: "The request path",
  description: "Explainer infographic with a primary path and key facts.",
});
```

## Checks

- [ ] The headline is a claim, not a label.
- [ ] Every number has a source and a date.
- [ ] The lead visual is obvious within three seconds.
- [ ] Supporting panels do not compete with the lead.
- [ ] No more than two chart types.
- [ ] The takeaway is a sentence, not a slogan.

## Anti-patterns

- Five equally weighted panels.
- Decorative icons on every fact.
- Giant numbers without context.
- Multiple accent colours.
- A callout that repeats the headline.
