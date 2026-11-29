import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCliArgs } from "../src/args.js";

describe("parseCliArgs", () => {
  it("returns an empty config without arguments", () => {
    const args = parseCliArgs([]);
    assert.equal(args.command, "create");
    assert.equal(args.yes, false);
    assert.equal(args.updateCheck, true);
    assert.deepEqual(
      Object.values(args.config).filter((v) => v !== undefined),
      [],
    );
  });

  it("parses every create option", () => {
    const { config, yes, updateCheck } = parseCliArgs([
      "shop",
      "-a",
      "Clean",
      "--lang",
      "ts",
      "-f",
      "nest",
      "-e",
      "eslint, docker,eslint",
      "--pm",
      "pnpm",
      "--no-install",
      "--git",
      "-y",
      "--no-update-check",
    ]);
    assert.deepEqual(config, {
      name: "shop",
      arch: "clean",
      lang: "ts",
      framework: "nest",
      extras: ["eslint", "docker"],
      ai: undefined,
      pm: "pnpm",
      install: false,
      git: true,
    });
    assert.equal(yes, true);
    assert.equal(updateCheck, false);
  });

  it("parses --ai and adds the ai extra to the given extras", () => {
    assert.deepEqual(parseCliArgs(["--ai", "claude, gemini"]).config.ai, ["claude", "gemini"]);
    assert.deepEqual(parseCliArgs(["-e", "docker", "--ai", "copilot"]).config.extras, [
      "docker",
      "ai",
    ]);
    assert.equal(parseCliArgs(["--ai", "claude"]).config.extras, undefined);
    assert.deepEqual(parseCliArgs(["--ai", "none"]).config.ai, []);
  });

  it('accepts "none" as extras', () => {
    assert.deepEqual(parseCliArgs(["-e", "none"]).config.extras, []);
  });

  it("parses the generate command and its alias", () => {
    assert.deepEqual(parseCliArgs(["generate", "UseCase", "CreateOrder"]), {
      command: "generate",
      type: "usecase",
      name: "CreateOrder",
    });
    assert.equal(parseCliArgs(["g", "entity", "Order"]).command, "generate");
  });

  it("rejects incomplete generate commands", () => {
    assert.throws(() => parseCliArgs(["generate", "entity"]), /Usage/);
  });

  it("rejects unknown options and extra positionals", () => {
    assert.throws(() => parseCliArgs(["--unknown"]));
    assert.throws(() => parseCliArgs(["a", "b"]), /Unexpected argument/);
  });

  it("handles help and version", () => {
    assert.equal(parseCliArgs(["-h"]).command, "help");
    assert.equal(parseCliArgs(["--version"]).command, "version");
  });
});
