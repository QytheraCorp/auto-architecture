# CLAUDE.md

@AGENTS.md

## Claude Code

- Project skills are in `.claude/skills/` and the `architecture-reviewer` subagent is in `.claude/agents/`.
- `.claude/settings.json` allows the project checks and generators without asking for permission.
- `__CHECK__` verifies the architecture rules; it is part of the `run-checks` skill.
- Before finishing a task, follow the `run-checks` skill; after a larger change, ask the `architecture-reviewer` subagent for a review.
