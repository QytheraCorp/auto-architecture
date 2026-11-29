import { parseArgs } from "node:util";
import {
  AI_ASSISTANTS,
  ARCHITECTURES,
  EXTRAS,
  FRAMEWORKS,
  LANGUAGES,
  PACKAGE_MANAGERS,
} from "./options.js";

const values = (items, separator = "|") => items.map((item) => item.value).join(separator);

export const HELP = `
Usage
  auto-architecture [project-name] [options]   Create a project
  auto-architecture generate <type> <Name>     Add a piece to a project (alias: g)
  auto-architecture check [--json]             Check the architecture rules of a project
  auto-architecture add [extras...] [--ai ...] Add extras to an existing project

Create options
  -a, --arch <${values(ARCHITECTURES)}>
  -l, --lang <${values(LANGUAGES)}>
  -f, --framework <${values(FRAMEWORKS)}>     nest requires --lang ts
  -e, --extras <list>          ${values(EXTRAS, ",")} or "none"
      --ai <list>              assistants for the "ai" extra: ${values(AI_ASSISTANTS, ",")} or "none"
                               (implies -e ai; default: none, AGENTS.md only)
      --pm <${values(PACKAGE_MANAGERS)}>             package manager (default: npm)
      --install / --no-install install dependencies (default: yes)
      --git / --no-git         git init and first commit (default: yes)
  -y, --yes                    use the defaults for every option not given
      --no-update-check        do not check for a newer version of this CLI

  A project is never overwritten: if the name is taken, a free one is
  suggested (my-app-2, my-app-3...).

Generate types (inside a project)
  MVC     controller, model, view
  Clean   entity, repository, usecase, controller

Other
  -h, --help                   show this help
  -v, --version                show the version

Examples
  npx auto-architecture
  npx auto-architecture shop-api -a clean -l ts -f fastify -e eslint,github --ai claude -y
  npx auto-architecture g usecase CreateOrder
  npx auto-architecture check
  npx auto-architecture add docs github
`;

// "a, b,a" -> ["a", "b"]; "none" -> []
const parseList = (value) =>
  value === undefined
    ? undefined
    : value.trim().toLowerCase() === "none"
      ? []
      : [
          ...new Set(
            value
              .split(",")
              .map((item) => item.trim().toLowerCase())
              .filter(Boolean),
          ),
        ];

/**
 * Parses argv into { command, ... }.
 * Throws an Error with a user friendly message on invalid usage.
 */
export const parseCliArgs = (argv) => {
  const { values: flags, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    allowNegative: true,
    strict: true,
    options: {
      arch: { type: "string", short: "a" },
      lang: { type: "string", short: "l" },
      framework: { type: "string", short: "f" },
      extras: { type: "string", short: "e" },
      ai: { type: "string" },
      pm: { type: "string" },
      install: { type: "boolean" },
      git: { type: "boolean" },
      yes: { type: "boolean", short: "y" },
      json: { type: "boolean" },
      "update-check": { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });

  if (flags.help) return { command: "help" };
  if (flags.version) return { command: "version" };

  const [first, ...rest] = positionals;

  if (first === "generate" || first === "g") {
    const [type, name, ...extra] = rest;
    if (!type || !name || extra.length > 0) {
      throw new Error("Usage: auto-architecture generate <type> <Name>");
    }
    return { command: "generate", type: type.toLowerCase(), name };
  }

  if (first === "check") {
    if (rest.length) throw new Error(`Unexpected argument "${rest[0]}".`);
    return { command: "check", json: Boolean(flags.json) };
  }

  if (first === "add") {
    return {
      command: "add",
      extras: [...new Set(rest.flatMap((item) => parseList(item)))],
      ai: parseList(flags.ai),
    };
  }

  if (positionals.length > 1) {
    throw new Error(`Unexpected argument "${positionals[1]}".`);
  }

  const lower = (value) => value?.toLowerCase();
  let extras = parseList(flags.extras);
  const ai = parseList(flags.ai);
  // Choosing assistants implies the "ai" extra.
  if (ai?.length && extras && !extras.includes("ai")) extras = [...extras, "ai"];

  return {
    command: "create",
    yes: Boolean(flags.yes),
    updateCheck: flags["update-check"] !== false,
    config: {
      name: first,
      arch: lower(flags.arch),
      lang: lower(flags.lang),
      framework: lower(flags.framework),
      extras,
      ai,
      pm: lower(flags.pm),
      install: flags.install,
      git: flags.git,
    },
  };
};
