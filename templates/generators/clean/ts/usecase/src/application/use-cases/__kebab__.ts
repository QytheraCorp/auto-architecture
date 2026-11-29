export interface __Name__Input {
  id: string;
}

export interface __Name__Output {
  id: string;
}

/** Inject the repositories this use case needs through the constructor. */
export class __Name__ {
  async execute(input: __Name__Input): Promise<__Name__Output> {
    // TODO: implement the business rule.
    return { id: input.id };
  }
}
