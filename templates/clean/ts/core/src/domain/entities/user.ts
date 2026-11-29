import { randomUUID } from "node:crypto";
import { ValidationError } from "../errors.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UserProps {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface CreateUserProps {
  name: string;
  email: string;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  /** Creates a new user, enforcing its invariants. */
  static create({ name, email }: CreateUserProps): User {
    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedName) throw new ValidationError("Name is required.");
    if (!EMAIL_PATTERN.test(normalizedEmail)) throw new ValidationError("Email is invalid.");

    return new User({
      id: randomUUID(),
      name: normalizedName,
      email: normalizedEmail,
      createdAt: new Date(),
    });
  }

  /** Rebuilds a user that already exists (e.g. loaded from the database). */
  static restore(props: UserProps): User {
    return new User({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
