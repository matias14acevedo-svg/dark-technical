# Charts template

## When to use

A figure whose main job is comparison, trend, distribution, or proportion.

## Structure

1. Panel title: what is measured.
2. Subtitle: unit, time window, sample size.
3. Plot with labelled axes.
4. One annotation for the key finding.
5. Legend if more than one series.
6. Source / illustrative note.

## Content prompts

- What is the exact question?
- What is the unit and time window?
- Is zero meaningful?
- How many series?
- What is the key finding?
- Is the data complete, sampled, or illustrative?

## Layout

- Figure: 640 × 360 or 720 × 400.
- Panel padding: 24 px.
- Plot margins: left 40–48, right 14, top 16, bottom 26.
- Tick count: 4–5.
- Series: one accent + one silver baseline; more only if necessary.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.dashboardPanel(60, 120, 720, 400, "RESPONSE TIME · 24 HOURS", { icon: "chart-line" })}
  ${C.lineChart(84, 190, 660, 260, [[42, 48, 45, 55, 52, 62, 58, 68], [30, 34, 32, 38, 36, 42, 40, 46]], {
    labels: ["00", "04", "08", "12", "16", "20"],
    colors: [theme.accent, theme.lineStrong],
  })}
  ${C.legend(84, 500, [
    { label: "CURRENT", color: theme.accent },
    { label: "BASELINE", color: theme.lineStrong },
  ], { gap: 24 })}
  ${C.text(84, 540, "Illustrative values · P95 latency in ms", {
    size: 9, fill: theme.textMuted, family: "var(--dt-font-mono)",
  })}
`;

const output = C.svg(content, { width: 840, height: 600, title: "Response time", description: "P95 latency over 24 hours." });
```

## Checks

- [ ] Zero baseline is correct for the chart type.
- [ ] Axes and units are labelled.
- [ ] Sample size is stated for distributions.
- [ ] Only one series is accented.
- [ ] The key finding is annotated.
- [ ] The chart survives grayscale.

## Anti-patterns

- Pie charts with 8+ slices.
- Dual axes with different units.
- Gradient fills that obscure the grid.
- Labels inside short bars.
- No source for external data.
- Animating the line from zero on every view.
