import { toUserDTO } from "../dtos/user-dto.js";
import { NotFoundError } from "../errors.js";

export class GetUser {
  /** @param {import("../../domain/repositories/user-repository.js").UserRepository} users */
  constructor(users) {
    this.users = users;
  }

  /** @param {string} id */
  async execute(id) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError("User not found.");
    return toUserDTO(user);
  }
}
