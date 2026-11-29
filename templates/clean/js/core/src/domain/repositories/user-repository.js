/**
 * Port: the domain only knows this contract, never the database.
 * Concrete repositories must extend this class and implement every method.
 */
export class UserRepository {
  /** @param {import("../entities/user.js").User} _user @returns {Promise<void>} */
  async save(_user) {
    throw new Error("Not implemented");
  }

  /** @param {string} _id @returns {Promise<import("../entities/user.js").User | null>} */
  async findById(_id) {
    throw new Error("Not implemented");
  }

  /** @param {string} _email @returns {Promise<import("../entities/user.js").User | null>} */
  async findByEmail(_email) {
    throw new Error("Not implemented");
  }

  /** @returns {Promise<import("../entities/user.js").User[]>} */
  async findAll() {
    throw new Error("Not implemented");
  }
}
