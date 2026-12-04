# Quality checklist

Run this audit before delivering any diagram. Fix the cause, not the symptom.

## Facts

- [ ] Every label, number, date, and relationship comes from the user or a cited source.
- [ ] No invented reporting lines, metrics, process steps, or ownership.
- [ ] Sample or illustrative data is labelled as such.
- [ ] Units, time windows, and sample sizes are present where relevant.
- [ ] Names and titles are spelled consistently.

## Structure

- [ ] The diagram type matches the content and the reader's question.
- [ ] Reading direction is obvious without explanation.
- [ ] One primary focal point; secondary elements recede.
- [ ] Groups have a real semantic boundary and a name.
- [ ] No node is present only to fill space.
- [ ] The diagram fits on one screen or one printed page, or is explicitly split.

## Layout

- [ ] Margins are consistent (40–72 px).
- [ ] Sibling nodes share a size and a baseline.
- [ ] Gaps are consistent and semantically differentiated.
- [ ] No text overflows a node or collides with a connector.
- [ ] Long labels wrap on word boundaries; no arbitrary hyphenation.
- [ ] Legend and footer align to the content margin.
- [ ] Icons are optically centred in their tiles.

## Connectors

- [ ] Orthogonal segments with 90° bends.
- [ ] Edges attach to node boundaries, never centres.
- [ ] Arrowheads touch the target edge.
- [ ] Every non-obvious edge, decision branch, and interface is labelled.
- [ ] Labels have a canvas halo and avoid corners.
- [ ] No connector passes through an unrelated node.
- [ ] Dash, weight, and colour have consistent meanings.
- [ ] Edge count is justified; no “spaghetti” dependencies.

## Motion

- [ ] Motion was requested or clearly helps the reader; otherwise the diagram is static.
- [ ] Appearance follows the reading order; parents before children.
- [ ] Lines draw after their source is visible; labels and arrowheads arrive with the stroke.
- [ ] The whole build takes under 5 seconds.
- [ ] Structure plays once and holds; only state loops.
- [ ] At most two motion types in the diagram.
- [ ] The final frame is complete and correct with reduced motion enabled.

## Typography

- [ ] Three families maximum; fallbacks are specified.
- [ ] Body text is at least 11 px; chart ticks at least 9 px.
- [ ] Uppercase is limited to short metadata.
- [ ] No letter-spacing on body copy.
- [ ] Numbers align and use consistent precision.
- [ ] Text remains editable; no labels converted to paths.
- [ ] Display text uses Chakra Petch or a documented fallback; the OFL notice is preserved.

## Colour

- [ ] Canvas, surface, line, and text tokens are used consistently.
- [ ] Lime is reserved for emphasis, not decoration.
- [ ] Status colours are paired with a label or icon.
- [ ] Contrast passes at 100% zoom.
- [ ] The diagram remains readable in grayscale.
- [ ] No gradients, glows, or pure black/white.

## Charts

- [ ] Bar charts start at zero.
- [ ] Any truncated line axis is labelled.
- [ ] Axes have units and the time window is stated.
- [ ] Series count is justified; colours are semantic.
- [ ] Legend matches the encoding.
- [ ] No 3D or perspective.
- [ ] Key finding is stated in text near the chart.

## SVG and accessibility

- [ ] `xmlns`, `width`, `height`, and `viewBox` are present.
- [ ] `role="img"` and `aria-labelledby` are present.
- [ ] `<title>` and `<desc>` are unique and descriptive.
- [ ] IDs are unique across every inline SVG on the page.
- [ ] Marker IDs are scoped to the document.
- [ ] Decorative icons use `aria-hidden="true"`.
- [ ] Edges render behind nodes.
- [ ] No external fonts, scripts, or images are required for the core render.

## Repository checks

- [ ] `npm test` passes.
- [ ] `npm run validate` passes.
- [ ] `npm run build` regenerates assets deterministically.
- [ ] `node tools/build-icons.js --check` passes.
- [ ] `node tools/build-showcase.js --check` passes.
- [ ] `node tools/sync-skills.js --check` passes.
- [ ] The gallery renders at desktop and mobile widths.
- [ ] New components have tests and documentation.

## Final read

- [ ] The title tells the reader what this is.
- [ ] The description tells them why it matters.
- [ ] The first three seconds produce the intended takeaway.
- [ ] Nothing on the canvas is unexplained.
- [ ] The deliverable opens correctly in a browser and in a plain SVG viewer.
