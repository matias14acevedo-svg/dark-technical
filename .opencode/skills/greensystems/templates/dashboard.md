# Dashboard template

## When to use

A small set of operational or business signals that share a time window and an audience.

## Structure

1. Header: product/system, time window, environment, refresh time.
2. Primary metric row: 1 primary + 2–4 supporting metrics.
3. Main trend panel: one line/area chart with axis labels.
4. Secondary panel: status list, distribution, or ranking.
5. Footer: data source, sample note, last updated.

## Content prompts

- Who is the audience and what decision do they make?
- What is the one metric that matters?
- What is the time window?
- What is a healthy threshold?
- Is the data real, sampled, or illustrative?
- What should the reader do when a state changes?

## Layout

- Canvas: 1280 × 800 or 1600 × 900.
- Metric cards: 260–330 × 110–136 px.
- Main panel: 7–9 columns.
- Secondary panel: 3–5 columns.
- Panel padding: 22–26 px.
- Chart plot: leave 40 px for y labels and 26 px for x labels.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const traffic = [18, 22, 19, 26, 30, 28, 35, 31, 38, 42, 39, 48];

const content = `
  ${C.metricCard(60, 190, {
    label: "Requests / min", value: "24.8", unit: "K", delta: "8.4% vs prior",
    trend: "up", icon: "activity", width: 280, height: 116, accent: true,
  })}
  ${C.metricCard(360, 190, {
    label: "P95 latency", value: "142", unit: "ms", delta: "12 ms",
    trend: "up", icon: "clock", width: 280, height: 116,
  })}
  ${C.dashboardPanel(60, 350, 800, 360, "TRAFFIC · 24 HOURS", { icon: "chart-line" })}
  ${C.lineChart(84, 410, 750, 230, [traffic], {
    labels: ["00", "04", "08", "12", "16", "20", "24"],
    colors: [theme.accent],
  })}
  ${C.dashboardPanel(890, 350, 330, 360, "SERVICE HEALTH", { icon: "shield" })}
  ${C.statusBadge(914, 412, "API", { status: "healthy", icon: "network" })}
  ${C.statusBadge(914, 448, "Queue", { status: "warning", icon: "workflow" })}
  ${C.progressBar(914, 580, 280, 74, { label: "CAPACITY", color: theme.accent })}
`;

const output = C.dashboard(content, {
  width: 1280,
  height: 800,
  title: "Service health",
  description: "Operational dashboard with illustrative values.",
});
```

## Checks

- [ ] Every metric has a unit and a time window.
- [ ] Status uses colour + label.
- [ ] Chart axes are labelled.
- [ ] Illustrative data is marked.
- [ ] Only one metric is visually primary.
- [ ] The layout works at 1280 px and 1600 px.

## Anti-patterns

- A wall of equal KPI cards.
- Charts with no time window.
- Green/red only status.
- Fake precision (`99.9997%`).
- A donut used for a single value.
- Mixing real and sample data without notice.
