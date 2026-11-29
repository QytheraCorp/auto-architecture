import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  applyConditionals,
  copyLayer,
  evaluateCondition,
  expandIncludes,
} from "../src/create/render.js";
import { listFiles, tmpDir } from "./helpers.js";

const context = { arch: "clean", lang: "ts", framework: "nest", pm: "pnpm", extras: ["eslint"] };

describe("evaluateCondition", () => {
  it("supports equality, lists, negation and extras", () => {
    assert.equal(evaluateCondition("lang=ts", context), true);
    assert.equal(evaluateCondition("lang=js", context), false);
    assert.equal(evaluateCondition("framework=express,nest", context), true);
    assert.equal(evaluateCondition("framework!=nest", context), false);
    assert.equal(evaluateCondition("extra=eslint", context), true);
    assert.equal(evaluateCondition("extra!=docker", context), true);
    assert.equal(evaluateCondition("extra=docker,eslint", context), true);
  });

  it("requires every term joined by &&", () => {
    assert.equal(evaluateCondition("arch=clean && lang=ts", context), true);
    assert.equal(evaluateCondition("arch=clean && lang=js", context), false);
  });

  it("rejects malformed conditions", () => {
    assert.throws(() => evaluateCondition("lang", context), /Invalid template condition/);
  });
});

describe("applyConditionals", () => {
  it("keeps the matching branch, including nested blocks", () => {
    const input = [
      "start",
      "@@if lang=ts",
      "typescript",
      "@@if extra=docker",
      "docker",
      "@@else",
      "no docker",
      "@@endif",
      "@@else",
      "javascript",
      "@@endif",
      "end",
    ].join("\n");
    assert.equal(applyConditionals(input, context), "start\ntypescript\nno docker\nend");
  });

  it("collapses the empty lines left by removed blocks", () => {
    const input = "a\n\n@@if lang=js\nremoved\n@@endif\n\nb";
    assert.equal(applyConditionals(input, context), "a\n\nb");
  });

  it("does not leave empty lines at the end", () => {
    const input = "a\n\n@@if lang=js\nremoved\n@@endif\n";
    assert.equal(applyConditionals(input, context), "a\n");
  });

  it("treats array values (extras, ai) as membership", () => {
    const withAi = { ...context, ai: ["claude", "gemini"] };
    assert.equal(evaluateCondition("ai=gemini", withAi), true);
    assert.equal(evaluateCondition("ai=copilot", withAi), false);
    assert.equal(evaluateCondition("ai!=copilot", withAi), true);
  });

  it("leaves text without directives untouched", () => {
    const input = "a\n\n\n\nb";
    assert.equal(applyConditionals(input, context), input);
  });

  it("rejects unbalanced blocks", () => {
    assert.throws(() => applyConditionals("@@if lang=ts\nx", context), /Unclosed/);
    assert.throws(() => applyConditionals("x\n@@endif", context), /without @@if/);
    assert.throws(() => applyConditionals("@@else", context), /without @@if/);
  });
});

describe("copyLayer", () => {
  it("skips files whose 'when' condition fails", () => {
    const layer = tmpDir();
    fs.writeFileSync(path.join(layer, "always.txt"), "x");
    fs.writeFileSync(path.join(layer, "docker-only.txt"), "x");
    fs.writeFileSync(
      path.join(layer, "layer.json"),
      JSON.stringify({ when: { "docker-only.txt": "extra=docker" } }),
    );

    const target = tmpDir();
    copyLayer(layer, target, {}, context);
    assert.deepEqual(listFiles(target), ["always.txt"]);

    const withDocker = tmpDir();
    copyLayer(layer, withDocker, {}, { ...context, extras: ["docker"] });
    assert.deepEqual(listFiles(withDocker).sort(), ["always.txt", "docker-only.txt"]);
  });
});

describe("expandIncludes", () => {
  it("inlines a partial, keeping its directives for the next step", () => {
    const text = expandIncludes("# Rules\n\n@@include rules/common/config.md\n");
    assert.match(text, /only file that reads `process\.env`/);
    assert.match(text, /@@if extra=env/);
  });

  it("rejects missing partials", () => {
    assert.throws(() => expandIncludes("@@include nope.md"), /not found/);
  });
});
