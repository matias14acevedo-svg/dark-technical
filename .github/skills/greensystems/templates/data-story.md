# Data story template

## When to use

A presentation or document section that moves from context to evidence to conclusion using 2–4 visuals.

## Structure

1. **Context** — one paragraph and one orienting diagram.
2. **Evidence** — 2–3 charts, each answering one question.
3. **Synthesis** — one diagram or table that connects the evidence.
4. **Conclusion** — one sentence and one action.

## Content prompts

- What does the audience already believe?
- What does the data show that changes that belief?
- Which two charts are essential?
- What is the counterargument?
- What action follows?

## Layout

- Portrait page or 16:9 slide.
- One visual per section; never two competing charts side by side without a stated comparison.
- Keep the same axis scale across comparable charts.
- Use a consistent color per category across all charts.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.eyebrow(72, 66, "DATA STORY / LATENCY")}
  ${C.heading(72, 116, "The tail is the problem", { size: 42, face: "display" })}
  ${C.text(72, 148, "Median latency is stable; P95 rises after 16:00.", { size: 14, fill: theme.textMuted })}
  ${C.lineChart(96, 220, 680, 260, [[42, 44, 43, 46, 48, 62, 78, 92]], {
    labels: ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
    colors: [theme.accent],
  })}
  ${C.text(96, 520, "P95 latency · ms · illustrative", {
    size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)",
  })}
  ${C.dashboardPanel(840, 220, 380, 260, "WHAT CHANGED", { icon: "alert-triangle" })}
  ${C.text(864, 300, "Queue depth doubles after 16:00.", { size: 14, weight: 600 })}
  ${C.text(864, 330, "Two workers added at 17:10.", { size: 12, fill: theme.textMuted })}
`;

const output = C.svg(content, {
  width: 1280, height: 640,
  title: "The tail is the problem",
  description: "Data story about rising P95 latency.",
});
```

## Checks

- [ ] Each visual answers a different question.
- [ ] Scales are comparable where the audience will compare.
- [ ] The conclusion follows from the evidence.
- [ ] The action is explicit.
- [ ] Sources and sample sizes are present.

## Anti-patterns

- Chart after chart with no synthesis.
- Changing scales between comparable charts.
- A conclusion that overstates the data.
- Decorative icons instead of evidence.
- Three colours for the same category across charts.
