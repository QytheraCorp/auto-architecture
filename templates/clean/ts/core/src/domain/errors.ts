/** Base class for errors raised by business rules. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Input that breaks an entity invariant. */
export class ValidationError extends DomainError {}
