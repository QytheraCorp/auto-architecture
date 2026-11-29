import { User } from "../../domain/entities/user.js";
import { toUserDTO } from "../dtos/user-dto.js";
import { ConflictError } from "../errors.js";

export class CreateUser {
  /** @param {import("../../domain/repositories/user-repository.js").UserRepository} users */
  constructor(users) {
    this.users = users;
  }

  /** @param {{ name: string, email: string }} input */
  async execute(input) {
    const user = User.create(input);

    if (await this.users.findByEmail(user.email)) {
      throw new ConflictError("Email is already registered.");
    }

    await this.users.save(user);
    return toUserDTO(user);
  }
}
