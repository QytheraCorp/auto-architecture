#!/usr/bin/env node
// End-to-end check: generates every combination, installs its dependencies
// and runs its tests, type checking, build, lint and a real server boot.
//
//   node scripts/e2e.js                 # every combination
//   node scripts/e2e.js clean ts nest   # only combinations matching all filters
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createProject } from "../src/create/index.js";
import { GENERATOR_TYPES, generate } from "../src/generate/index.js";
import {
  AI_ASSISTANTS,
  ARCHITECTURES,
  EXTRAS,
  FRAMEWORKS,
  LANGUAGES,
  isFrameworkSupported,
} from "../src/options.js";

const filters = process.argv.slice(2);
const extras = EXTRAS.map((e) => e.value);
const ai = AI_ASSISTANTS.map((a) => a.value);
const isWindows = process.platform === "win32";

const combos = ARCHITECTURES.flatMap(({ value: arch }) =>
  LANGUAGES.flatMap(({ value: lang }) =>
    FRAMEWORKS.filter(({ value }) => isFrameworkSupported(value, lang)).map(
      ({ value: framework }) => ({
        arch,
        lang,
        framework,
      }),
    ),
  ),
).filter((combo) => filters.every((f) => Object.values(combo).includes(f)));

const npm = (args, cwd) => {
  const result = spawnSync("npm", args, { cwd, encoding: "utf8", shell: isWindows });
  return { ok: result.status === 0, output: (result.stdout ?? "") + (result.stderr ?? "") };
};

const bootAndCheck = (cwd, port) =>
  new Promise((resolve) => {
    const child = spawn("npm", ["start"], {
      cwd,
      env: { ...process.env, PORT: String(port) },
      shell: isWindows,
      detached: !isWindows,
    });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));

    const stop = (ok) => {
      clearInterval(timer);
      try {
        if (isWindows) child.kill();
        else process.kill(-child.pid);
      } catch {
        // Already stopped.
      }
      resolve({ ok, output });
    };

    const started = Date.now();
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/health`);
        if (response.ok) stop(true);
      } catch {
        // Not listening yet.
      }
      if (Date.now() - started > 15000) stop(false);
    }, 300);
  });

const waitForHealth = async (port, timeoutMs = 15000) => {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/health`)).ok) return true;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
};

// Starts the built server directly with node and checks it exits on SIGTERM
// while a keep-alive connection is still open.
const checkGracefulShutdown = async (cwd, lang, port) => {
  const entry = lang === "ts" ? "dist/server.js" : "src/server.js";
  const child = spawn(process.execPath, [entry], {
    cwd,
    env: { ...process.env, PORT: String(port) },
  });
  let output = "";
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  const exited = new Promise((resolve) =>
    child.on("exit", (code, signal) => resolve({ code, signal })),
  );

  if (!(await waitForHealth(port))) {
    child.kill("SIGKILL");
    return { ok: false, output: output + "\nserver did not start" };
  }

  child.kill("SIGTERM");
  const result = await Promise.race([
    exited,
    new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
  ]);
  if (!result) {
    child.kill("SIGKILL");
    return { ok: false, output: output + "\nserver did not stop within 5s after SIGTERM" };
  }
  // Express/Fastify handlers exit with 0; Nest's shutdown hooks re-raise the signal.
  const ok = result.code === 0 || result.signal === "SIGTERM";
  return { ok, output: `${output}\nexit: ${JSON.stringify(result)}` };
};

const root = fs.mkdtempSync(path.join(os.tmpdir(), "auto-architecture-e2e-"));
let failures = 0;
let port = 4100;

for (const combo of combos) {
  const name = `${combo.arch}-${combo.lang}-${combo.framework}`;
  const dir = path.join(root, name);
  const steps = [];
  const record = (step, { ok, output }) => {
    steps.push(`${ok ? "✔" : "✘"} ${step}`);
    if (!ok) {
      failures++;
      console.log(`\n----- ${name} › ${step} failed -----\n${output.slice(-4000)}\n`);
    }
    return ok;
  };

  createProject({ ...combo, extras, ai, dir, packageName: name });

  // Exercise every generator, so the generated pieces are tested/linted too.
  for (const type of GENERATOR_TYPES[combo.arch]) {
    generate({ type, name: type === "usecase" ? "CreateOrder" : "Order", cwd: dir });
  }

  if (record("install", npm(["install", "--no-audit", "--no-fund"], dir))) {
    record("test", npm(["test"], dir));
    record("architecture", npm(["run", "check:architecture"], dir));
    record("lint", npm(["run", "lint"], dir));
    record("format", npm(["run", "format:check"], dir));
    if (combo.lang === "ts") {
      record("typecheck", npm(["run", "typecheck"], dir));
      record("build", npm(["run", "build"], dir));
    }
    record("boot", await bootAndCheck(dir, port++));
    if (!isWindows) record("shutdown", await checkGracefulShutdown(dir, combo.lang, port++));
  }

  console.log(`${name.padEnd(22)} ${steps.join("  ")}`);
}

if (failures === 0) fs.rmSync(root, { recursive: true, force: true });
else console.log(`\nProjects kept for inspection in ${root}`);

console.log(failures === 0 ? "\nAll combinations passed." : `\n${failures} step(s) failed.`);
process.exitCode = failures === 0 ? 0 : 1;
