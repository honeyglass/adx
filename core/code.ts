import type { Root } from './files.ts';
import { isPath, isPlace, Issue, unplaced } from './issue.ts';
import type { Parts, Path } from './issue.ts';
import type { Action } from './answer.action.ts';
import { DECLARATION_FACTS } from './limits.ts';

export interface Code {
  at<At extends string>(path: At, message: string): Issue<At>;
  at<const At extends string>(
    path: readonly [At, ...(string | number)[]],
    message: string,
  ): Issue<At>;
  at(root: Root, message: string): Issue<never>;
  at(
    this: {
      readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
    },
    place: unknown,
  ): never;
  issue(message: string): Issue<never>;
  issue(this: {
    readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
  }): never;
}

type Facts = Readonly<{ code: string; action: Action; hint: string }>;

const made = new Map<Code, Facts>();

export function code(name: string, action: Action, hint: string): Code {
  const facts: Facts = { code: name, action, hint };
  const declared = new Declared(facts);
  made.set(declared, facts);
  return declared;
}

export const codesMade = (): readonly Code[] => [...made.keys()];

export function isCode(value: unknown): value is Code {
  const known: ReadonlyMap<unknown, Facts> = made;
  return known.has(value);
}

export function factsOf(declared: Code): Facts {
  const facts = made.get(declared);
  if (facts === undefined) throw new TypeError('factsOf reads only a code that code() made');
  return facts;
}

class Declared implements Code {
  readonly #facts: Facts;

  constructor(facts: Facts) {
    this.#facts = facts;
  }

  at<At extends string>(path: At, message: string): Issue<At>;
  at<const At extends string>(path: Path<At>, message: string): Issue<At>;
  at(root: Root, message: string): Issue<never>;
  at(
    this: {
      readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
    },
    place: unknown,
  ): never;
  at(path: string | Path<string> | Root, message?: unknown): Issue {
    if (typeof message !== 'string') return this.#unsaid();
    if (isPlace(path) === false) return unplaced(this.#facts.code);
    if (isPath(path)) return new Issue(this.#facts.code, path, this.#partsOf(message));
    if (typeof path === 'string')
      return new Issue(this.#facts.code, [path], this.#partsOf(message));
    return this.issue(message).at(path);
  }

  issue(message: string): Issue<never>;
  issue(this: {
    readonly 'an issue needs a message of its own: say what is wrong in this call, the hint of its code says what to do': never;
  }): never;
  issue(message?: unknown): Issue<never> {
    if (typeof message !== 'string') return this.#unsaid();
    return new Issue<never>(this.#facts.code, undefined, this.#partsOf(message));
  }

  #partsOf(message: string): Parts {
    const { action, hint } = this.#facts;
    return { action, message, hint };
  }

  // Answered, not thrown: a tool may raise an issue while its files load, where no call catches it.
  #unsaid() {
    const { action, hint } = DECLARATION_FACTS;
    const message = `the code ${this.#facts.code} raised an issue without a message`;
    return new Issue<never>(DECLARATION_FACTS.code, undefined, { action, message, hint });
  }
}
