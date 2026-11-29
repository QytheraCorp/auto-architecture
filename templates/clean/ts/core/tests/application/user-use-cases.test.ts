import { beforeEach, describe, expect, it } from "vitest";
import { ConflictError, NotFoundError } from "../../src/application/errors.js";
import { CreateUser } from "../../src/application/use-cases/create-user.js";
import { GetUser } from "../../src/application/use-cases/get-user.js";
import { ListUsers } from "../../src/application/use-cases/list-users.js";
import { InMemoryUserRepository } from "../../src/infrastructure/repositories/in-memory-user-repository.js";

describe("User use cases", () => {
  let repository: InMemoryUserRepository;

  beforeEach(() => {
    repository = new InMemoryUserRepository();
  });

  it("creates and retrieves a user", async () => {
    const created = await new CreateUser(repository).execute({
      name: "Ada",
      email: "ada@example.com",
    });
    const found = await new GetUser(repository).execute(created.id);

    expect(found).toEqual(created);
  });

  it("does not allow two users with the same email", async () => {
    const createUser = new CreateUser(repository);
    await createUser.execute({ name: "Ada", email: "ada@example.com" });

    await expect(createUser.execute({ name: "Other", email: "ADA@example.com" })).rejects.toThrow(
      ConflictError,
    );
  });

  it("lists users", async () => {
    await new CreateUser(repository).execute({ name: "Ada", email: "ada@example.com" });

    expect(await new ListUsers(repository).execute()).toHaveLength(1);
  });

  it("fails when the user does not exist", async () => {
    await expect(new GetUser(repository).execute("missing")).rejects.toThrow(NotFoundError);
  });
});
