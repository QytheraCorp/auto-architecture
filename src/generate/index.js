import fs from "node:fs";
import path from "node:path";
import { TEMPLATES_DIR } from "../package-info.js";
import { copyLayer, planLayer } from "../create/render.js";
import { loadProject } from "../project.js";
import { toCamelCase, toKebabCase, toPascalCase } from "../naming.js";

const GENERATORS_DIR = path.join(TEMPLATES_DIR, "generators");

export const GENERATOR_TYPES = {
  mvc: ["controller", "model", "view"],
  clean: ["entity", "usecase", "repository", "controller"],
};

// Suffixes the templates already add ("OrderController" -> "Order").
const SUFFIXES = {
  controller: "Controller",
  model: "Model",
  repository: "Repository",
  usecase: "UseCase",
};

const ext = (lang) => (lang === "ts" ? "ts" : "js");

export { findProjectRoot } from "../project.js";

const resolveGeneratorDir = ({ arch, lang, framework }, type) =>
  [`${arch}/${lang}/${type}-${framework}`, `${arch}/${lang}/${type}`, `${arch}/common/${type}`]
    .map((candidate) => path.join(GENERATORS_DIR, candidate))
    .find((candidate) => fs.existsSync(candidate));

const GENERATE = { npm: "npm run generate --", pnpm: "pnpm generate", yarn: "yarn generate" };

const nextSteps = ({ arch, lang, framework, pm }, type, names) => {
  const e = ext(lang);
  const gen = GENERATE[pm] ?? GENERATE.npm;
  const steps = {
    mvc: {
      controller:
        framework === "nest"
          ? [`Add ${names.Name}Controller to the "controllers" of src/app.module.ts.`]
          : [
              `Register its routes in src/routes/index.${e}.`,
              `Create its view with: ${gen} view ${names.Name}`,
            ],
      model: [`Use it from a controller (src/controllers).`],
      view: [`Render it from a controller with the name "${names.kebab}".`],
    },
    clean: {
      entity: [`Create its repository with: ${gen} repository ${names.Name}`],
      repository: [`Wire InMemory${names.Name}Repository in src/main/container.${e}.`],
      usecase: [`Wire it in src/main/container.${e}, injecting the repositories it needs.`],
      controller:
        framework === "nest"
          ? [
              `Wire it in src/main/container.${e} and expose it in src/main/app.module.${e}.`,
              `Create a Nest controller in src/infrastructure/http/nest that delegates to it.`,
            ]
          : [
              `Wire it in src/main/container.${e}.`,
              `Register its routes in src/infrastructure/http/routes.${e}.`,
            ],
    },
  };
  return steps[arch][type];
};

/**
 * Generates a new piece (controller, entity, use case...) inside an existing
 * project created by this CLI. Never overwrites files.
 * @returns {{ files: string[], steps: string[] }}
 */
export const generate = ({ type, name, cwd }) => {
  const { root, manifest } = loadProject(cwd);
  const available = GENERATOR_TYPES[manifest.arch] ?? [];
  if (!available.includes(type)) {
    throw new Error(
      `Unknown type "${type}" for ${manifest.arch} projects. Use one of: ${available.join(", ")}.`,
    );
  }

  const suffix = SUFFIXES[type];
  const baseName =
    suffix && name.length > suffix.length && name.toLowerCase().endsWith(suffix.toLowerCase())
      ? name.slice(0, -suffix.length)
      : name;
  const Name = toPascalCase(baseName);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(Name)) {
    throw new Error(`Invalid name "${name}". Use letters and numbers, starting with a letter.`);
  }
  const names = { Name, name: toCamelCase(Name), kebab: toKebabCase(Name) };

  if (manifest.arch === "clean" && type === "repository") {
    const entity = path.join(root, "src/domain/entities", `${names.kebab}.${ext(manifest.lang)}`);
    if (!fs.existsSync(entity)) {
      throw new Error(
        `Entity ${Name} not found. Create it first with: ${GENERATE[manifest.pm] ?? GENERATE.npm} entity ${Name}`,
      );
    }
  }

  const layer = resolveGeneratorDir(manifest, type);
  if (!layer) throw new Error(`No "${type}" generator for this project configuration.`);

  const variables = { __Name__: names.Name, __name__: names.name, __kebab__: names.kebab };
  const conflicts = planLayer(layer, variables)
    .map(({ target }) => target)
    .filter((target) => fs.existsSync(path.join(root, target)));
  if (conflicts.length) {
    throw new Error(`Refusing to overwrite existing files:\n   ${conflicts.join("\n   ")}`);
  }

  const { files } = copyLayer(layer, root, variables);
  const relativeRoot = path.relative(cwd, root);
  return {
    files: files.map((file) => (relativeRoot ? path.join(relativeRoot, file) : file)),
    steps: nextSteps(manifest, type, names),
  };
};
