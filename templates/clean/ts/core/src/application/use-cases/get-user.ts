import type { UserRepository } from "../../domain/repositories/user-repository.js";
import { toUserDTO, type UserDTO } from "../dtos/user-dto.js";
import { NotFoundError } from "../errors.js";

export class GetUser {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string): Promise<UserDTO> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError("User not found.");
    return toUserDTO(user);
  }
}
