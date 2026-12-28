let read: (value: unknown) => object | undefined;

class Accepted {
  readonly #input: object;

  static {
    read = value =>
      typeof value === 'object' && value !== null && #input in value ? value.#input : undefined;
  }

  constructor(input: object) {
    this.#input = input;
  }
}
Object.freeze(Accepted);
Object.freeze(Accepted.prototype);

export type { Accepted };

export function judged(input: object) {
  return new Accepted(input);
}

export const inputOf = (value: unknown) => read(value);
