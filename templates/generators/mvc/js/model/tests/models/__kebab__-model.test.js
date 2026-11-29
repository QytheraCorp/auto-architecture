import { describe, expect, it } from "vitest";
import { __Name__Model } from "../../src/models/__kebab__-model.js";

describe("__Name__Model", () => {
  it("returns its data", () => {
    expect(new __Name__Model().getData()).toEqual({ title: "__Name__" });
  });
});
