import type { __Name__ } from "../../domain/entities/__kebab__.js";
import type { __Name__Repository } from "../../domain/repositories/__kebab__-repository.js";

export class InMemory__Name__Repository implements __Name__Repository {
  private readonly items = new Map<string, __Name__>();

  async save(__name__: __Name__): Promise<void> {
    this.items.set(__name__.id, __name__);
  }

  async findById(id: string): Promise<__Name__ | null> {
    return this.items.get(id) ?? null;
  }

  async findAll(): Promise<__Name__[]> {
    return [...this.items.values()];
  }
}
