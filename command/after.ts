/**
 * Steps after a command or a code, given where the tool is put together, for a step that crosses
 * directories.
 *
 * After, after: the steps that follow one command or each command of a list, or every issue of
 * one code or of each code of a list.
 * followsOf: the commands or the codes an after follows, and its function, for the tool.
 * aftersMade: every after after() made in the process, in the order it made them.
 * stepsOfAfter: the steps its function answers, or the DECLARATION issue of one that answers no
 * list.
 *
 * Nothing is checked when after() is called: the call checks that the tool lists each command
 * and each after of its own, and the start each step after a code. Each after() registers its
 * after in the one registry of the process, as code() registers its code, so the call sees an
 * after that no `next` lists.
 *
 * @example tool({ ..., next: [after(whoami, () => [tickets.step()]), after(frozen, () => [envs.step()])] });
 */
import { declaration, factsOf, isCode } from '#core';
import type { Code, Issue, Step } from '#core';
import { runnerOf } from './command.ts';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';

declare const follows: unique symbol;

export interface After<GlobalInput extends Obj> {
  readonly [follows]: (global: GlobalInput) => GlobalInput;
}

/**
 * What an after follows: commands or codes, never both, and its function. The function as a
 * method, so the one of every typed after fits it without a cast. It answers unknown, since one
 * given where the types do not look may answer no list: stepsOfAfter reads it.
 */
type Follows = {
  commands: readonly object[];
  /** The names of the codes, the one every issue of a code carries. */
  codes: readonly string[];
  next(result: unknown, input: unknown): unknown;
};

const followed = new WeakMap<object, Follows>();

/**
 * @returns the commands or the codes and the function of an after, or undefined for any other
 * value
 */
export const followsOf = (value: object) => followed.get(value);

/** The one registry of the process, which after() fills and nothing empties. */
const made: object[] = [];

/** Every after after() made in the process, in the order it made them; nothing empties it. */
export const aftersMade = (): readonly object[] => made;

/**
 * The one check of what the function of an after answers, for the start and for the call: a
 * function given where the types do not look may answer one step alone. Each step of the list is
 * checked where it is written.
 *
 * @param follows - the commands or the codes of an after, and its function
 * @param tool - the name of the tool, which names a command the after follows
 * @param ran - the result and the input of the command it follows; nothing for a code
 * @returns the steps, or the DECLARATION issue of a function that answers no list
 */
export function stepsOfAfter(
  follows: Follows,
  tool: string,
  ran: { result: unknown; input: unknown } = { result: undefined, input: undefined },
): readonly Step[] | Issue {
  const steps = follows.next(ran.result, ran.input);
  if (Array.isArray(steps)) return steps;
  return declaration.issue(`${aboutOf(follows, tool)} answers no list of steps`);
}

// An after is named by the first code or command it follows, as each of its messages names it.
function aboutOf({ commands: [command], codes: [code] }: Follows, tool: string) {
  if (code !== undefined) return `the after for ${code}`;
  const words = command === undefined ? undefined : runnerOf(command)?.name;
  return words === undefined ? 'an after' : `an after for ${tool} ${words}`;
}

/**
 * Next steps for a command, given where the tool is put together. They follow the steps of the
 * command's own `next`. For a step to a command that the command's own directory does not import.
 */
export function after<Input extends Obj, Output, GlobalInput extends Obj, Use, Result>(
  command: Command<Input, Output, GlobalInput, Use, Result>,
  next: (result: Result, input: All<Input, GlobalInput, Use>) => Step[],
): After<GlobalInput>;
/** The same steps after each command of a list. `next` must fit every command of the list. */
export function after<const Followed extends readonly [AnyCommand, ...AnyCommand[]]>(
  commands: Followed,
  next: (result: RealOf<Followed[number]>, input: InputOf<Followed[number]>) => Step[],
): After<GlobalOf<Followed[number]>>;
/**
 * Next steps for every issue of a code, behind the issue's own. For a step to a command that the
 * directory which raises the code does not import. A code knows no global input, so its after
 * fits the tool of every global input.
 */
export function after(code: Code, next: () => Step[]): After<any>;
/** The same steps for every issue of each code of a list. */
export function after(codes: readonly [Code, ...Code[]], next: () => Step[]): After<any>;
export function after<GlobalInput extends Obj>(
  values: object | readonly object[],
  next: (result: never, input: never) => readonly Step[],
): After<GlobalInput> {
  const following = new Following<GlobalInput>();
  followed.set(following, { ...followedBy(Array.isArray(values) ? values : [values]), next });
  made.push(following);
  return following;
}

// A list mixes no code with a command: one value that is no code makes each a command, and the
// tool refuses each that it does not list.
function followedBy(values: readonly object[]) {
  if (values.every(isCode))
    return { commands: [], codes: values.map(declared => factsOf(declared).code) };
  return { commands: values, codes: [] };
}

class Following<GlobalInput extends Obj> implements After<GlobalInput> {
  declare readonly [follows]: (global: GlobalInput) => GlobalInput;
}
