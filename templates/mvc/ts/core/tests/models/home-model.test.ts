import { describe, expect, it } from "vitest";
import { HomeModel } from "../../src/models/home-model.js";

describe("HomeModel", () => {
  it("returns the welcome messages", () => {
    const welcome = new HomeModel().getWelcome();

    expect(welcome.title).toContain("Welcome");
    expect(welcome.subtitle).toBe("MVC + TypeScript");
  });
});
