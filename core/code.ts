/**
 * A code a tool declares once, with its action and hint, and raises as issues.
 *
 * Code, code: the declared code, and the function that declares it.
 * factsOf: the name, action and hint of a code, as `schema` lists them.
 * codesMade, isCode: every code code() made in the process, in the order it made them, and
 * whether code() made a value.
 *
 * Nothing is checked when code() is called: a tool declares its codes when its files load. Each
 * code() also registers its code in the one registry of the process, so `schema` lists codes a
 * tool never raised. A code is a value of the tool's files and knows no tool, so a test with two
 * tools in one process lists the codes of both in each.
 *
 * Each issue says what is wrong in its call, and the hint of its code what to do, so a raise
 * without a message does not compile. A tool without types still gets one through: the issue it
 * raises is a DECLARATION bug in place of its own, and nothing throws, since a tool may raise one
 * while its files load. So does an issue it places at no field, path or root.
 *
 * @example const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');
 */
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

/** The name, action and hint of a code, which no reader changes. */
type Facts = Readonly<{ code: string; action: Action; hint: string }>;

/**
 * The one registry of the process, which code() fills and nothing empties: each code, in the
 * order code() made them, with the facts it holds itself.
 */
const made = new Map<Code, Facts>();

export function code(name: string, action: Action, hint: string): Code {
  const facts: Facts = { code: name, action, hint };
  const declared = new Declared(facts);
  made.set(declared, facts);
  return declared;
}

export const codesMade = (): readonly Code[] => [...made.keys()];

/** A code is one that code() made: the one registry of the process knows each. */
export function isCode(value: unknown): value is Code {
  const known: ReadonlyMap<unknown, Facts> = made;
  return known.has(value);
}

/**
 * Only code() makes a code, and every caller passes one it made, so a value the table lacks is a
 * bug of adx: it throws, and the one $try of the call answers it as a bug.
 *
 * @throws a TypeError for a value code() did not make
 */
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

  // The DECLARATION of core/issues.ts, which code.ts cannot import: issues.ts calls code() as it
  // loads. It stands at no place, even for at(place): it speaks of the tool's declaration, not of
  // the input.
  #unsaid() {
    const { action, hint } = DECLARATION_FACTS;
    const message = `the code ${this.#facts.code} raised an issue without a message`;
    return new Issue<never>(DECLARATION_FACTS.code, undefined, { action, message, hint });
  }
}
