import { randomUUID } from "node:crypto";
import { ValidationError } from "../errors.js";

export interface __Name__Props {
  id: string;
  name: string;
  createdAt: Date;
}

export class __Name__ {
  private constructor(private readonly props: __Name__Props) {}

  static create({ name }: { name: string }): __Name__ {
    const normalizedName = typeof name === "string" ? name.trim() : "";
    if (!normalizedName) throw new ValidationError("Name is required.");

    return new __Name__({ id: randomUUID(), name: normalizedName, createdAt: new Date() });
  }

  static restore(props: __Name__Props): __Name__ {
    return new __Name__({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
