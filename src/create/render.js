import fs from "node:fs";
import path from "node:path";
import { TEMPLATES_DIR } from "../package-info.js";

export const LAYER_MANIFEST = "layer.json";

// npm strips some dotfiles (e.g. .gitignore) from published packages, so
// templates store them as "_dot_<name>" and they are renamed on copy.
const DOT_PREFIX = "_dot_";

const BINARY_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".ico", ".webp"]);

export const replaceVariables = (input, variables) =>
  Object.entries(variables).reduce((text, [key, value]) => text.replaceAll(key, value), input);

const toTargetName = (name) =>
  name.startsWith(DOT_PREFIX) ? "." + name.slice(DOT_PREFIX.length) : name;

const walk = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full, base) : [path.relative(base, full)];
  });

/**
 * Evaluates a template condition against the project configuration.
 *
 *   lang=ts                 equality
 *   framework=express,nest  any of the values
 *   framework!=nest         negation
 *   extra=docker            "docker" is one of the selected extras
 *   ai=claude               "claude" is one of the selected AI assistants
 *   arch=clean && lang=ts   every term must hold
 *
 * @param {string} expression
 * @param {{ arch?: string, lang?: string, framework?: string, pm?: string, extras?: string[] }} context
 */
export const evaluateCondition = (expression, context) =>
  expression.split("&&").every((rawTerm) => {
    const match = /^\s*(\w+)\s*(!?=)\s*([\w,.-]+)\s*$/.exec(rawTerm);
    if (!match) throw new Error(`Invalid template condition "${expression}"`);
    const [, key, operator, list] = match;
    const expected = list.split(",");
    const value = key === "extra" ? context.extras : context[key];
    const actual = Array.isArray(value) ? value : [value];
    const holds = expected.some((value) => actual.includes(value));
    return operator === "=" ? holds : !holds;
  });

const DIRECTIVE = /^\s*@@(if|else|endif)\b\s*(.*?)\s*$/;
const INCLUDE = /^\s*@@include\s+(\S+)\s*$/;
export const PARTIALS_DIR = path.join(TEMPLATES_DIR, "partials");

/**
 * Replaces "@@include <file>" lines with the content of templates/partials/<file>,
 * so the same rules can be reused by several files (nesting allowed).
 */
export const expandIncludes = (text, depth = 0) => {
  if (!text.includes("@@include")) return text;
  if (depth > 10) throw new Error("@@include nested too deeply");
  return text
    .split("\n")
    .map((line) => {
      const match = INCLUDE.exec(line);
      if (!match) return line;
      const file = path.join(PARTIALS_DIR, match[1]);
      if (!fs.existsSync(file)) throw new Error(`@@include: partial "${match[1]}" not found`);
      return expandIncludes(fs.readFileSync(file, "utf8").replace(/\n$/, ""), depth + 1);
    })
    .join("\n");
};

/**
 * Keeps or drops blocks of lines delimited by "@@if <condition>",
 * "@@else" and "@@endif" (each on its own line, nesting allowed).
 */
export const applyConditionals = (text, context) => {
  if (!text.includes("@@")) return text;

  const output = [];
  const stack = []; // { active, matched }
  const isActive = () => stack.every((frame) => frame.active);
  let sawDirective = false;

  for (const line of text.split("\n")) {
    const directive = DIRECTIVE.exec(line);
    if (!directive) {
      if (isActive()) output.push(line);
      continue;
    }
    sawDirective = true;
    const [, keyword, expression] = directive;
    if (keyword === "if") {
      const result = evaluateCondition(expression, context);
      stack.push({ active: result, matched: result });
    } else if (keyword === "else") {
      const frame = stack.at(-1);
      if (!frame) throw new Error("@@else without @@if");
      frame.active = !frame.matched;
      frame.matched = true;
    } else {
      if (!stack.pop()) throw new Error("@@endif without @@if");
    }
  }
  if (stack.length) throw new Error("Unclosed @@if");

  const result = output.join("\n");
  if (!sawDirective) return result;
  // Removed blocks must not leave runs of empty lines behind, nor at the end.
  const collapsed = result.replace(/\n{3,}/g, "\n\n");
  return text.endsWith("\n") ? collapsed.replace(/\n+$/, "\n") : collapsed;
};

/**
 * Lists the files a layer would write, as { source, target } where target is
 * relative to the destination directory (with variables already replaced).
 * Files listed in the layer's "when" map are skipped when their condition fails.
 */
export const planLayer = (layerDir, variables, context = null, manifest = readManifest(layerDir)) =>
  walk(layerDir)
    .filter((relative) => relative !== LAYER_MANIFEST)
    .filter((relative) => {
      const condition = manifest.when?.[relative.split(path.sep).join("/")];
      return !condition || !context || evaluateCondition(condition, context);
    })
    .map((relative) => ({
      source: path.join(layerDir, relative),
      target: replaceVariables(relative.split(path.sep).map(toTargetName).join("/"), variables),
    }));

export const readManifest = (layerDir) => {
  const manifestPath = path.join(layerDir, LAYER_MANIFEST);
  return fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
};

/**
 * Copies every file of a template layer into `targetDir`, applying the
 * conditional blocks and replacing variables both in paths and in contents.
 * @returns {{ files: string[], manifest: object }}
 */
export const copyLayer = (layerDir, targetDir, variables, context = {}) => {
  const manifest = readManifest(layerDir);

  const files = [];
  for (const { source, target: targetRelative } of planLayer(
    layerDir,
    variables,
    context,
    manifest,
  )) {
    const target = path.join(targetDir, targetRelative);

    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (BINARY_EXTENSIONS.has(path.extname(source).toLowerCase())) {
      fs.copyFileSync(source, target);
    } else {
      const content = applyConditionals(expandIncludes(fs.readFileSync(source, "utf8")), context);
      fs.writeFileSync(target, replaceVariables(content, variables));
    }
    files.push(targetRelative);
  }

  return { files, manifest };
};

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const deepMerge = (target, source) => {
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    result[key] =
      isPlainObject(value) && isPlainObject(result[key]) ? deepMerge(result[key], value) : value;
  }
  return result;
};
