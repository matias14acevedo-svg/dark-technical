# Statistical charts

Charts are arguments, not decoration. A chart must make a comparison easier, not merely fill a panel.

## Selection

| Question | Chart | Avoid |
|---|---|---|
| How did a value change over time? | line or area | pie |
| How do categories compare? | horizontal or vertical bars | line for unordered categories |
| How is a sample distributed? | histogram | bar chart of raw values |
| How does a value compare to a threshold? | gauge or progress bar | donut |
| What are the parts of a whole? | stacked bar, or donut for 2–4 parts | donut with 8 slices |
| Is there a relationship between two variables? | scatter | dual-axis line |
| What is the status of a system? | status badge + metric | colour-only dot |

## Integrity rules

1. Bar charts start at zero.
2. Line charts may use a non-zero baseline only when the variation is the point; label the axis and do not truncate silently.
3. Label units and time windows.
4. State the sample size for distributions.
5. Do not use 3D, shadows, or perspective.
6. Do not use more than three series unless the chart is exploratory.
7. Use one accent series; the rest are silver/grey.
8. Legends must match the visual encoding exactly.
9. Round values consistently; do not show false precision.
10. Illustrative data must say “illustrative”.

## Components

### `lineChart(x, y, w, h, series, options)`

- `series`: `number[]` or `number[][]`.
- `labels`: x-axis labels.
- `colors`: series colours.
- `area`: fill under the line.
- `points`: show point markers.
- `min` / `max`: explicit domain.
- `ticks`: number of horizontal grid lines.

Use for trends over time. The last point gets a filled marker; earlier points are hollow. Do not connect unrelated categories.

### `barChart(x, y, values, options)`

- `width`, `height`, `labels`, `showValues`, `max`, `colors`.
- Starts at zero.
- The last bar is fully opaque; earlier bars are 62% opacity to create emphasis without a second colour.

Use for category comparison. For long category names, switch to horizontal bars (not yet a separate component; rotate the chart or use a table).

### `histogram(x, y, values, options)`

- `bins`, `curve`, `labels`.
- Draws bar counts plus an optional normal overlay.
- The y-axis is frequency; the x-axis is the measured value.

Always state the number of samples and the bin width if it is not obvious.

### `distributionChart(x, y, options)`

- Standard normal curve with 1/2/3 sigma bands.
- Accepts `mean` / `stdDev` or a sample via `values`.
- Labels the 34.13% / 13.59% / 2.14% bands.

Use for explaining variance or tolerance, not for comparing categories.

### `donutChart(cx, cy, radius, segments, options)`

- Segments accept a number or `{ value, label, color }`.
- Shows a track, segments, and optional centre value/label.
- Use 2–4 segments. If you need 6, use a bar chart.
- The centre label must not repeat the chart title.

### `progressBar(x, y, width, value, options)`

- `max`, `label`, `color`, `thickness`, `showValue`.
- Use for capacity, completion, or quota.
- Always show the percentage or the raw value.

### `dataTable(x, y, headers, rows, options)`

- For exact values that should not be encoded as length or angle.
- First column is emphasized; other columns use mono.
- Right-align numeric columns when extending the component.

## Composition

- Chart title: 12 px body semibold; subtitle: 9 px mono.
- Plot frame: 1 px `line`; grid at 22% opacity.
- Axis labels: 9 px mono muted.
- Legend: bottom-left, 10 px mono, one row if possible.
- Annotations: one accent line or label, not five.
- Panels: 12–16 px radius, 1.5 px border, 24 px internal padding.

## Colour

Series palette:

1. `accent` — the argument.
2. `lineStrong` — comparison/baseline.
3. `info` — secondary category.
4. `warning` — attention.
5. `danger` — failure.
6. `accentSecondary` — supporting lime.

Do not use status colours as arbitrary series colours. Do not use lime for “positive” and red for “negative” unless the chart is explicitly a variance chart.

## Accessibility

- Do not rely on colour alone; use labels, dash patterns, or direct annotation.
- Provide a text summary of the key finding near the chart.
- Keep tick labels at 9 px minimum.
- Ensure the chart remains legible in grayscale.
- For SVG, include `<title>`/`<desc>` on the document; for inline charts, add an `aria-label` on the wrapping group or a visible caption.

## Anti-patterns

- Dual y-axes with different units.
- Pie charts with many slices.
- Truncated bar axes.
- Gradient area fills that obscure grid lines.
- Decorative “sparkle” lines.
- Animation that delays reading.
- A chart with no units, source, or time window.
