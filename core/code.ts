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
 * @example const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');
 */
import type { Root } from './files.ts';
import { atRoot, Issue, partsOf } from './issue.ts';
import type { Parts, Path } from './issue.ts';
import type { Action } from './answer.action.ts';

export interface Code {
  at<P extends string>(path: P, message?: string): Issue<P>;
  at<const P extends string>(
    path: readonly [P, ...(string | number)[]],
    message?: string,
  ): Issue<P>;
  at(root: Root, message?: string): Issue<never>;
  issue(message?: string): Issue<never>;
}

/** The one registry of the process, which code() fills and nothing empties. */
const made: Code[] = [];

export function code(name: string, action: Action, hint: string): Code {
  const declared = new Declared(name, action, hint);
  made.push(declared);
  return declared;
}

export const codesMade = (): readonly Code[] => made;

/** A code is one that code() made: the one registry of the process knows each. */
export const isCode = (value: unknown): value is Code => made.some(declared => declared === value);

/** An issue without a message repeats the hint of its code, so one issue tells all three. */
export function factsOf(declared: Code) {
  const issue = declared.issue();
  const { action, hint } = partsOf(issue);
  return { code: issue.code, action, hint };
}

// A root is the one object `.at` takes that is no list.
const isPath = (path: string | Path<string> | Root): path is Path<string> => Array.isArray(path);

class Declared implements Code {
  readonly #name: string;
  readonly #action: Action;
  readonly #hint: string;

  constructor(name: string, action: Action, hint: string) {
    this.#name = name;
    this.#action = action;
    this.#hint = hint;
  }

  at<P extends string>(path: P, message?: string): Issue<P>;
  at<const P extends string>(path: Path<P>, message?: string): Issue<P>;
  at(root: Root, message?: string): Issue<never>;
  at(path: string | Path<string> | Root, message?: string): Issue {
    if (isPath(path)) return new Issue(this.#name, path, this.#partsOf(message));
    if (typeof path === 'string') return new Issue(this.#name, [path], this.#partsOf(message));
    return atRoot(this.issue(message), path);
  }

  issue(message?: string): Issue<never> {
    return new Issue<never>(this.#name, undefined, this.#partsOf(message));
  }

  // Without a message, the issue repeats the hint of its code.
  #partsOf(message = this.#hint): Parts {
    return { action: this.#action, message, hint: this.#hint };
  }
}
