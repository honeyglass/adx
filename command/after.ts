/**
 * Steps after a command or a code, given where the tool is put together, for a step that crosses
 * directories.
 *
 * After, after: the steps that follow one command or each command of a list, or every issue of
 * one code or of each code of a list.
 * followsOf: the commands or the codes an after follows, and its function, for the tool.
 *
 * Nothing is checked when after() is called: the call checks that the tool lists each command,
 * and the start each step after a code.
 *
 * @example tool({ ..., next: [after(whoami, () => [tickets.step()]), after(frozen, () => [envs.step()])] });
 */
import { codesMade, factsOf } from '#core';
import type { Code, Step } from '#core';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';

declare const follows: unique symbol;

export interface After<G extends Obj> {
  readonly [follows]: (global: G) => G;
}

/**
 * What an after follows: commands or codes, never both, and its function. The function as a
 * method, so the one of every typed after fits it without a cast.
 */
type Follows = {
  commands: readonly object[];
  /** The names of the codes, the one every issue of a code carries. */
  codes: readonly string[];
  next(result: unknown, input: unknown): readonly Step[];
};

const followed = new WeakMap<object, Follows>();

/** @returns the commands or the codes and the function of an after, or undefined for any other value */
export const followsOf = (value: object) => followed.get(value);

/**
 * Next steps for a command, given where the tool is put together. They follow the steps of the
 * command's own `next`. For a step to a command that the command's own directory does not import.
 */
export function after<I extends Obj, O, G extends Obj, U, R>(
  command: Command<I, O, G, U, R>,
  next: (result: R, input: All<I, G, U>) => Step[],
): After<G>;
/** The same steps after each command of a list. `next` must fit every command of the list. */
export function after<const C extends readonly [AnyCommand, ...AnyCommand[]]>(
  commands: C,
  next: (result: RealOf<C[number]>, input: InputOf<C[number]>) => Step[],
): After<GlobalOf<C[number]>>;
/**
 * Next steps for every issue of a code, behind the issue's own. For a step to a command that the
 * directory which raises the code does not import. A code knows no global input, so its after
 * fits the tool of every global input.
 */
export function after(code: Code, next: () => Step[]): After<any>;
/** The same steps for every issue of each code of a list. */
export function after(codes: readonly [Code, ...Code[]], next: () => Step[]): After<any>;
export function after<G extends Obj>(
  values: object | readonly object[],
  next: (result: never, input: never) => readonly Step[],
): After<G> {
  const made = new Following<G>();
  followed.set(made, { ...followedBy(Array.isArray(values) ? values : [values]), next });
  return made;
}

// A list mixes no code with a command: one value that is no code makes each a command, and the
// tool refuses each that it does not list.
function followedBy(values: readonly object[]) {
  if (values.every(isCode)) return { commands: [], codes: values.map(made => factsOf(made).code) };
  return { commands: values, codes: [] };
}

const isCode = (value: object): value is Code => codesMade().some(made => made === value);

class Following<G extends Obj> implements After<G> {
  declare readonly [follows]: (global: G) => G;
}
