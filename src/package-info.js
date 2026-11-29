import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const TEMPLATES_DIR = path.join(PACKAGE_ROOT, "templates");

export const readOwnPackageJson = () =>
  JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8"));

/**
 * How generated projects depend on this CLI. Published installs pin the
 * current major ("^2.0.0"); a development checkout (git clone, npm link)
 * points to itself, so unreleased versions can be tried end to end.
 */
export const cliDependency = () => {
  const { version } = readOwnPackageJson();
  const isCheckout = fs.existsSync(path.join(PACKAGE_ROOT, ".git"));
  return { spec: isCheckout ? `file:${PACKAGE_ROOT}` : `^${version}`, isCheckout, version };
};
