import { describe, expect, it } from "vitest";
import { __Name__ } from "../../src/application/use-cases/__kebab__.js";

describe("__Name__", () => {
  it("executes", async () => {
    await expect(new __Name__().execute({ id: "1" })).resolves.toEqual({ id: "1" });
  });
});
