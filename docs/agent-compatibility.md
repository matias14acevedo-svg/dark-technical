# Agent compatibility

Dark Technical includes three project-level skills for AI coding agents.

| Skill | Teaches |
|---|---|
| `dark-technical` | the visual system, component APIs, composition rules and quality gate |
| `dark-technical-interactive` | interactive pages: hover text, facts, slides, presentation and export |
| `dark-technical-editor` | editor-style interfaces: document model, interaction rules and interface kit |

## Locations

| Agent | Path | Status |
|---|---|---|
| Codex / general | `.agents/skills/<skill>/` | canonical |
| Claude Code | `.claude/skills/<skill>/` | mirror |
| OpenCode | `.opencode/skills/<skill>/` | mirror |

The three copies of each skill contain the same `SKILL.md`, `references/`, and `templates/`. Edit the canonical `.agents` copy only.

## Sync

```bash
npm run sync:skills
node tools/sync-skills.js --check
```

The sync script:

- treats every folder under `.agents/skills/` that holds a `SKILL.md` as a skill, and checks that its front matter names the folder;
- copies `SKILL.md`, `references/`, and `templates/` from `.agents` to both mirrors;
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

`AGENTS.md` at the repository root adds project-wide instructions for agents. It points to the canonical skill and the check command.

## Adding or changing guidance

1. Edit files under `.agents/skills/<skill>/`. A new skill is a new folder with a `SKILL.md` whose `name` matches the folder.
2. Run `npm run sync:skills`.
3. Run `node tools/sync-skills.js --check`.
4. Update `docs/agent-compatibility.md` if the structure changes.

Do not edit `.claude` or `.opencode` directly; the next sync will overwrite them.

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
- **Mirror check fails:** run `npm run sync:skills`.
- **Agent ignores the palette:** point it at `.agents/skills/dark-technical/SKILL.md` and the token file explicitly.
- **Agent invents data:** restate the facts and the rule that missing facts must be requested, not guessed.
- **Generated SVG has duplicate IDs:** use the document helpers (`svg`, `orgChart`, `flowchart`, `architecture`, `dashboard`) rather than hand-writing `<svg>` wrappers.
