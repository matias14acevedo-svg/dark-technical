# Windows and terminals

Use a window when the diagram is about software someone sees: a command being run, a tool in a pipeline, a screen in a process. A window is a frame, not decoration. If the content would read the same in a plain card, use a card.

## Window frame

```js
import { windowFrame, windowContentBox } from "../src/svg/index.js";

const area = windowContentBox(60, 400, 520, 240, { os: "windows" });
const content = rect(area.x + 24, area.y + 24, 180, 56, "Head of Platform", { accent: true });

windowFrame(60, 400, 520, 240, {
  os: "windows",
  title: "Org chart — Platform",
  icon: "org-chart",
  content,
});
```

| Option | Default | Notes |
|---|---|---|
| `os` | `macos` | `macos` or `windows` |
| `title` | `""` | centred on macOS, left-aligned on Windows |
| `icon` | null | Windows only; an icon name from the registry |
| `content` | `""` | markup already positioned in document coordinates |
| `active` | true | the active macOS window gets one lime button |
| `accent` | false | lime border for the one window that matters |
| `titleFace` | `sans` | `sans`, `mono` or `tech` (Lazenby Computer, caps-only) |
| `fill` | canvas | body colour |

`windowContentBox(x, y, w, h, { os })` returns the area below the title bar. The title bar is 30 px on macOS and 32 px on Windows. Content is not clipped: lay it out inside the box.

### Chrome rules

- macOS: three round buttons on the left, title centred, 10 px corners.
- Windows: optional icon and title on the left; minimise, maximise and close glyphs on the right; 7 px corners.
- Buttons are grey. The system does not draw red, yellow and green buttons: they are not in the palette, and three saturated dots would pull the eye from the content.
- No operating-system logos or wordmarks. Describe the system in the title or an eyebrow if it matters.
- One accent window per diagram at most.
- Minimum useful size: 280 × 160 px.

## Terminal

```js
import { terminal, terminalDuration } from "../src/svg/index.js";

terminal(60, 120, 520, 230, {
  os: "macos",
  title: "zsh — project",
  lines: [
    { banner: "DEPLOY" },
    { command: "npm run check" },
    "> project@1.0.0 check",
    { text: "✓ all checks passed", tone: "accent" },
    { command: "git push", prompt: "main $" },
    { text: "# pushed to origin", tone: "muted" },
  ],
});
```

### Lines

| Form | Renders |
|---|---|
| `"text"` | output in Silver |
| `{ text, tone }` | output; `tone` is `output` (Silver), `strong` (white), `muted` (grey) or `accent` (lime) |
| `{ command, prompt }` | a lime prompt and a white command |
| `{ banner }` | a two-row title in the tech face |

The default prompt is `$` on macOS and `>` on Windows. Set `prompt` on the terminal or on a line, for example `"PS C:\\dev>"`.

| Option | Default | Notes |
|---|---|---|
| `fontSize` | 12 | mono; 12–14 px reads well |
| `lineHeight` | `fontSize × 1.6` | |
| `padding` | 16 | |
| `cursor` | true | a lime block after the last line |
| `typing` | false | type each command once |
| `speed` | 22 | characters per second |
| `delay` | 0.4 | seconds before the first line |
| `pause` | 0.35 | seconds between a command and what follows |

A line that is too long is cut with an ellipsis. When there are more lines than rows, the terminal keeps the latest ones, like a real terminal. Size the window for the lines you need: `height ≈ title bar + 32 + lines × lineHeight`, and count a banner as two lines.

### Tone rules

- White (`command`, `strong`) is for what the reader must read: commands and results.
- Silver (`output`) is ordinary output.
- Grey (`muted`) is for comments only. It is too dark for anything the reader needs.
- Lime (`accent`) is for one or two lines: a success, the value that matters. The prompt is already lime.
- Do not colour errors red. Write the error text in white and say what it is.

### Typing

`typing: true` types each command at `speed` characters per second. A command's output appears when the command is complete, and the next command starts after `pause`. It plays once and holds the final screen.

- It is opt-in. A static terminal is the default and has a steady cursor.
- With reduced motion, or in a viewer without CSS animation, the terminal shows its final screen.
- Typing uses a locked character advance, so it stays aligned whichever monospace font the viewer has.
- `terminalDuration(w, h, options)` returns the seconds a terminal needs. Use it to start a second terminal when the first one ends: `delay: terminalDuration(…)`.
- Keep a typed sequence under 8 seconds. Type the two or three commands that matter, not a whole session.
- Typing counts as one of the two motion types a diagram may use.

## In the generator

```json
{
  "id": "shell",
  "type": "terminal",
  "os": "windows",
  "label": "Windows PowerShell",
  "prompt": "PS C:\\dev>",
  "typing": true,
  "x": 700, "y": 120, "width": 520, "height": 230,
  "lines": [
    { "command": "npm run check" },
    { "text": "✓ specification is valid", "tone": "accent" }
  ]
}
```

- `terminal` node: `label` is the window title; `os`, `lines`, `typing`, `speed` and `prompt` as above.
- `window` node: `label` is the title, `subtitle` is a centred caption, `icon` and `os` set the chrome. List it before the nodes that sit inside it, because nodes are drawn in order.
- With `"motion": "build"`, a typing terminal starts 0.4 s after its node is revealed.

See `examples/terminal-windows.json` and `examples/library-windows.svg`.

## Honesty

Terminal text reads as evidence. Show only commands and output the user gave you, or that you ran yourself. If the output is a placeholder, mark the diagram as illustrative. Never fabricate a passing test run, a version number or a file path.

## Checks

- [ ] The window frames software the reader would recognise as a screen.
- [ ] Commands and output are real or marked illustrative.
- [ ] No line is cut where the reader needs the end of it.
- [ ] No red, yellow or green window buttons; no operating-system logos.
- [ ] At most one or two lime output lines per terminal.
- [ ] Typing, if used, takes under 8 seconds and ends on the complete screen.
