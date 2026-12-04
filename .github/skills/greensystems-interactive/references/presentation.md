# Presenting a diagram

A presentation is a path through one diagram. The diagram never changes; the camera and the emphasis do. That is what keeps a slide deck made this way honest: every slide is a view of the same structure.

## How a slide behaves

- The camera moves to frame the `focus` nodes with a margin, and never zooms in more than about twice the fit-to-screen size, so neighbours stay in view.
- Focus nodes are at full strength. Other nodes dim, or stay hidden when `presentation.progressive` is on and no earlier slide has shown them.
- Connections between two visible focus nodes carry a slow moving dash, which shows direction without adding a second animation to the page.
- The bar at the bottom shows the slide number, title and notes, with one segment per slide. Click a segment to jump.
- The address changes to `#slide=<n>`, so a link opens the presentation on that slide.
- Hover and click keep working during a presentation. A presenter can pin any node to answer a question and press `Esc` to return to the slide.

## Choosing slides

| Diagram | A good path |
|---|---|
| Org chart | Leadership → the first level → one slide per department with its teams → the whole organization. |
| Process or flow | Trigger → each phase in order → the decision and its branches → the complete flow. |
| Architecture | The request entering → each layer → the data stores → the whole system. |
| Entity relationship | The central entity → each relationship with its neighbour → the full model. |

Rules of thumb:

- A slide that focuses one node is an introduction; use it once or twice.
- A slide with a parent and its children explains a relationship; this is the workhorse.
- Never focus two unrelated corners of the canvas in one slide. The camera would zoom out to fit both and the slide becomes an overview without saying so.
- If two consecutive slides have the same `focus`, merge them and put the second point in the notes.

## Progressive or dimmed

| Use `progressive: true` when | Leave it off when |
|---|---|
| The structure is being introduced for the first time. | The audience already knows the structure. |
| Order matters: each part depends on the previous one. | You compare parts and the context must stay visible. |
| The diagram is dense and would overwhelm on slide one. | The diagram has fewer than eight nodes. |

With `progressive` on, list on each slide every node that must be visible from then on. A node no slide focuses appears on the first slide with an empty `focus`, which is one more reason to end on the whole diagram.

## Automatic slides

Without `slides`, the page builds them: slide one is the title and description over the whole diagram, then one slide per level of the graph in the order `"motion": "build"` reveals nodes. A slide title is the first three labels of its level. This is a reasonable default for a quick review; write your own slides for anything you present to people.

## Unattended screens

`"presentation": { "autoplay": 8, "loop": true }` advances every eight seconds and starts over. Autoplay shows a play and pause button, restarts its timer when the reader navigates by hand, stops on the last slide unless `loop` is on, and does not start under `prefers-reduced-motion`. Open the file with `#slide=1` to start in presentation mode.

## Checklist

- [ ] Five to nine slides, each with a title of two to five words.
- [ ] Each `focus` is one connected part of the diagram.
- [ ] The path follows the reading direction.
- [ ] The last slide has an empty `focus`.
- [ ] Notes are sentences a person would say, without facts that are missing from the nodes.
- [ ] Walk the deck once with the arrow keys and once with the mouse.
