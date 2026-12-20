# Agent skills

Skills for coding agents (Claude Code, Codex, OpenCode and others that read `SKILL.md`), one folder per skill under `skills/`.

| Skill                                                          | What it does                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [interactive-prototype](skills/interactive-prototype/SKILL.md) | Ideate structurally different variants of one component or screen as a clickable HTML prototype, then mix and match them. Mobile apps in phone frames, web UI in browser windows with switchable viewports, grounded in the project's own tokens and components, reviewed round by round in [Plannotator](https://github.com/backnotprop/plannotator). |

## Install

Copy or symlink a skill folder into your agent's skills directory, for example:

```bash
git clone https://github.com/Orakemu-Org/agent-skills.git
ln -s "$PWD/agent-skills/skills/interactive-prototype" ~/.agents/skills/interactive-prototype
# or ~/.claude/skills/interactive-prototype for Claude Code
```

`interactive-prototype` is user-invoked: run `/interactive-prototype` (or ask for it by name) in the project you want to prototype.

## Tests

```bash
node --test skills/*/tests/*.test.mjs
```
