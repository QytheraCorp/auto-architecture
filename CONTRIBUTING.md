# Contributing to auto-architecture

Thank you for helping. This guide covers the development setup, how the templates work, the test suites and the release process.

## Setup

Requires Node.js 22.12 or newer.

```bash
npm install
npm test               # unit and integration tests of the CLI
npm run lint           # ESLint
npm run format:check   # Prettier (npm run format to fix)
npm run test:e2e       # every combination, end to end
```

To try the CLI without publishing, run `npm link` once and then `auto-architecture` from any folder (`npm unlink -g auto-architecture` to undo). When the CLI runs from a git checkout, generated projects depend on it with `file:<checkout>` instead of the published version, so `generate` and `check:architecture` work before a release.

## Repository layout

```text
bin/          executable entry point
src/
  cli.js      commands and interactive flow
  ui.js       terminal UI primitives (guide, frames, spinner, notes)
  prompts.js  select, multiselect, confirm and text prompts
  create/     project generation (layers, rendering, install, git)
  generate/   the generate command
  check/      the architecture checker and its rules
  add/        the add command
templates/    everything that ends up in a generated project
scripts/      end-to-end test and template maintenance
test/         CLI test suite (node:test)
```

## Templates

Templates live in `templates/` and are applied in layers. Later layers override files and `package.json` fields (from each `layer.json`) of earlier ones:

```text
base → lang/<lang> → <arch>/<lang>/core → <arch>/<lang>/<framework>
     → extras/<extra>/{common,<arch>,<lang>,<lang>-<framework>}
     → extras/ai/assistants/<assistant>/{common,<arch>}
```

Generators live in `templates/generators`.

### Conventions

- **Dotfiles** are stored as `_dot_<name>`, because npm drops some of them (such as `.gitignore`) when publishing.
- **Placeholders** in projects: `__PROJECT_NAME__`, `__ARCH_LABEL__`, `__LANG_LABEL__`, `__FRAMEWORK_LABEL__`, `__EXT__` (`js`/`ts`), `__NODE_ENGINE__`, the package manager commands `__PM__`, `__PM_RUN__`, `__PM_CI__`, `__GENERATE__`, `__CHECK__`, and `__DEPENDENCIES__` / `__DEV_DEPENDENCIES__` (described lists of the final `package.json`). In generators: `__Name__`, `__name__`, `__kebab__`.
- **Conditional blocks**: lines between `@@if <condition>`, `@@else` and `@@endif` are kept only when the condition holds. Conditions compare `arch`, `lang`, `framework`, `pm`, `extra` or `ai` (`lang=ts`, `framework=express,fastify`, `framework!=nest`, `extra=docker`), joined with `&&`. A whole file can be made conditional with a `"when": { "<file>": "<condition>" }` entry in its `layer.json`.
- **Includes**: `@@include <file>` inlines `templates/partials/<file>`. The rules of each layer live in `templates/partials/rules/` and are shared by `AGENTS.md` and the Copilot instructions: change them in one place.
- **Library descriptions** used in `AGENTS.md` come from `templates/libraries.json`. Add an entry when a template gains a dependency.

### Template dependencies

Versions are pinned in the `layer.json` files, which Dependabot does not read:

```bash
npm run templates:outdated            # report
npm run templates:update              # update within the allowed ranges
npm run templates:update -- --major   # also accept new majors
```

Always run `npm run test:e2e` after updating.

## Tests

- **`npm test`** runs the CLI suite. Among others, it renders every combination with every extra and fails on leftover placeholders or directives, invalid JSON, malformed skills and paths quoted in Markdown that do not exist in the generated project. It also checks that every generated project passes the architecture checker.
- **`npm run test:e2e`** generates every combination with every extra and every generator, installs it and runs its tests, architecture check, lint, format check, type check, build, server start and graceful shutdown. It accepts filters, for example `npm run test:e2e -- clean ts`.

## Pull requests

- One topic per pull request, with tests.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).
- `npm test`, `npm run lint` and `npm run format:check` must pass; run `npm run test:e2e` when templates change.
- User-facing changes are listed in `CHANGELOG.md`.

## Releasing

1. Update `version` in `package.json` and `CHANGELOG.md`.
2. Push a tag with the same version, for example `git tag v2.0.0 && git push --tags`.
3. The `Publish to npm` workflow runs every test and publishes the package with provenance. It needs an `NPM_TOKEN` repository secret.
