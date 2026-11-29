// Architecture checker: reads every import in src/ and reports the ones that
// break the rules of the project's architecture (layer boundaries, framework
// leaks, process.env outside the configuration).
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { loadProject } from "../project.js";

const FRAMEWORK_PACKAGES = /^(express|fastify|ejs|@fastify\/.+|@nestjs\/.+)$/;
const BUILTINS = new Set(builtinModules);

/**
 * Rules per architecture.
 * - layers: folder -> layer name. Files outside every folder are not restricted.
 * - imports: internal layers each layer may import ("*" = any). Same layer is always allowed.
 * - packages: "node" (Node built-ins only), "no-framework" or "any".
 */
export const RULES = {
  clean: {
    layers: {
      "src/domain/": "domain",
      "src/application/": "application",
      "src/interfaces/": "interfaces",
      "src/infrastructure/": "infrastructure",
      "src/main/": "main",
      "src/config/": "config",
    },
    imports: {
      domain: [],
      application: ["domain"],
      interfaces: ["application", "domain"],
      infrastructure: ["interfaces", "application", "domain", "config"],
      main: "*",
      config: [],
    },
    packages: {
      domain: "node",
      application: "node",
      interfaces: "no-framework",
      infrastructure: "any",
      main: "any",
      config: "any",
    },
  },
  mvc: {
    layers: {
      "src/models/": "models",
      "src/controllers/": "controllers",
      "src/routes/": "routes",
      "src/handlers/": "handlers",
      "src/filters/": "filters",
      "src/config/": "config",
    },
    imports: {
      models: ["config"],
      controllers: ["models", "config"],
      routes: ["controllers", "models", "handlers", "config"],
      handlers: ["config"],
      filters: ["handlers", "config"],
      config: [],
    },
    packages: {
      models: "no-framework",
      controllers: "any",
      routes: "any",
      handlers: "any",
      filters: "any",
      config: "any",
    },
  },
};

const SOURCE_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".mts", ".cts"]);

const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        return SOURCE_EXTENSIONS.has(path.extname(entry.name)) && !/\.d\.[cm]?ts$/.test(entry.name)
          ? [full]
          : [];
      })
    : [];

// Blanks out comments (JSDoc `import("...")` types included) keeping offsets and lines.
const stripComments = (code) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
    .replace(
      /(^|[^:"'`\\])\/\/.*$/gm,
      (line, prefix) => prefix + " ".repeat(line.length - prefix.length),
    );

const IMPORT_PATTERNS = [
  // import x from "a"; import { a, b } from "a"; export * from "a"; (multi-line too)
  /\b(import|export)\s+(type\s+)?[^;'"`]*?\bfrom\s*["']([^"']+)["']/g,
  // import "side-effect";
  /\bimport\s*()()["']([^"']+)["']/g,
  // import("dynamic")
  /\bimport\s*\(\s*()()["']([^"']+)["']\s*\)/g,
];

/** Imports of a file: { specifier, line, typeOnly }. */
export const parseImports = (code) => {
  const clean = stripComments(code);
  const found = new Map();
  for (const pattern of IMPORT_PATTERNS) {
    for (const match of clean.matchAll(pattern)) {
      const specifier = match[3];
      const offset = match.index + match[0].lastIndexOf(specifier);
      if (found.has(offset)) continue;
      found.set(offset, {
        specifier,
        line: clean.slice(0, offset).split("\n").length,
        typeOnly: Boolean(match[2]),
      });
    }
  }
  return [...found.entries()].sort(([a], [b]) => a - b).map(([, value]) => value);
};

const layerOf = (rules, relative) =>
  Object.entries(rules.layers).find(([prefix]) => relative.startsWith(prefix))?.[1];

const packageName = (specifier) =>
  specifier.startsWith("@") ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];

const isBuiltin = (specifier) =>
  specifier.startsWith("node:") || BUILTINS.has(packageName(specifier));

/**
 * Checks one file. Returns its violations.
 * @param {string} relative path from the project root, with "/" separators
 */
export const checkFile = (rules, relative, code) => {
  const violations = [];
  const layer = layerOf(rules, relative);
  const report = (line, rule, message) => violations.push({ file: relative, line, rule, message });

  if (!relative.startsWith("src/config/")) {
    stripComments(code)
      .split("\n")
      .forEach((text, index) => {
        if (/\bprocess\.env\b/.test(text)) {
          report(
            index + 1,
            "config",
            "process.env is only read in src/config/; import the value from there.",
          );
        }
      });
  }
  if (!layer) return violations;

  for (const { specifier, line, typeOnly } of parseImports(code)) {
    if (specifier.startsWith(".")) {
      // Type-only imports are erased at runtime, so they do not create a dependency.
      if (typeOnly) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(relative), specifier));
      const targetLayer = layerOf(rules, target);
      const allowed = rules.imports[layer];
      if (
        !targetLayer ||
        targetLayer === layer ||
        allowed === "*" ||
        allowed.includes(targetLayer)
      ) {
        continue;
      }
      report(line, "layers", `${layer} must not import ${targetLayer} ("${specifier}").`);
      continue;
    }

    const policy = rules.packages[layer];
    if (policy === "node" && !isBuiltin(specifier)) {
      report(line, "packages", `${layer} may only use Node.js built-ins, found "${specifier}".`);
    } else if (policy === "no-framework" && FRAMEWORK_PACKAGES.test(packageName(specifier))) {
      report(line, "framework", `${layer} must not depend on the framework ("${specifier}").`);
    }
  }
  return violations;
};

/**
 * Checks the project that contains `cwd`.
 * @returns {{ root: string, arch: string, files: number, violations: object[] }}
 */
export const checkProject = (cwd) => {
  const { root, manifest } = loadProject(cwd);
  const rules = RULES[manifest.arch];
  if (!rules) throw new Error(`No architecture rules for "${manifest.arch}".`);

  const files = walk(path.join(root, "src"));
  const violations = files.flatMap((file) => {
    const relative = path.relative(root, file).split(path.sep).join("/");
    return checkFile(rules, relative, fs.readFileSync(file, "utf8"));
  });
  violations.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { root, arch: manifest.arch, files: files.length, violations };
};
