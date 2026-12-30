# Skills (Markdown only)

Claude skill files collected from seven open-source projects, kept for reference.
Each skill is a folder with a `SKILL.md` file and, for many, a `references/` folder
of further Markdown files that the skill points to.

Only the Markdown files that belong to a skill are here, plus each project's
licence file. Scripts, images, templates and the projects' own READMEs, changelogs
and docs are left out. The folder layout inside each project is kept as it was, so
the links between a skill and its reference files still work.

| Folder | Source | Licence | Skills | .md files |
|---|---|---|---:|---:|
| [`anthropic-skills`](anthropic-skills/) | [anthropics/skills](https://github.com/anthropics/skills) | Apache 2.0 (a `LICENSE.txt` in each skill) | 18 | 133 |
| [`blender-skills`](blender-skills/) | [arjun988/blender-skills](https://github.com/arjun988/blender-skills) | MIT | 94 | 260 |
| [`claude-animation-skills`](claude-animation-skills/) | [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) | MIT | 11 | 11 |
| [`claude-code-game-studios`](claude-code-game-studios/) | [Donchitos/Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | MIT | 74 | 186 |
| [`claude-reverse-engineering-skill`](claude-reverse-engineering-skill/) | [EncidXVII/claude-reverse-engineering-skill](https://github.com/EncidXVII/claude-reverse-engineering-skill) | Apache 2.0 | 1 | 16 |
| [`open-design`](open-design/) | [nexu-io/open-design](https://github.com/nexu-io/open-design) | Apache 2.0; some design templates MIT (their own `LICENSE`) | 562 | 1,020 |
| [`unreal-engine-skills`](unreal-engine-skills/) | Unreal Engine skills for Claude Code, by Epic Games | MIT | 3 | 5 |
| **Total** | | | **763** | **1,631** |

All rights stay with the original authors. Each file is unchanged and is used under
the licence kept next to it.

**Where to look:** in `blender-skills`, `claude-code-game-studios` and part of
`open-design`, the skills sit in a hidden `.claude/skills/` folder, as in the
original projects.

## Left out

- **PlantUML skill** and Anthropic's **doc-coauthoring** skill and skill **template**:
  they come with no licence file, so they may not be shared again here.
- The `.cursor/skills/` folder of `blender-skills`: it is an exact copy of
  `.claude/skills/`.
- A second copy of the reverse-engineering skill: it is identical to
  `claude-reverse-engineering-skill`.
