import { describe, expect, it } from "vitest";
import { __Name__ } from "../../src/domain/entities/__kebab__.js";
import { ValidationError } from "../../src/domain/errors.js";

describe("__Name__", () => {
  it("is created with a normalized name", () => {
    const __name__ = __Name__.create({ name: "  Example " });

    expect(__name__.id).toBeTruthy();
    expect(__name__.name).toBe("Example");
  });

  it("requires a name", () => {
    expect(() => __Name__.create({ name: "" })).toThrow(ValidationError);
  });
});
