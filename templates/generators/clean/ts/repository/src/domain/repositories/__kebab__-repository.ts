import type { __Name__ } from "../entities/__kebab__.js";

export interface __Name__Repository {
  save(__name__: __Name__): Promise<void>;
  findById(id: string): Promise<__Name__ | null>;
  findAll(): Promise<__Name__[]>;
}
