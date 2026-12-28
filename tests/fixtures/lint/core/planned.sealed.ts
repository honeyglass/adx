const key: unique symbol = Symbol('made here');

let read: (value: unknown) => string | undefined;

class Planned {
  readonly #description: string;

  constructor(given: typeof key, description: string) {
    if (given !== key) throw new Error('only core/planned.sealed.ts makes a Planned');
    this.#description = description;
  }

  get description() {
    return this.#description;
  }

  again() {
    return new Planned(key, this.#description);
  }

  static {
    read = value =>
      typeof value === 'object' && value !== null && #description in value
        ? value.#description
        : undefined;
  }
}
Object.freeze(Planned);
Object.freeze(Planned.prototype);

export type { Planned };

export const planned = (description: string) => new Planned(key, description);

export const isPlanned = (value: unknown): value is Planned => read(value) !== undefined;

export const descriptionOf = (value: unknown) => read(value);
