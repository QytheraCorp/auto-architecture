import { toUserDTO } from "../dtos/user-dto.js";

export class ListUsers {
  /** @param {import("../../domain/repositories/user-repository.js").UserRepository} users */
  constructor(users) {
    this.users = users;
  }

  async execute() {
    const users = await this.users.findAll();
    return users.map(toUserDTO);
  }
}
