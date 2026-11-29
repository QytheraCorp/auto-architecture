import type { User } from "../../domain/entities/user.js";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export const toUserDTO = (user: User): UserDTO => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt.toISOString(),
});
