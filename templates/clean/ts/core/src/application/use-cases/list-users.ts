import type { UserRepository } from "../../domain/repositories/user-repository.js";
import { toUserDTO, type UserDTO } from "../dtos/user-dto.js";

export class ListUsers {
  constructor(private readonly users: UserRepository) {}

  async execute(): Promise<UserDTO[]> {
    const users = await this.users.findAll();
    return users.map(toUserDTO);
  }
}
