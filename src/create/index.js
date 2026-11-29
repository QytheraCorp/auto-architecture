import fs from "node:fs";
import path from "node:path";
import { TEMPLATES_DIR, cliDependency } from "../package-info.js";
import { isDirEmpty } from "../naming.js";
import { ARCHITECTURES, FRAMEWORKS, LANGUAGES } from "../options.js";
import { MANIFEST_FILE, writeManifest } from "../project.js";
import { copyLayer, deepMerge, readManifest } from "./render.js";

export { MANIFEST_FILE };
export const NODE_ENGINE = ">=22.12";

const RUN_COMMAND = { npm: "npm run", pnpm: "pnpm", yarn: "yarn" };
// `npm run` needs "--" before the arguments of a script.
const RUN_WITH_ARGS = { npm: "npm run {script} --", pnpm: "pnpm {script}", yarn: "yarn {script}" };
// Reproducible install used in CI.
const CI_INSTALL_COMMAND = {
  npm: "npm ci",
  pnpm: "pnpm install --frozen-lockfile",
  yarn: "yarn install --frozen-lockfile",
};

const LIBRARIES = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, "libraries.json"), "utf8"));

const labelOf = (list, value) => list.find((item) => item.value === value)?.label ?? value;

/**
 * Ordered list of template layers for a configuration. Later layers override
 * files (same path) and package.json fields of earlier ones.
 */
export const resolveLayers = ({ arch, lang, framework, extras = [], ai = [] }) =>
  [
    "base",
    `lang/${lang}`,
    `${arch}/${lang}/core`,
    `${arch}/${lang}/${framework}`,
    ...extras.flatMap((extra) => [
      `extras/${extra}/common`,
      `extras/${extra}/${arch}`,
      `extras/${extra}/${lang}`,
      `extras/${extra}/${lang}-${framework}`,
    ]),
    // Files for each AI assistant picked with the "ai" extra.
    ...(extras.includes("ai")
      ? ai.flatMap((assistant) => [
          `extras/ai/assistants/${assistant}/common`,
          `extras/ai/assistants/${assistant}/${arch}`,
        ])
      : []),
  ].filter((layer) => fs.existsSync(path.join(TEMPLATES_DIR, layer)));

// "- `express` ^5.3.0: HTTP framework..." lines, used by the AI rules.
const describeDependencies = (dependencies = {}) =>
  Object.entries(dependencies)
    .filter(([name]) => !name.startsWith("@types/") || LIBRARIES[name])
    .map(([name, version]) => {
      const shown = version.startsWith("file:") ? "local" : version;
      return `- \`${name}\` ${shown}${LIBRARIES[name] ? `: ${LIBRARIES[name]}` : ""}`;
    })
    .join("\n") || "- (none)";

/** package.json of a configuration, merged from every layer. */
const buildPackageJson = (layers, packageName) => {
  const cli = cliDependency();
  let pkg = {
    name: packageName,
    version: "0.1.0",
    private: true,
    type: "module",
    engines: { node: NODE_ENGINE },
  };
  for (const layer of layers) {
    const manifest = readManifest(path.join(TEMPLATES_DIR, layer));
    if (manifest.package) pkg = deepMerge(pkg, manifest.package);
  }
  // The project pins the CLI that generated it, so generators and the
  // architecture checker always match the templates.
  pkg = deepMerge(pkg, {
    scripts: {
      generate: "auto-architecture generate",
      "check:architecture": "auto-architecture check",
    },
    devDependencies: { "auto-architecture": cli.spec },
  });
  return {
    ...pkg,
    dependencies: sortKeys(pkg.dependencies),
    devDependencies: sortKeys(pkg.devDependencies),
  };
};

/**
 * Generates the project files into `dir`. Does not install nor run git.
 * @returns {string[]} relative paths of the written files
 */
export const createProject = ({
  dir,
  packageName,
  arch,
  lang,
  framework,
  extras = [],
  ai = [],
  pm = "npm",
}) => {
  const dirExisted = fs.existsSync(dir);
  if (dirExisted && !isDirEmpty(dir)) {
    throw new Error(`"${dir}" already exists and is not empty.`);
  }

  const assistants = extras.includes("ai") ? ai : [];
  const layers = resolveLayers({ arch, lang, framework, extras, ai: assistants });
  const packageJson = buildPackageJson(layers, packageName);
  const run = RUN_COMMAND[pm];

  const variables = {
    __PROJECT_NAME__: packageName,
    __PM_RUN__: run,
    __PM_CI__: CI_INSTALL_COMMAND[pm],
    __PM__: pm,
    __GENERATE__: RUN_WITH_ARGS[pm].replace("{script}", "generate"),
    __CHECK__: `${run} check:architecture`,
    __NODE_ENGINE__: NODE_ENGINE,
    __ARCH_LABEL__: labelOf(ARCHITECTURES, arch),
    __LANG_LABEL__: labelOf(LANGUAGES, lang),
    __FRAMEWORK_LABEL__: labelOf(FRAMEWORKS, framework),
    __EXT__: lang,
    __DEPENDENCIES__: describeDependencies(packageJson.dependencies),
    __DEV_DEPENDENCIES__: describeDependencies(packageJson.devDependencies),
  };
  const context = { arch, lang, framework, pm, extras, ai: assistants };

  const written = new Set();

  try {
    fs.mkdirSync(dir, { recursive: true });

    for (const layer of layers) {
      const { files } = copyLayer(path.join(TEMPLATES_DIR, layer), dir, variables, context);
      files.forEach((file) => written.add(file));
    }

    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(packageJson, null, 2) + "\n");
    written.add("package.json");

    writeManifest(dir, {
      generator: cliDependency().version,
      arch,
      lang,
      framework,
      pm,
      extras,
      ...(assistants.length && { ai: assistants }),
    });
    written.add(MANIFEST_FILE);
  } catch (error) {
    // Never leave a half generated project behind.
    if (dirExisted) {
      for (const entry of fs.readdirSync(dir)) {
        if (entry !== ".git") fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
      }
    } else {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    throw error;
  }

  return [...written].sort();
};

function sortKeys(object) {
  return (
    object && Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)))
  );
}
