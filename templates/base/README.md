# __PROJECT_NAME__

Project generated with [auto-architecture](https://www.npmjs.com/package/auto-architecture).

## Requirements

- Node.js __NODE_ENGINE__

## Scripts

- `__PM__ install`: install dependencies
- `__PM_RUN__ dev`: start in development mode (reloads on change)
- `__PM_RUN__ start`: start in production mode
- `__PM__ test`: run the tests
- `__CHECK__`: check the architecture rules
- `__GENERATE__ <type> <Name>`: generate code that follows the architecture

The server listens on `http://localhost:3333` (override it with the `PORT` environment variable). `GET /health` returns `{ "status": "ok" }` and the server shuts down gracefully on `SIGTERM`/`SIGINT`.

@@if extra=ai,github,docs
## Documentation

@@if extra=docs
- `docs/ARCHITECTURE.md`: how the code is organized and why.
- `docs/adr/`: architecture decision records.
- `CONTRIBUTING.md`: setup, workflow and checks.
@@endif
@@if extra=ai
- `AGENTS.md`: instructions for AI coding agents.
@@if ai=claude
- `CLAUDE.md` and `.claude/`: Claude Code instructions, skills and the `architecture-reviewer` subagent.
@@endif
@@if ai=copilot
- `.github/copilot-instructions.md`: GitHub Copilot instructions.
@@endif
@@if ai=gemini
- `GEMINI.md`: Gemini CLI instructions.
@@endif
@@endif
@@if extra=github
- `.github/`: CI workflow, Dependabot, pull request and issue templates.
@@endif

@@endif
## Generators

Create new pieces following the project architecture:

```bash
__GENERATE__ <type> <Name>
```

See `.auto-architecture.json` for the configuration this project was generated with.
