# Agent compatibility

Dark Technical includes three project-level skills for AI coding agents.

| Skill | Teaches |
|---|---|
| `dark-technical` | the visual system, component APIs, composition rules and quality gate |
| `dark-technical-interactive` | interactive pages: hover text, facts, slides, presentation and export |
| `dark-technical-editor` | editor-style interfaces: document model, interaction rules and interface kit |

## Locations

The skills follow the open Agent Skills format: a folder with a `SKILL.md` (front matter `name` and `description`) plus `references/` and `templates/`. The repository keeps one canonical copy and three mirrors, so every agent below finds them when the repository is opened as the project.

| Folder | Status | Read by |
|---|---|---|
| `.agents/skills/<skill>/` | canonical | OpenAI Codex (CLI, IDE, cloud), Gemini CLI, Cursor, GitHub Copilot, Amp, goose, Windsurf / Devin, Kiro CLI 3.7.1 or later, Factory, Roo Code, OpenCode |
| `.claude/skills/<skill>/` | mirror | Claude Code, Cline; also Copilot, Cursor, OpenCode, Amp and goose |
| `.opencode/skills/<skill>/` | mirror | OpenCode |
| `.github/skills/<skill>/` | mirror | GitHub Copilot, including the VS Code harness that lists only this folder |

The four copies of each skill contain the same `SKILL.md`, `references/`, and `templates/`. Edit the canonical `.agents` copy only.

### Chat apps: upload a ZIP

Claude.ai and the Claude apps, ChatGPT and the OpenAI API take skills as uploaded archives.

```bash
npm run pack:skills
```

This writes `dist/skills/dark-technical.zip`, `dark-technical-interactive.zip` and `dark-technical-editor.zip`. Each holds one top-level folder named like the skill with exactly one `SKILL.md`, as both platforms require. The archived `SKILL.md` carries a short description (200 characters at most, the Claude.ai limit); the repository copy keeps the full one. The published site also serves them under `downloads/skills/`.

- **Claude.ai / Claude apps:** upload the ZIP as a custom skill, following the Claude help article listed under Sources.
- **ChatGPT:** Plugins › Plugin Directory › Skills › Add › Upload from your computer. Available on Business, Enterprise, Edu and Healthcare plans.
- **OpenAI API:** upload the ZIP as a skill; limits are 50 MB per archive, 25 MB per file and 500 files.

An uploaded skill teaches the visual system and the rules. The components, the generator and `npm run check` live in the repository, so the result in a chat is SVG written by the model following the skill.

### Sources

Checked on 3 December 2026 against each tool's documentation:

| Tool | Documentation |
|---|---|
| OpenAI Codex | https://learn.chatgpt.com/docs/build-skills |
| ChatGPT | https://help.openai.com/en/articles/20001066 |
| OpenAI API | https://developers.openai.com/api/docs/guides/tools-skills |
| Claude Code | https://code.claude.com/docs/en/skills |
| Claude.ai | https://support.claude.com/en/articles/12512198-how-to-create-custom-skills |
| OpenCode | https://opencode.ai/docs/skills/ |
| GitHub Copilot | https://docs.github.com/en/copilot/concepts/agents/about-agent-skills, https://code.visualstudio.com/docs/agents/reference/agent-skills-reference |
| Cursor | https://docs.grok.com/build/agents-window/skills (cursor.com/docs/skills redirects there; unconfirmed that it is still Cursor's documentation) |
| Gemini CLI | https://geminicli.com/docs/cli/skills/ |
| Amp | https://ampcode.com/docs/customize/skills |
| goose | https://goose-docs.ai/docs/guides/context-engineering/using-skills |
| Windsurf / Devin | https://docs.devin.ai/desktop/cascade/skills |
| Kiro | https://kiro.dev/docs/skills/ |
| Factory | https://docs.factory.com/cli/configuration/skills |
| Roo Code | https://roocodeinc.github.io/Roo-Code/features/skills |
| Cline | https://docs.cline.bot/features/skills |

The ChatGPT help article gives no archive structure or size limit; the structure and limits above come from the OpenAI API guide and are unconfirmed for the ChatGPT interface. The Claude.ai article mentions a size limit without a number.

## Sync

```bash
npm run sync:skills
node tools/sync-skills.js --check
```

The sync script:

- treats every folder under `.agents/skills/` that holds a `SKILL.md` as a skill, and checks that its front matter names the folder;
- copies `SKILL.md`, `references/`, and `templates/` from `.agents` to the three mirrors;
- removes a mirrored skill whose canonical folder is gone;
- removes files in the mirrors that no longer exist in the canonical copy;
- normalizes line endings for comparison;
- supports `--check` for CI.

## Using the skill

Open the repository as the project root, then ask the agent for a diagram. The skill triggers on technical diagrams, workflows, org charts, architecture maps, dashboards, charts, and infographics.

Example prompts:

- “Diagram our checkout flow with the payment service, retry branch, and queue.”
- “Create an org chart for the platform team from this reporting list.”
- “Turn this incident timeline into a Dark Technical SVG.”
- “Add a histogram and a normal overlay to explain the latency distribution.”
- “Build an icon-led architecture map for the data platform.”

The agent should:

1. read `SKILL.md`;
2. extract facts without inventing them;
3. choose a diagram type from `references/diagram-types.md`;
4. compose from `src/svg/`;
5. check the result against `references/quality-checklist.md`;
6. run `npm run check` when editing the repository.

## Repository guidance

`AGENTS.md` at the repository root adds project-wide instructions for agents. It points to the canonical skill and the check command. Codex, Cursor, Copilot, Gemini CLI, OpenCode, goose, Amp, Windsurf, Factory, Roo Code and others read it (https://agents.md/). Claude Code (v2.1.277 or later) reads it only when there is no `CLAUDE.md` in the folder or above it.

## Adding or changing guidance

1. Edit files under `.agents/skills/<skill>/`. A new skill is a new folder with a `SKILL.md` whose `name` matches the folder.
2. Run `npm run sync:skills`.
3. Run `node tools/sync-skills.js --check`.
4. Update `docs/agent-compatibility.md` if the structure changes.

Do not edit `.claude`, `.opencode` or `.github/skills` directly; the next sync will overwrite them. After changing a skill, run `npm run pack:skills` again to refresh the upload archives.

## Skill content

- `SKILL.md` — design intent, tokens, workflow, composition rules, output requirements, quality gate.
- `references/color-palette.md`
- `references/typography.md`
- `references/geometry.md`
- `references/composition.md`
- `references/connectors.md`
- `references/diagram-types.md`
- `references/iconography.md`
- `references/charts.md`
- `references/generator.md`
- `references/quality-checklist.md`
- `templates/architecture.md`
- `templates/flowchart.md`
- `templates/org-chart.md`
- `templates/infographic.md`
- `templates/dashboard.md`
- `templates/charts.md`
- `templates/data-story.md`
- `templates/timeline.md`
- `templates/network.md`

## Troubleshooting

- **Skill not detected:** confirm the file is inside the project root and named exactly `SKILL.md`.
- **Upload rejected:** upload the ZIP from `npm run pack:skills`, not a ZIP of the repository or of loose files; it must hold one top-level folder named like the skill.
- **Mirror check fails:** run `npm run sync:skills`.
- **Agent ignores the palette:** point it at `.agents/skills/dark-technical/SKILL.md` and the token file explicitly.
- **Agent invents data:** restate the facts and the rule that missing facts must be requested, not guessed.
- **Generated SVG has duplicate IDs:** use the document helpers (`svg`, `orgChart`, `flowchart`, `architecture`, `dashboard`) rather than hand-writing `<svg>` wrappers.
