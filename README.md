# auto-architecture

**Standardized project architectures for teams and AI agents.** Part of the Qythera infrastructure.

[![npm version](https://img.shields.io/npm/v/auto-architecture)](https://www.npmjs.com/package/auto-architecture)
[![Node.js](https://img.shields.io/node/v/auto-architecture)](https://nodejs.org)
[![license](https://img.shields.io/npm/l/auto-architecture)](https://www.npmjs.com/package/auto-architecture)

`auto-architecture` generates a production-ready Node.js project on a known architecture, together with the rules that AI coding agents need to work on it, and a command that verifies those rules. Instead of letting a model invent a new structure on every prompt, every system starts from the same foundation and stays on it.

```bash
npx auto-architecture
```

## Contents

- [Why](#why)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Supported stacks](#supported-stacks)
- [Features](#features)
- [Creating a project](#creating-a-project)
- [Working inside a project](#working-inside-a-project)
- [AI agents](#ai-agents)
- [Extras](#extras)
- [Project structure](#project-structure)
- [Architecture rules](#architecture-rules)
- [FAQ](#faq)
- [Contributing](#contributing)
- [License](#license)

## Why

AI coding agents are fast, but left alone they make structural decisions on every task: where a file goes, which library to use, how errors are handled. Over time the codebase drifts into several architectures at once.

`auto-architecture` removes those decisions from the prompt:

| Without                                   | With auto-architecture                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------ |
| Each project and prompt has its own shape | Every project starts from the same tested architecture                   |
| Agents guess the conventions              | Agents read an `AGENTS.md` written for the exact stack and its libraries |
| New code lands wherever the model decides | Generators create each piece in the right layer                          |
| Architecture rules live in people's heads | `check:architecture` enforces them locally, in agent workflows and in CI |

## Quick start

```bash
# Create a project (interactive)
npx auto-architecture

# Or non-interactive
npx auto-architecture orders-api --arch clean --lang ts --framework fastify \
  --extras eslint,ai,github --ai claude -y

# Run it
cd orders-api
npm run dev     # http://localhost:3333 (GET /health)
npm test
```

Requires **Node.js 22.12** or newer.

## How it works

```text
  1. Generate                  2. Build with AI                   3. Verify
  ───────────                  ────────────────                   ─────────
  npx auto-architecture   ──▶  agents read AGENTS.md and use ──▶  npm run check:architecture
  architecture, example,       the generators to add code         fails on broken layer rules,
  tests, rules for agents      in the right place                 locally and in CI
```

Each generated project pins the version of `auto-architecture` that created it as a dev dependency. Generators, checker and templates always match, whatever version is installed globally.

## Supported stacks

|                     | Options                                       |
| ------------------- | --------------------------------------------- |
| **Architecture**    | MVC, Clean Architecture                       |
| **Language**        | JavaScript (ES modules), TypeScript (strict)  |
| **Framework**       | Express 5, Fastify 5, NestJS 12 (TypeScript)  |
| **Package manager** | npm, pnpm, yarn                               |
| **Tests**           | Vitest, unit and HTTP tests in every project  |
| **Runtime**         | Node.js 22.12+ (Docker images use Node.js 24) |

That makes 10 architecture, language and framework combinations. Every one of them is covered by the end-to-end suite: generated, installed, tested, linted, type checked, built, started and stopped.

## Features

**Projects**

- A working example from the first run: an EJS home page (MVC) or a `users` API with create, list and get by id (Clean Architecture).
- Unit and HTTP tests that pass out of the box.
- Production basics: consistent 404 and error handling, graceful shutdown on `SIGTERM`, a `/health` route, configuration read in a single place.
- Consistent tooling: `.editorconfig`, `.nvmrc` and `.gitattributes`.

**AI agents**

- An `AGENTS.md` rulebook for the generated stack, read natively by OpenAI Codex, Cursor and others.
- Optional files for Claude Code (skills and a reviewer subagent), GitHub Copilot (per-layer instructions) and Gemini CLI.

**Quality**

- Generators for controllers, models, views, entities, repositories and use cases.
- An architecture checker that reports file and line, with JSON output for tools and agents.
- Optional ESLint + Prettier, CI workflow, Dependabot and architecture documentation.

**Safety**

- Never overwrites anything: a taken project name gets a free alternative (`my-app-2`).
- Nothing is written until every question is answered, and a failed generation leaves no partial project.
- Adding extras later keeps every file you changed.

## Creating a project

### Interactive

```bash
npx auto-architecture
```

The CLI asks for the name, architecture, language, framework, extras, AI assistants, package manager, install and git. Answered questions stay on screen as a summary.

Keys: `↑` `↓` move · `space` toggle · `a` toggle all · `enter` confirm · `esc` cancel.

### Non-interactive

Every question has a flag. Options that are not given are asked, or take their default with `--yes`.

| Option                       | Values                                                      | Default   |
| ---------------------------- | ----------------------------------------------------------- | --------- |
| `[project-name]`             | folder name, or `.` for the current (empty) folder          | `my-app`  |
| `-a, --arch`                 | `mvc`, `clean`                                              | `mvc`     |
| `-l, --lang`                 | `js`, `ts`                                                  | `js`      |
| `-f, --framework`            | `express`, `fastify`, `nest` (TypeScript only)              | `express` |
| `-e, --extras`               | `eslint`, `docker`, `env`, `ai`, `github`, `docs` or `none` | none      |
| `--ai`                       | `claude`, `copilot`, `gemini` or `none` (implies `-e ai`)   | none      |
| `--pm`                       | `npm`, `pnpm`, `yarn`                                       | `npm`     |
| `--install` / `--no-install` | install the dependencies                                    | yes       |
| `--git` / `--no-git`         | `git init` and a first commit                               | yes       |
| `-y, --yes`                  | use the defaults for every option not given                 |           |
| `--no-update-check`          | do not check for a newer version of the CLI                 |           |

```bash
# MVC + JavaScript + Express in the current folder, without git
npx auto-architecture . --arch mvc --lang js --framework express --no-git -y

# Clean Architecture + TypeScript + NestJS, with every extra and every assistant
npx auto-architecture billing --arch clean --lang ts --framework nest \
  --extras eslint,docker,env,ai,github,docs --ai claude,copilot,gemini --pm pnpm -y
```

## Working inside a project

Every project has scripts for the `auto-architecture` version it was generated with:

| Command                              | Description                                                        |
| ------------------------------------ | ------------------------------------------------------------------ |
| `npm run generate -- <type> <Name>`  | create a piece of code in the right layer, with a test when useful |
| `npm run check:architecture`         | verify the architecture rules                                      |
| `npx auto-architecture add [extras]` | add extras or AI assistants to the project                         |

With pnpm or yarn the `--` is not needed: `pnpm generate <type> <Name>`, `yarn check:architecture`.

### generate

| Architecture       | Types                                           |
| ------------------ | ----------------------------------------------- |
| MVC                | `controller`, `model`, `view`                   |
| Clean Architecture | `entity`, `repository`, `usecase`, `controller` |

```bash
npm run generate -- entity Order
npm run generate -- repository Order
npm run generate -- usecase CreateOrder
npm run generate -- controller Order
```

Generators never overwrite files, and they print what to wire next, such as registering a route or adding the use case to the composition root.

### check

```bash
npm run check:architecture           # readable report, exit code 1 on violations
npx auto-architecture check --json   # machine-readable report for tools and agents
```

```text
◇  Checking Clean Architecture rules in 24 files
│
◇  src/domain/entities/user.ts
│    12  domain may only use Node.js built-ins, found "fastify".  external package
│
└  1 violation found.
```

See [Architecture rules](#architecture-rules) for what is checked.

### add

```bash
npx auto-architecture add docs github
npx auto-architecture add --ai claude   # an assistant (adds the ai extra if missing)
npx auto-architecture add               # choose interactively
```

The project is rendered with and without the new extras and compared with your files. New files are created, files you never changed are updated (for example the README or the CI workflow, which mention the extras), and files you changed are kept and listed for review. `package.json` only gains the missing scripts and dependencies.

## AI agents

Select the `ai` extra to prepare the project for AI coding agents. `AGENTS.md` is always generated and is the single source of truth; the files of each assistant point to it.

| Assistant                  | Files                                                                                                                                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codex, Cursor and others   | `AGENTS.md`, read natively                                                                                                                           |
| Claude Code (`claude`)     | `CLAUDE.md` (imports `AGENTS.md`), skills in `.claude/skills/`, the `architecture-reviewer` subagent and `.claude/settings.json` allowing the checks |
| GitHub Copilot (`copilot`) | `.github/copilot-instructions.md`, plus one instructions file per layer in `.github/instructions/`, applied only to that layer's folder              |
| Gemini CLI (`gemini`)      | `GEMINI.md` (imports `AGENTS.md`)                                                                                                                    |

### What the rules contain

`AGENTS.md` is written for the exact project that was generated, never generic:

- **Golden rules**: follow the structure, use the generators, respect the dependency rules, test every change.
- **Stack**: the libraries actually installed, with their versions and how to use them in this project.
- **Architecture**: what each layer contains, what it may import, and a reference file to follow.
- **Framework notes**: for example Express 5 async errors, Fastify plugin encapsulation, explicit `@Inject` tokens in NestJS.
- **Errors, configuration and testing** conventions.
- **Definition of done**: the commands that must pass, in order, including `check:architecture`.
- **Never**: the shortcuts agents must not take, such as moving code between layers or disabling checks.

### Claude Code skills

| Architecture | Skills                                                                          |
| ------------ | ------------------------------------------------------------------------------- |
| Clean        | `add-feature` (entity to route, layer by layer), `add-use-case`, `add-endpoint` |
| MVC          | `add-page` (controller, view, route and test), `add-model`                      |
| Both         | `run-checks` (the definition of done) and the `architecture-reviewer` subagent  |

### Suggested prompt

```text
Read AGENTS.md. Add an "orders" feature: create, cancel and list orders.
Follow the add-feature skill and finish with the run-checks skill.
```

## Extras

| Extra    | Adds                                                                                                                  |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| `eslint` | ESLint (flat config) and Prettier, with `lint`, `format` and `format:check` scripts                                   |
| `docker` | Multi-stage `Dockerfile` for the chosen package manager, with a `HEALTHCHECK`, and `.dockerignore`                    |
| `env`    | `.env` loading with dotenv and a `.env.example`                                                                       |
| `ai`     | `AGENTS.md` and the files of the selected assistants (see [AI agents](#ai-agents))                                    |
| `github` | CI workflow (lint, type check, tests, architecture check, build), Docker workflow, Dependabot, PR and issue templates |
| `docs`   | `docs/ARCHITECTURE.md` with diagrams, architecture decision records in `docs/adr/`, `CONTRIBUTING.md`                 |

Every file is adapted to the other choices: commands use the chosen package manager, CI only runs the steps that exist, and documentation only mentions files that are present.

## Project structure

### Clean Architecture

```text
src/
  domain/            entities, business errors, repository contracts (Node.js built-ins only)
  application/       use cases and DTOs (depends on domain)
  interfaces/        framework-agnostic HTTP controllers (depends on application and domain)
  infrastructure/    repository implementations and the HTTP framework adapter
  main/              composition root: creates and wires every concrete class
  config/env         the only place that reads process.env
  server             starts the HTTP server, graceful shutdown
tests/
  domain/  application/  http/  support/
```

Dependencies point inward, so the framework or the database can be replaced by writing a new adapter, without touching the business rules.

### MVC

```text
src/
  models/            data and business rules (framework-agnostic)
  controllers/       request handlers, kept thin
  views/             EJS templates and partials
  public/            static files
  routes/            route registration (Express and Fastify)
  handlers/          not found and error pages
  config/env         the only place that reads process.env
  app                builds the application (used by the server and the tests)
  server             starts the HTTP server, graceful shutdown
tests/
  models/  http/
```

### Scripts

| Script                           | Description                 |
| -------------------------------- | --------------------------- |
| `dev`                            | start with reload on change |
| `start`                          | start in production mode    |
| `test`, `test:watch`             | run the tests               |
| `build`, `typecheck`             | TypeScript projects         |
| `lint`, `format`, `format:check` | with the `eslint` extra     |
| `generate`, `check:architecture` | auto-architecture commands  |

## Architecture rules

`check` reads every import in `src/` (static, dynamic and re-exports) and reports the ones that break the rules of the project's architecture.

| Architecture | Layer            | May import                                      | Packages               |
| ------------ | ---------------- | ----------------------------------------------- | ---------------------- |
| Clean        | `domain`         | nothing from other layers                       | Node.js built-ins only |
| Clean        | `application`    | `domain`                                        | Node.js built-ins only |
| Clean        | `interfaces`     | `application`, `domain`                         | no HTTP framework      |
| Clean        | `infrastructure` | `interfaces`, `application`, `domain`, `config` | any                    |
| Clean        | `main`           | everything                                      | any                    |
| MVC          | `models`         | other models, `config`                          | no HTTP framework      |
| MVC          | `controllers`    | `models`, `config`                              | any                    |
| MVC          | `routes`         | `controllers`, `models`, `handlers`, `config`   | any                    |

In both architectures, `process.env` may only be read in `src/config/`. Type-only imports (`import type`) are not runtime dependencies and are ignored for the layer rules.

## FAQ

**Does it overwrite an existing folder?**
Never. If the name is taken, the CLI suggests the next free one (`my-app-2`, `my-app-3`). With `--yes` it uses it automatically; an explicitly given name that is taken is rejected with a suggestion.

**Can I add the AI rules, CI or docs to a project created without them?**
Yes: `npx auto-architecture add ai github docs --ai claude`. Files you edited are kept.

**How do I connect a real database?**
In Clean Architecture, implement the repository contract from `src/domain/repositories/` in `src/infrastructure/repositories/` and use it in the composition root (`src/main/container`). Nothing else changes. In MVC, data access lives in the models.

**Does it work with pnpm and yarn?**
Yes. Scripts, documentation, CI, the Dockerfile and the agent rules all use the package manager chosen at creation.

**What happens if an agent breaks a rule?**
`check:architecture` fails with the file, the line and the rule. It is part of the agents' definition of done and, with the `github` extra, of CI.

## Contributing

Contributions are welcome. The development setup, the template engine, the test suites and the release process are described in `CONTRIBUTING.md` in the repository.

```bash
npm install
npm test            # CLI test suite
npm run test:e2e    # every combination, end to end
```

## License

MIT. See `LICENSE`.

Built and maintained as part of the **Qythera** infrastructure.
