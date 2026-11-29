import { describe, expect, it } from "vitest";
import { User } from "../../src/domain/entities/user.js";
import { ValidationError } from "../../src/domain/errors.js";

describe("User", () => {
  it("creates a user with normalized data", () => {
    const user = User.create({ name: "  Ada Lovelace ", email: "ADA@Example.com" });

    expect(user.id).toBeTruthy();
    expect(user.name).toBe("Ada Lovelace");
    expect(user.email).toBe("ada@example.com");
  });

  it("rejects an empty name", () => {
    expect(() => User.create({ name: " ", email: "ada@example.com" })).toThrow(ValidationError);
  });

  it("rejects an invalid email", () => {
    expect(() => User.create({ name: "Ada", email: "not-an-email" })).toThrow(ValidationError);
  });
});
