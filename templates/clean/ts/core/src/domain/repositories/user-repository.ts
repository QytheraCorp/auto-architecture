import type { User } from "../entities/user.js";

/** Port: the domain only knows this contract, never the database. */
export interface UserRepository {
  save(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(): Promise<User[]>;
}
