import fs from "node:fs";
import path from "node:path";

const VALID_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const IGNORED_IN_EMPTY_DIR = new Set([".git", ".DS_Store", "Thumbs.db"]);

export const isDirEmpty = (dir) =>
  fs.readdirSync(dir).every((entry) => IGNORED_IN_EMPTY_DIR.has(entry));

/**
 * Validates the project name typed by the user, relative to `cwd`.
 * "." means "generate in the current directory" and requires it to be empty.
 * Returns an error message, or null when valid.
 */
export const validateProjectName = (name, cwd = process.cwd()) => {
  if (name === ".") {
    return isDirEmpty(cwd) ? null : "The current directory is not empty.";
  }
  if (!VALID_NAME.test(name) || name.length > 214) {
    return "Use only letters, numbers, '.', '-' or '_' (must start with a letter or number).";
  }
  if (fs.existsSync(path.join(cwd, name))) {
    return `"${name}" already exists here. Projects are never overwritten: try "${suggestProjectName(name, cwd)}".`;
  }
  return null;
};

/**
 * Returns `name` when it is free in `cwd`, otherwise the first free variant
 * with a numeric suffix: my-app -> my-app-2 -> my-app-3...
 * (A suffix like "my-app(2)" is not a valid npm package name and needs quoting in shells.)
 */
export const suggestProjectName = (name, cwd = process.cwd()) => {
  if (!fs.existsSync(path.join(cwd, name))) return name;
  const base = name.replace(/-\d+$/, "");
  for (let index = 2; ; index++) {
    const candidate = `${base}-${index}`;
    if (!fs.existsSync(path.join(cwd, candidate))) return candidate;
  }
};

// Resolves the target directory and npm package name for a project name.
export const resolveProject = (name, cwd = process.cwd()) => {
  const dir = name === "." ? cwd : path.join(cwd, name);
  return { dir, packageName: toPackageName(path.basename(dir)) };
};

export const toPackageName = (name) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[._-]+/, "")
    .replace(/-+$/, "") || "app";

const words = (input) =>
  input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

export const toPascalCase = (input) =>
  words(input)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");

export const toCamelCase = (input) => {
  const pascal = toPascalCase(input);
  return pascal ? pascal[0].toLowerCase() + pascal.slice(1) : "";
};

export const toKebabCase = (input) => words(input).join("-");
