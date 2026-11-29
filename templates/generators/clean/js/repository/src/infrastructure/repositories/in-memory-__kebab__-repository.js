import { __Name__Repository } from "../../domain/repositories/__kebab__-repository.js";

export class InMemory__Name__Repository extends __Name__Repository {
  #items = new Map();

  async save(__name__) {
    this.#items.set(__name__.id, __name__);
  }

  async findById(id) {
    return this.#items.get(id) ?? null;
  }

  async findAll() {
    return [...this.#items.values()];
  }
}
