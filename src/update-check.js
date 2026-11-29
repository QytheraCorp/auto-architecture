import { execFile } from "node:child_process";
import { readOwnPackageJson } from "./package-info.js";

const UPDATE_CHECK_TIMEOUT_MS = 5000;

/**
 * Looks for a newer version of this CLI on npm. Meant to run in the
 * background while the user answers the questions.
 * Best-effort: never throws, never edits files.
 * @returns {Promise<string | null>} a notice to show, or null
 */
export async function checkForUpdates() {
  try {
    const { name, version } = readOwnPackageJson();
    const latest = await getLatestVersion(name);
    return latest && isNewerVersion(latest, version)
      ? `Update available: ${name} ${version} → ${latest}  (npm install -g ${name}@latest)`
      : null;
  } catch {
    return null; // Offline, registry error, etc.
  }
}

const getLatestVersion = (packageName) =>
  new Promise((resolve) => {
    execFile(
      "npm",
      ["view", packageName, "version"],
      {
        encoding: "utf8",
        timeout: UPDATE_CHECK_TIMEOUT_MS,
        shell: process.platform === "win32",
      },
      (error, stdout) => resolve(error ? null : stdout.trim()),
    );
  });

export const isNewerVersion = (latest, current) => {
  const parse = (v) =>
    v
      .split("-")[0]
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
};
