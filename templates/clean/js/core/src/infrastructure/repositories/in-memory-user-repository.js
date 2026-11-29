import { UserRepository } from "../../domain/repositories/user-repository.js";

/** Adapter used for development and tests. Swap it for a real database adapter. */
export class InMemoryUserRepository extends UserRepository {
  #items = new Map();

  async save(user) {
    this.#items.set(user.id, user);
  }

  async findById(id) {
    return this.#items.get(id) ?? null;
  }

  async findByEmail(email) {
    const normalized = email.trim().toLowerCase();
    return [...this.#items.values()].find((user) => user.email === normalized) ?? null;
  }

  async findAll() {
    return [...this.#items.values()];
  }
}
