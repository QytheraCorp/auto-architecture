import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { addToProject } from "../src/add/index.js";
import { createProject } from "../src/create/index.js";
import { readJson, tmpDir } from "./helpers.js";

const project = (config = {}) => {
  const dir = path.join(tmpDir(), "app");
  createProject({
    arch: "clean",
    lang: "ts",
    framework: "express",
    dir,
    packageName: "app",
    ...config,
  });
  return dir;
};

describe("addToProject", () => {
  it("adds extras to an existing project", () => {
    const dir = project();
    const result = addToProject({ cwd: dir, extras: ["docs", "eslint"] });

    assert.deepEqual(result.extras, ["eslint", "docs"]);
    for (const file of ["docs/ARCHITECTURE.md", "CONTRIBUTING.md", "eslint.config.mjs"]) {
      assert.ok(result.created.includes(file), file);
      assert.ok(fs.existsSync(path.join(dir, file)), file);
    }
    // Untouched generated files are updated for the new extras.
    assert.ok(result.updated.includes("README.md"));
    assert.match(fs.readFileSync(path.join(dir, "README.md"), "utf8"), /docs\/ARCHITECTURE\.md/);

    const pkg = readJson(path.join(dir, "package.json"));
    assert.ok(pkg.devDependencies.eslint && pkg.scripts.lint);
    assert.ok(result.packageChanges.includes("script lint"));
    assert.deepEqual(readJson(path.join(dir, ".auto-architecture.json")).extras, [
      "eslint",
      "docs",
    ]);
  });

  it("keeps files the user changed and package.json entries", () => {
    const dir = project();
    fs.writeFileSync(path.join(dir, "README.md"), "# My own README\n");
    const pkgPath = path.join(dir, "package.json");
    const pkg = readJson(pkgPath);
    pkg.scripts.dev = "my custom dev";
    pkg.dependencies.zod = "^4.0.0";
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));

    const result = addToProject({ cwd: dir, extras: ["docs"] });
    assert.ok(result.skipped.includes("README.md"));
    assert.equal(fs.readFileSync(path.join(dir, "README.md"), "utf8"), "# My own README\n");
    const after = readJson(pkgPath);
    assert.equal(after.scripts.dev, "my custom dev");
    assert.equal(after.dependencies.zod, "^4.0.0");
  });

  it("adds AI assistants to a project that already has the ai extra", () => {
    const dir = project({ extras: ["ai"], ai: ["copilot"] });
    const result = addToProject({ cwd: dir, ai: ["claude"] });

    assert.deepEqual(result.ai, ["claude"]);
    assert.ok(fs.existsSync(path.join(dir, "CLAUDE.md")));
    assert.ok(result.updated.includes("AGENTS.md"), "AGENTS.md now mentions Claude");
    assert.deepEqual(readJson(path.join(dir, ".auto-architecture.json")).ai, ["claude", "copilot"]);
  });

  it("implies the ai extra when only assistants are given", () => {
    const dir = project();
    addToProject({ cwd: dir, ai: ["gemini"] });
    assert.ok(fs.existsSync(path.join(dir, "AGENTS.md")));
    assert.ok(fs.existsSync(path.join(dir, "GEMINI.md")));
  });

  it("rejects unknown extras and no-op requests", () => {
    const dir = project({ extras: ["docs"] });
    assert.throws(() => addToProject({ cwd: dir, extras: ["kubernetes"] }), /Unknown/);
    assert.throws(() => addToProject({ cwd: dir, extras: ["docs"] }), /Nothing to add/);
  });
});
