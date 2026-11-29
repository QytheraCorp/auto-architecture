import path from "node:path";
import chalk from "chalk";
import { HELP, parseCliArgs } from "./args.js";
import {
  AI_ASSISTANTS,
  ARCHITECTURES,
  DEFAULTS,
  EXTRAS,
  FRAMEWORKS,
  LANGUAGES,
  PACKAGE_MANAGERS,
  isFrameworkSupported,
  validateChoices,
} from "./options.js";
import { CANCELLED, confirm, multiselect, select, text } from "./prompts.js";
import { resolveProject, suggestProjectName, validateProjectName } from "./naming.js";
import { createProject } from "./create/index.js";
import { initGit, installDependencies, isCommandAvailable } from "./create/post.js";
import { generate } from "./generate/index.js";
import { checkProject } from "./check/index.js";
import { addToProject } from "./add/index.js";
import { loadProject } from "./project.js";
import { checkForUpdates } from "./update-check.js";
import { cliDependency, readOwnPackageJson } from "./package-info.js";
import { intro, isInteractive, log, note, outro, spinner, theme } from "./ui.js";

class Cancelled extends Error {}

const TAGLINE = "Standardized architectures for people and AI agents";
const RUN = { npm: "npm run", pnpm: "pnpm", yarn: "yarn" };
const GENERATE = { npm: "npm run generate --", pnpm: "pnpm generate", yarn: "yarn generate" };

const labelOf = (list, value) => list.find((item) => item.value === value)?.label ?? value;
const labelsOf = (list, values) => values.map((value) => labelOf(list, value)).join(", ");

const unwrap = (answer) => {
  if (answer === CANCELLED) throw new Cancelled();
  return answer;
};

const start = () => intro("auto-architecture", `v${readOwnPackageJson().version}  ·  ${TAGLINE}`);

// ─── create ──────────────────────────────────────────────────────────────────

// Fills every option not given on the command line, asking the user unless --yes.
const collectConfig = async (given, useDefaults) => {
  const config = { ...given };
  const ask = async (key, question) => {
    if (config[key] !== undefined) return;
    config[key] = useDefaults ? DEFAULTS[key] : unwrap(await question());
  };

  if (config.name !== undefined) {
    const error = validateProjectName(config.name);
    if (error) throw new Error(error);
  } else {
    // Never overwrite: start from a free name (my-app, my-app-2, ...).
    const suggested = suggestProjectName(DEFAULTS.name);
    config.name = useDefaults
      ? suggested
      : unwrap(
          await text("Project name", {
            placeholder: suggested,
            validate: (name) => validateProjectName(name),
            suggest: (name) => {
              if (name === ".") return undefined;
              const free = suggestProjectName(name);
              return free !== name ? free : undefined;
            },
          }),
        );
  }

  await ask("arch", () => select("Architecture", ARCHITECTURES));
  await ask("lang", () => select("Language", LANGUAGES));

  if (
    config.framework === undefined &&
    useDefaults &&
    !isFrameworkSupported(DEFAULTS.framework, config.lang)
  ) {
    config.framework = FRAMEWORKS.find((f) => isFrameworkSupported(f.value, config.lang)).value;
  }
  await ask("framework", () =>
    select(
      "Framework",
      FRAMEWORKS.map((framework) => {
        const supported = isFrameworkSupported(framework.value, config.lang);
        return {
          ...framework,
          disabled: !supported,
          hint: supported ? framework.hint : "TypeScript only",
        };
      }),
    ),
  );

  // --ai alone (without -e) means: the "ai" extra plus whatever else is asked.
  const aiPreselected = config.extras === undefined && config.ai?.length ? ["ai"] : [];
  if (useDefaults && config.extras === undefined) config.extras = aiPreselected;
  await ask("extras", () =>
    multiselect("Extras", EXTRAS, {
      initial: aiPreselected,
      description: "Optional. Pick any, or none.",
      emptyText: "none",
    }),
  );
  if (config.extras.includes("ai")) {
    await ask("ai", () => askAssistants());
  } else {
    config.ai = [];
  }
  await ask("pm", () => select("Package manager", PACKAGE_MANAGERS));
  await ask("install", () => confirm(`Install dependencies with ${config.pm}?`));
  await ask("git", () => confirm("Initialize a git repository?"));

  const errors = validateChoices(config);
  if (errors.length) throw new Error(errors.join("\n   "));
  return config;
};

const askAssistants = (options = AI_ASSISTANTS) =>
  multiselect("AI assistants", options, {
    description:
      "AGENTS.md is always included: OpenAI Codex, Cursor and others read it.\nPick the assistants that need files of their own.",
    emptyText: "only AGENTS.md",
  });

const runCreate = async ({ config: given, yes, updateCheck }) => {
  const choiceErrors = validateChoices(given);
  if (choiceErrors.length) throw new Error(choiceErrors.join("\n   "));

  start();
  // Runs while the user answers; the notice is shown at the end.
  const update =
    updateCheck && !process.env.AUTO_ARCHITECTURE_NO_UPDATE_CHECK
      ? checkForUpdates()
      : Promise.resolve(null);

  const config = await collectConfig(given, yes);
  const { dir, packageName } = resolveProject(config.name);
  const location = path.relative(process.cwd(), dir) || ".";

  note("Summary", [
    [
      "Project",
      location === config.name
        ? config.name
        : `${config.name}  ${theme.muted(`(${location === "." ? "current folder" : location})`)}`,
    ],
    [
      "Stack",
      `${labelOf(ARCHITECTURES, config.arch)} · ${labelOf(LANGUAGES, config.lang)} · ${labelOf(FRAMEWORKS, config.framework)}`,
    ],
    ["Extras", labelsOf(EXTRAS, config.extras) || "none"],
    ...(config.extras.includes("ai")
      ? [["AI", ["AGENTS.md", ...config.ai.map((a) => labelOf(AI_ASSISTANTS, a))].join(", ")]]
      : []),
    ["Package manager", config.pm],
  ]);

  const task = spinner();
  task.start("Creating project files");
  const files = createProject({ ...config, dir, packageName });
  task.stop(`Created ${files.length} files`);

  let installed = false;
  if (config.install) {
    if (!isCommandAvailable(config.pm)) {
      log.warn(`${config.pm} was not found, skipping the install.`);
    } else {
      task.start(`Installing dependencies with ${config.pm}`);
      const result = await installDependencies(dir, config.pm);
      installed = result.ok;
      if (installed) {
        task.stop("Dependencies installed");
      } else {
        task.stop(`Install failed. Run "${config.pm} install" inside the project.`, "warn");
        log.lines(
          result.output
            .trim()
            .split("\n")
            .slice(-12)
            .map((line) => theme.muted(line)),
        );
      }
    }
  }

  if (config.git) {
    task.start("Initializing git");
    const result = isCommandAvailable("git") ? initGit(dir) : "failed";
    if (result === "committed") task.stop("Git repository initialized with the first commit");
    else if (result === "initialized") {
      task.stop(
        "Git repository initialized (first commit skipped: configure user.name and user.email)",
        "warn",
      );
    } else task.stop("Could not initialize a git repository", "warn");
  }

  const cli = cliDependency();
  if (cli.isCheckout) {
    log.info(
      theme.muted("Using this local auto-architecture checkout as the project's CLI dependency."),
    );
  }

  const run = RUN[config.pm];
  const commands = [
    ...(location !== "." ? [[`cd ${location}`, ""]] : []),
    ...(installed ? [] : [[`${config.pm} install`, "install the dependencies"]]),
    [`${run} dev`, "start with reload"],
    [`${config.pm} test`, "run the tests"],
    [`${GENERATE[config.pm]} <type> <Name>`, "add code that follows the architecture"],
    [`${run} check:architecture`, "verify the architecture rules"],
  ];
  const width = Math.max(...commands.map(([command]) => command.length));
  note("Next steps", [
    ...commands.map(
      ([command, help]) => `${chalk.cyan(command.padEnd(width))}  ${theme.muted(help)}`,
    ),
    ...(config.extras.includes("ai")
      ? ["", theme.muted("AI agents: AGENTS.md is ready for them; ask them to read it first.")]
      : []),
  ]);

  const notice = await update;
  if (notice) log.warn(notice);
  outro(`${theme.ok("Project ready.")} Happy building!`);
};

// ─── generate ────────────────────────────────────────────────────────────────

const runGenerate = ({ type, name }) => {
  const { files, steps } = generate({ type, name, cwd: process.cwd() });
  note(
    `Generated ${type} ${chalk.bold(name)}`,
    files.map((file) => `${theme.ok("+")} ${file}`),
  );
  if (steps.length)
    note(
      "Next steps",
      steps.map((step) => theme.muted(step)),
    );
  outro(theme.ok("Done."));
};

// ─── check ───────────────────────────────────────────────────────────────────

const RULE_LABELS = {
  layers: "layer boundary",
  packages: "external package",
  framework: "framework leak",
  config: "configuration",
};

const runCheck = ({ json }) => {
  const result = checkProject(process.cwd());
  if (result.violations.length) process.exitCode = 1;

  if (json) {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    return;
  }

  log.step(`Checking ${labelOf(ARCHITECTURES, result.arch)} rules in ${result.files} files`);
  if (!result.violations.length) {
    outro(theme.ok("No violations. The architecture is intact."));
    return;
  }

  const byFile = Object.groupBy(result.violations, (violation) => violation.file);
  for (const [file, violations] of Object.entries(byFile)) {
    note(
      theme.error(file),
      violations.map(
        ({ line, rule, message }) =>
          `${theme.muted(`${String(line).padStart(4)}`)}  ${message}  ${theme.muted(RULE_LABELS[rule] ?? rule)}`,
      ),
    );
  }
  const count = result.violations.length;
  outro(
    theme.error(`${count} violation${count === 1 ? "" : "s"} found.`) +
      theme.muted(" Fix them and run the check again; the rules are described in AGENTS.md."),
  );
};

// ─── add ─────────────────────────────────────────────────────────────────────

const runAdd = async ({ extras, ai }) => {
  const { manifest } = loadProject(process.cwd());
  start();

  let chosenExtras = extras;
  if (!chosenExtras.length && ai === undefined) {
    const missing = EXTRAS.filter((extra) => !manifest.extras.includes(extra.value));
    if (!missing.length) throw new Error("The project already has every extra.");
    if (!isInteractive()) throw new Error("Usage: auto-architecture add <extras...>");
    chosenExtras = unwrap(
      await multiselect("Extras to add", missing, {
        emptyText: "nothing",
        description: "Pick the extras to add to this project.",
      }),
    );
    if (!chosenExtras.length) throw new Cancelled();
  }

  let chosenAi = ai ?? [];
  const wantsAi = chosenExtras.includes("ai") || manifest.extras.includes("ai");
  if (ai === undefined && chosenExtras.includes("ai") && isInteractive()) {
    const missing = AI_ASSISTANTS.filter((assistant) => !manifest.ai.includes(assistant.value));
    if (missing.length) chosenAi = unwrap(await askAssistants(missing));
  }
  if (chosenAi.length && !wantsAi) chosenExtras = [...chosenExtras, "ai"];

  const task = spinner();
  task.start("Updating the project");
  const result = addToProject({ cwd: process.cwd(), extras: chosenExtras, ai: chosenAi });
  const addedNames = [
    ...result.extras.map((extra) => labelOf(EXTRAS, extra)),
    ...result.ai.map((assistant) => labelOf(AI_ASSISTANTS, assistant)),
  ];
  task.stop(`Added ${addedNames.join(", ")}`);

  const rows = [
    ...result.created.map((file) => `${theme.ok("+")} ${file}`),
    ...result.updated.map((file) => `${theme.accent("~")} ${file}`),
    ...result.packageChanges.map(
      (change) => `${theme.accent("~")} package.json  ${theme.muted(change)}`,
    ),
  ];
  if (rows.length) note("Changes", rows);
  if (result.skipped.length) {
    log.warn("Kept your version of these files (you changed them); review them by hand:");
    log.lines(result.skipped.map((file) => `${theme.warn("!")} ${file}`));
  }
  if (result.packageChanges.length) {
    note("Next step", [chalk.cyan(`${manifest.pm} install`)]);
  }
  outro(theme.ok("Done."));
};

// ─── main ────────────────────────────────────────────────────────────────────

export const main = async (argv = process.argv.slice(2)) => {
  let args;
  try {
    args = parseCliArgs(argv);
  } catch (error) {
    process.stderr.write(`${theme.error("✖")}  ${error.message}\n`);
    process.stdout.write(HELP);
    process.exitCode = 1;
    return;
  }

  try {
    if (args.command === "help") return void process.stdout.write(HELP);
    if (args.command === "version") {
      return void process.stdout.write(readOwnPackageJson().version + "\n");
    }
    if (args.command === "generate") return runGenerate(args);
    if (args.command === "check") return runCheck(args);
    if (args.command === "add") return await runAdd(args);
    await runCreate(args);
  } catch (error) {
    if (error instanceof Cancelled) {
      outro(theme.muted("Operation cancelled. Nothing was created."));
      process.exitCode = 130;
      return;
    }
    process.stderr.write(`${theme.error("✖")}  ${error.message}\n`);
    process.exitCode = 1;
  }
};
