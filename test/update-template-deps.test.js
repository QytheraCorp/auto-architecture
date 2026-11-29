import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickVersion } from "../scripts/update-template-deps.js";

const versions = ["5.0.0", "5.2.1", "5.10.0", "6.0.0-beta.1", "6.0.0", "6.0.3", "6.1.2", "7.0.0"];

describe("pickVersion", () => {
  it("stays within the major for ^", () => {
    assert.deepEqual(pickVersion(versions, "^5.2.1"), {
      prefix: "^",
      current: "5.2.1",
      wanted: "5.10.0",
      latest: "7.0.0",
    });
  });

  it("stays within the minor for ~", () => {
    assert.equal(pickVersion(versions, "~6.0.0").wanted, "6.0.3");
  });

  it("takes new majors only when asked", () => {
    assert.equal(pickVersion(versions, "^6.0.0", { major: true }).wanted, "7.0.0");
  });

  it("ignores pre-releases and never downgrades", () => {
    assert.equal(pickVersion(["5.0.0", "6.0.0-rc.1"], "^5.0.0").wanted, "5.0.0");
    assert.equal(pickVersion(["5.0.0"], "^5.3.0").wanted, "5.3.0");
  });

  it("rejects unsupported ranges", () => {
    assert.throws(() => pickVersion(versions, ">=5"), /Unsupported range/);
  });
});
