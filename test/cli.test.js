import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { readJson, tmpDir } from "./helpers.js";

const BIN = fileURLToPath(new URL("../bin/auto-architecture.js", import.meta.url));

const cli = (args, cwd = tmpDir(), input = "") => {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    cwd,
    input,
    encoding: "utf8",
    env: {
      ...process.env,
      AUTO_ARCHITECTURE_NO_UPDATE_CHECK: "1",
      NO_COLOR: "1",
      FORCE_COLOR: "0",
    },
  });
  return { ...result, cwd };
};

describe("cli", () => {
  it("creates a project non interactively", () => {
    const { status, cwd, stdout } = cli([
      "shop-api",
      "-a",
      "clean",
      "-l",
      "ts",
      "-f",
      "fastify",
      "-e",
      "eslint",
      "--no-install",
      "--no-git",
    ]);
    assert.equal(status, 0, stdout);
    assert.match(stdout, /Project ready/);
    assert.deepEqual(
      readJson(path.join(cwd, "shop-api/.auto-architecture.json")).framework,
      "fastify",
    );
    assert.ok(!fs.existsSync(path.join(cwd, "shop-api/.git")));
  });

  it("uses defaults with --yes", () => {
    const { status, cwd } = cli(["-y", "--no-install", "--no-git"]);
    assert.equal(status, 0);
    const manifest = readJson(path.join(cwd, "my-app/.auto-architecture.json"));
    assert.deepEqual([manifest.arch, manifest.lang, manifest.framework], ["mvc", "js", "express"]);
  });

  it("--ai selects the assistants and implies the ai extra", () => {
    const { status, cwd, stdout } = cli([
      "app",
      "--ai",
      "gemini",
      "-y",
      "--no-install",
      "--no-git",
    ]);
    assert.equal(status, 0, stdout);
    const manifest = readJson(path.join(cwd, "app/.auto-architecture.json"));
    assert.deepEqual([manifest.extras, manifest.ai], [["ai"], ["gemini"]]);
    assert.ok(fs.existsSync(path.join(cwd, "app/GEMINI.md")));
    assert.ok(!fs.existsSync(path.join(cwd, "app/CLAUDE.md")));
  });

  it("generates only AGENTS.md with -e ai -y and no --ai", () => {
    const { status, cwd } = cli(["app", "-e", "ai", "-y", "--no-install", "--no-git"]);
    assert.equal(status, 0);
    assert.equal(readJson(path.join(cwd, "app/.auto-architecture.json")).ai, undefined);
    assert.ok(fs.existsSync(path.join(cwd, "app/AGENTS.md")));
    assert.ok(!fs.existsSync(path.join(cwd, "app/CLAUDE.md")));
  });

  it("rejects unknown assistants", () => {
    const { status, stderr } = cli(["app", "--ai", "skynet", "-y"]);
    assert.equal(status, 1);
    assert.match(stderr, /Invalid AI assistant/);
  });

  it("falls back to a framework supported by the language", () => {
    const { status, cwd } = cli(["app", "-l", "js", "-y", "--no-install", "--no-git"]);
    assert.equal(status, 0);
    assert.equal(readJson(path.join(cwd, "app/.auto-architecture.json")).framework, "express");
  });

  it("generates in the current directory with '.'", () => {
    const { status, cwd } = cli([".", "-y", "--no-install", "--no-git"]);
    assert.equal(status, 0);
    assert.ok(fs.existsSync(path.join(cwd, "package.json")));
    assert.equal(readJson(path.join(cwd, "package.json")).name, path.basename(cwd).toLowerCase());
  });

  it("reads answers from stdin when not in a TTY", () => {
    const { status, cwd } = cli(["--no-install", "--no-git"], tmpDir(), "piped-app\n");
    assert.equal(status, 0);
    assert.ok(fs.existsSync(path.join(cwd, "piped-app/package.json")));
  });

  it("initializes git when asked", { skip: spawnSync("git", ["--version"]).status !== 0 }, () => {
    const { status, cwd } = cli(["app", "-y", "--no-install", "--git"]);
    assert.equal(status, 0);
    assert.ok(fs.existsSync(path.join(cwd, "app/.git")));
  });

  it("fails on invalid choices", () => {
    const { status, stderr } = cli(["app", "-l", "js", "-f", "nest", "-y"]);
    assert.equal(status, 1);
    assert.match(stderr, /only available with TypeScript/);
  });

  it("fails on an existing folder", () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, "app"));
    const { status, stderr } = cli(["app", "-y"], cwd);
    assert.equal(status, 1);
    assert.match(stderr, /already exists/);
  });

  it("runs generate inside a project", () => {
    const { cwd } = cli(["app", "-a", "clean", "-y", "--no-install", "--no-git"]);
    const result = cli(["generate", "entity", "Order"], path.join(cwd, "app"));
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /src\/domain\/entities\/order\.js/);
    assert.match(result.stdout, /Next steps/);
  });

  it("uses a free name instead of overwriting with --yes", () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, "my-app"));
    const { status, stdout } = cli(["-y", "--no-install", "--no-git"], cwd);
    assert.equal(status, 0, stdout);
    assert.ok(fs.existsSync(path.join(cwd, "my-app-2/package.json")));
    assert.deepEqual(fs.readdirSync(path.join(cwd, "my-app")), []);
  });

  it("suggests a free name when the given one is taken", () => {
    const cwd = tmpDir();
    fs.mkdirSync(path.join(cwd, "shop"));
    const { status, stderr } = cli(["shop", "-y"], cwd);
    assert.equal(status, 1);
    assert.match(stderr, /"shop-2"/);
  });

  it("checks the architecture rules of a project", () => {
    const { cwd } = cli(["app", "-a", "clean", "-y", "--no-install", "--no-git"]);
    const project = path.join(cwd, "app");
    const ok = cli(["check"], project);
    assert.equal(ok.status, 0, ok.stdout);
    assert.match(ok.stdout, /No violations/);

    fs.appendFileSync(
      path.join(project, "src/domain/entities/user.js"),
      '\nimport express from "express";\n',
    );
    const bad = cli(["check", "--json"], project);
    assert.equal(bad.status, 1);
    const report = JSON.parse(bad.stdout);
    assert.equal(report.violations[0].file, "src/domain/entities/user.js");
  });

  it("adds extras to a project", () => {
    const { cwd } = cli(["app", "-y", "--no-install", "--no-git"]);
    const project = path.join(cwd, "app");
    const result = cli(["add", "docs", "--ai", "claude"], project);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(fs.existsSync(path.join(project, "docs/ARCHITECTURE.md")));
    assert.ok(fs.existsSync(path.join(project, "CLAUDE.md")));
    assert.match(result.stdout, /Changes/);
  });

  it("prints help and version", () => {
    assert.match(cli(["--help"]).stdout, /Usage/);
    assert.equal(
      cli(["-v"]).stdout.trim(),
      readJson(new URL("../package.json", import.meta.url)).version,
    );
  });

  it("prints usage on unknown options", () => {
    const { status, stderr } = cli(["--nope"]);
    assert.equal(status, 1);
    assert.match(stderr, /nope/);
  });
});
