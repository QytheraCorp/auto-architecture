import type { User } from "../../domain/entities/user.js";
import type { UserRepository } from "../../domain/repositories/user-repository.js";

/** Adapter used for development and tests. Swap it for a real database adapter. */
export class InMemoryUserRepository implements UserRepository {
  private readonly items = new Map<string, User>();

  async save(user: User): Promise<void> {
    this.items.set(user.id, user);
  }

  async findById(id: string): Promise<User | null> {
    return this.items.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return [...this.items.values()].find((user) => user.email === normalized) ?? null;
  }

  async findAll(): Promise<User[]> {
    return [...this.items.values()];
  }
}
