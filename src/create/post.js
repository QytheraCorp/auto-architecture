import { spawn, spawnSync } from "node:child_process";

const isWindows = process.platform === "win32";

const runQuiet = (command, args, cwd) =>
  spawnSync(command, args, { cwd, stdio: "pipe", shell: isWindows, encoding: "utf8" });

export const isCommandAvailable = (command) =>
  runQuiet(command, ["--version"], process.cwd()).status === 0;

/**
 * Installs dependencies with the chosen package manager, capturing its output
 * so the UI stays clean. The output is returned to show it on failure.
 * @returns {Promise<{ ok: boolean, output: string }>}
 */
export const installDependencies = (dir, pm) =>
  new Promise((resolve) => {
    let output = "";
    const child = spawn(pm, ["install"], {
      cwd: dir,
      shell: isWindows,
      env: { ...process.env, npm_config_fund: "false", npm_config_audit: "false" },
    });
    child.stdout.on("data", (data) => (output += data));
    child.stderr.on("data", (data) => (output += data));
    child.on("error", (error) => resolve({ ok: false, output: error.message }));
    child.on("close", (code) => resolve({ ok: code === 0, output }));
  });

/**
 * Initializes a git repository and creates the first commit.
 * @returns {"committed" | "initialized" | "failed"}
 */
export const initGit = (dir) => {
  if (runQuiet("git", ["init", "-q"], dir).status !== 0) return "failed";
  runQuiet("git", ["add", "-A"], dir);
  const commit = runQuiet(
    "git",
    ["commit", "-q", "-m", "Initial commit from auto-architecture"],
    dir,
  );
  // Fails when git has no user.name/user.email configured.
  return commit.status === 0 ? "committed" : "initialized";
};
