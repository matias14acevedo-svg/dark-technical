# Flowchart template

## When to use

Approvals, incident response, onboarding, fulfilment, support escalation, and any process with decisions.

## Structure

1. Header: process name, scope, owner, date.
2. Optional swimlanes for multiple owners.
3. Start terminator.
4. Process steps with a sequence number.
5. Decision diamond with labelled branches.
6. Exception or correction route outside the main row.
7. End terminator.
8. Footer: legend and notes.

## Content prompts

- Where does the process start and end?
- Who performs each step?
- Which steps are decisions, and what are the exact conditions?
- What happens on failure, timeout, or rejection?
- Which steps can run in parallel?
- What is the happy path?

## Layout

- Direction: left → right for a short flow, top → bottom for long flows.
- Canvas: 1200 × 780 or 1600 × 900.
- Process node: 200–230 × 90–120 px.
- Decision: 150–190 × 90–120 px.
- Gap: 32–48 px.
- Exception route: below the main row, dashed, labelled.
- Swimlane height: 180–240 px.

## Component recipe

```js
import * as C from "../src/svg/index.js";
import { theme } from "../src/svg/components.js";

const content = `
  ${C.swimlane(60, 180, 1080, 200, "REQUESTER", { icon: "user" })}
  ${C.swimlane(60, 420, 1080, 230, "SERVICE TEAM", { icon: "team" })}
  ${C.terminator(180, 280, "Start", { radius: 34, icon: "start" })}
  ${C.processStep(300, 228, "Submit request", {
    subtitle: "Portal / API", icon: "file-text", width: 220, height: 104, number: 1,
  })}
  ${C.decisionNode(650, 280, "Valid?", { width: 150, height: 92 })}
  ${C.processStep(820, 228, "Request info", {
    subtitle: "Clarification", icon: "prompt", width: 220, height: 104, number: 3,
  })}
  ${C.connector([[520, 280], [575, 280]], { color: theme.accent, width: 2 })}
  ${C.connector([[725, 280], [820, 280]], { color: theme.accent, width: 2, label: "YES" })}
  ${C.connector([[650, 326], [650, 420], [410, 420], [410, 472]], {
    color: theme.lineStrong, label: "NO / CLARIFY",
  })}
`;

const output = C.flowchart(content, {
  width: 1200,
  height: 780,
  title: "Request flow",
  description: "Request validation with a clarification branch.",
});
```

## Checks

- [ ] Start and end are unambiguous.
- [ ] Every decision branch has a condition label.
- [ ] The happy path is the most visually prominent.
- [ ] Exception routes do not cross the main path.
- [ ] Lane ownership is explicit.
- [ ] Sequence numbers are used only when order matters.

## Anti-patterns

- Decision diamonds without labels.
- Multiple start nodes.
- A “NO” branch that disappears.
- Using swimlanes when one owner performs everything.
- Mixing process steps and data stores in one row.
