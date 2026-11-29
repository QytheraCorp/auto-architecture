import { randomUUID } from "node:crypto";
import { ValidationError } from "../errors.js";

/** @typedef {{ id: string, name: string, createdAt: Date }} __Name__Props */

export class __Name__ {
  #props;

  /** @param {__Name__Props} props */
  constructor(props) {
    this.#props = { ...props };
  }

  /** @param {{ name: string }} input */
  static create({ name }) {
    const normalizedName = typeof name === "string" ? name.trim() : "";
    if (!normalizedName) throw new ValidationError("Name is required.");

    return new __Name__({ id: randomUUID(), name: normalizedName, createdAt: new Date() });
  }

  /** @param {__Name__Props} props */
  static restore(props) {
    return new __Name__(props);
  }

  get id() {
    return this.#props.id;
  }

  get name() {
    return this.#props.name;
  }

  get createdAt() {
    return this.#props.createdAt;
  }
}
