# Terminal and window template

## When to use

Developer workflows, command-line tutorials, tool pipelines, release steps, and any diagram where a command or a screen is the subject.

## Structure

1. Header: what the sequence achieves, and on which system.
2. One to three windows in reading order, left to right or top to bottom.
3. Connectors between windows, labelled with what moves: a file, an artefact, a signal.
4. Optional supporting cards: the input file, the result, a key-value sheet.
5. Footer: “illustrative” if the commands or output are placeholders.

## Content prompts

- Which commands does the reader need to see? (Two or three, not a session.)
- What is the real output of each?
- Which operating system and shell does the audience use?
- What is the single result that matters?
- Should the commands type, or is a static screen enough?

## Layout

- Canvas: 1280 × 700 for two windows and two cards; 1600 × 900 for three or four windows.
- Terminal: 480–700 px wide. `height ≈ title bar + 32 + lines × 20`. A banner counts as two lines.
- Leave at least 100 px between windows for the connector and its label.
- Mono text 12–13 px. Do not shrink the font to fit more lines; cut lines instead.
- One accent window at most, usually the result.

## Component recipe

```js
import * as C from "../src/svg/index.js";

const first = { lines: [{ banner: "BUILD" }, { command: "npm run build" }, { text: "✓ built 24 assets", tone: "accent" }], typing: true };

const content = `
  ${C.connector([[580, 235], [700, 235]], { label: "ARTEFACTS", color: C.theme.accent, width: 2 })}
  ${C.terminal(60, 120, 520, 230, { os: "macos", title: "zsh — project", ...first })}
  ${C.terminal(700, 120, 520, 230, {
    os: "windows",
    title: "Windows PowerShell",
    prompt: "PS C:\\dev>",
    typing: true,
    delay: C.terminalDuration(520, 230, first),
    lines: [{ command: "npm run check" }, { text: "✓ up to date", tone: "accent" }],
  })}
`;

const output = C.svg(content, { width: 1280, height: 470, title: "Build and check", description: "A build on macOS followed by a check on Windows." });
```

## Generator recipe

```json
{
  "$schema": "../schema/diagram.schema.json",
  "title": "Build and check",
  "width": 1280,
  "height": 470,
  "nodes": [
    { "id": "build", "type": "terminal", "os": "macos", "label": "zsh — project", "typing": true,
      "x": 60, "y": 120, "width": 520, "height": 230,
      "lines": [{ "banner": "BUILD" }, { "command": "npm run build" }, { "text": "✓ built 24 assets", "tone": "accent" }] },
    { "id": "check", "type": "terminal", "os": "windows", "label": "Windows PowerShell", "prompt": "PS C:\\dev>",
      "x": 700, "y": 120, "width": 520, "height": 230,
      "lines": [{ "command": "npm run check" }, { "text": "✓ up to date", "tone": "accent" }] }
  ],
  "edges": [{ "from": "build", "to": "check", "label": "ARTEFACTS", "accent": true }]
}
```

See `examples/terminal-windows.json` and `examples/library-windows.svg`.

## Checks

- [ ] Every command and every line of output is real, or the diagram is marked illustrative.
- [ ] The reader can follow the order of the windows without numbers.
- [ ] No line is cut where its ending matters.
- [ ] Window chrome matches the audience's system, in the main palette.
- [ ] Typing is used only when the order of commands is the point, and finishes in under 8 seconds.

## Anti-patterns

- A terminal as decoration around text that is not a command.
- A full session log; nobody reads thirty lines in a diagram.
- Invented output, version numbers or paths.
- Red, yellow and green window buttons.
- Several typing terminals at the same time.
