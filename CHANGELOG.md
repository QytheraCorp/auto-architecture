# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com) and the project uses [Semantic Versioning](https://semver.org).

## [2.0.0] - Unreleased

Complete rewrite of the CLI.

### Added

- Clean Architecture templates, with a `users` example (create, list, get by id).
- TypeScript templates for every architecture.
- Fastify and NestJS (TypeScript only), besides Express.
- Optional extras: ESLint + Prettier, Dockerfile (with healthcheck) and `.env` support.
- `ai` extra: `AGENTS.md` (read by OpenAI Codex, Cursor and others) plus the files of the chosen assistants (`--ai`): Claude Code (`CLAUDE.md`, skills per architecture, an `architecture-reviewer` subagent and project permissions), GitHub Copilot and Gemini CLI.
- `github` extra: CI and Docker workflows, Dependabot, pull request and issue templates.
- `docs` extra: `docs/ARCHITECTURE.md` with diagrams, architecture decision records and `CONTRIBUTING.md`.
- `.editorconfig`, `.nvmrc` and `.gitattributes` in every generated project.
- `check` command: enforces the architecture rules (layer boundaries, framework leaks, `process.env` outside `src/config/`), with `--json` output; used by the agents' checks and in CI.
- `add` command: adds extras or AI assistants to an existing project, updating only the files that were not changed.
- Generated projects pin the CLI as a dev dependency, with `generate` and `check:architecture` scripts.
- `AGENTS.md` rewritten as a rulebook: installed libraries with versions, per-layer rules, framework notes, testing, definition of done. GitHub Copilot also gets per-layer instructions (`.github/instructions/`).
- Taken project names are never overwritten: a free name is suggested (`my-app-2`).
- New terminal interface: guided prompts that redraw in place, summary, spinners and next steps.
- Non interactive mode: every option can be passed as a flag; `--yes` uses the defaults.
- Dependency installation with npm, pnpm or yarn, and `git init` with the first commit.
- Generation into the current directory with `.`.
- `generate` command: controllers, models and views (MVC); entities, repositories, use cases and controllers (Clean Architecture).
- Tests (Vitest) in every generated project, plus standard 404/error handling and graceful shutdown.
- `auto-architecture` binary (`dev-auto-generator` is kept as an alias).
- CLI test suite, end-to-end test of every combination, CI and npm publishing workflows.

### Changed

- Templates are real files applied in layers, with conditional blocks, instead of strings in the source code.
- The generated `package.json` uses the project name; no `package-lock.json` is embedded anymore.
- Requires Node.js 22.12 or newer.
- License is MIT.

### Fixed

- The CLI no longer stops (and no longer edits its own `package.json`) when a new version is available; it only shows a notice.
- Arrow keys work in every menu and Ctrl+C (or Esc) cancels at any step.
- The update check runs in the background and no longer delays the first question.
- The Dockerfile uses the chosen package manager.
- Existing folders are never overwritten, and invalid project names are rejected.
- Failures during generation are reported and leave no half generated project.

## [1.0.5] - 2024-06-08

- MVC + JavaScript (Express) project generation.
