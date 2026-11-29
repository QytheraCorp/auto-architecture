# Contributing to __PROJECT_NAME__

## Setup

1. Use Node.js __NODE_ENGINE__ (with nvm: `nvm use`, which reads `.nvmrc`).
2. Install the dependencies: `__PM__ install`.
3. Start the development server: `__PM_RUN__ dev`, then open http://localhost:3333.
@@if extra=env
4. Copy `.env.example` to `.env` to change the configuration locally.
@@endif

## Workflow

1. Create a branch from `main` (for example `feat/order-history` or `fix/login-error`).
2. Make the change, with tests. Read `docs/ARCHITECTURE.md` first if you are new to the project.
3. Run the checks below; all of them must pass.
4. Commit using [Conventional Commits](https://www.conventionalcommits.org): `feat: add order history`, `fix: handle missing user`.
5. Open a pull request and fill in the template.

## Checks

- Tests: `__PM__ test` (watch mode: `__PM_RUN__ test:watch`)
- Architecture rules: `__CHECK__`
@@if lang=ts
- Type check: `__PM_RUN__ typecheck`
- Build: `__PM_RUN__ build`
@@endif
@@if extra=eslint
- Lint: `__PM_RUN__ lint`
- Formatting: `__PM_RUN__ format:check` (fix with `__PM_RUN__ format`)
@@endif

## Generating code

Use the generators instead of creating files by hand, so new code follows the same structure:

```bash
__GENERATE__ <type> <Name>
```

@@if arch=mvc
Types: `controller`, `model` and `view`.
@@else
Types: `entity`, `repository`, `usecase` and `controller`.
@@endif

## Architectural decisions

Significant decisions (a new layer, a database, a framework or library that changes how the code is written) are recorded as an ADR in `docs/adr/`. See `docs/adr/README.md`.
@@if extra=ai

## AI coding agents

@@if ai=claude
`AGENTS.md` holds the instructions for AI agents, and `.claude/skills/` the step-by-step workflows they follow. Keep them up to date when the conventions change.
@@else
`AGENTS.md` holds the instructions for AI agents. Keep it up to date when the conventions change.
@@endif
@@endif
