/** Inject the repositories this use case needs through the constructor. */
export class __Name__ {
  /**
   * @param {{ id: string }} input
   * @returns {Promise<{ id: string }>}
   */
  async execute(input) {
    // TODO: implement the business rule.
    return { id: input.id };
  }
}
