import { User } from "../../domain/entities/user.js";
import type { UserRepository } from "../../domain/repositories/user-repository.js";
import { toUserDTO, type UserDTO } from "../dtos/user-dto.js";
import { ConflictError } from "../errors.js";

export interface CreateUserInput {
  name: string;
  email: string;
}

export class CreateUser {
  constructor(private readonly users: UserRepository) {}

  async execute(input: CreateUserInput): Promise<UserDTO> {
    const user = User.create(input);

    if (await this.users.findByEmail(user.email)) {
      throw new ConflictError("Email is already registered.");
    }

    await this.users.save(user);
    return toUserDTO(user);
  }
}
