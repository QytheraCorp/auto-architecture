import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isFrameworkSupported, validateChoices } from "../src/options.js";
import { isNewerVersion } from "../src/update-check.js";

describe("validateChoices", () => {
  it("accepts a valid config", () => {
    assert.deepEqual(
      validateChoices({
        arch: "clean",
        lang: "ts",
        framework: "nest",
        extras: ["eslint"],
        pm: "yarn",
      }),
      [],
    );
  });

  it("reports invalid values", () => {
    const errors = validateChoices({
      arch: "hexagonal",
      lang: "py",
      extras: ["kubernetes"],
      pm: "bun",
    });
    assert.equal(errors.length, 4);
  });

  it("rejects NestJS with JavaScript", () => {
    assert.match(
      validateChoices({ lang: "js", framework: "nest" }).join(),
      /only available with TypeScript/,
    );
    assert.equal(isFrameworkSupported("nest", "js"), false);
    assert.equal(isFrameworkSupported("nest", "ts"), true);
  });
});

describe("isNewerVersion", () => {
  it("compares semantic versions", () => {
    assert.equal(isNewerVersion("1.0.10", "1.0.9"), true);
    assert.equal(isNewerVersion("2.0.0", "1.9.9"), true);
    assert.equal(isNewerVersion("1.0.5", "1.0.5"), false);
    assert.equal(isNewerVersion("1.0.4", "1.0.5"), false);
  });
});
