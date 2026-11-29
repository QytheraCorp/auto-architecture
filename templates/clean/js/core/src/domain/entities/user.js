import { randomUUID } from "node:crypto";
import { ValidationError } from "../errors.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @typedef {{ id: string, name: string, email: string, createdAt: Date }} UserProps
 */

export class User {
  #props;

  /** @param {UserProps} props */
  constructor(props) {
    this.#props = { ...props };
  }

  /**
   * Creates a new user, enforcing its invariants.
   * @param {{ name: string, email: string }} input
   */
  static create({ name, email }) {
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

  /**
   * Rebuilds a user that already exists (e.g. loaded from the database).
   * @param {UserProps} props
   */
  static restore(props) {
    return new User(props);
  }

  get id() {
    return this.#props.id;
  }

  get name() {
    return this.#props.name;
  }

  get email() {
    return this.#props.email;
  }

  get createdAt() {
    return this.#props.createdAt;
  }
}
