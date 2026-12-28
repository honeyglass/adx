import { declaration, factsOf, isArray, isCode } from '#core';
import type { Code, Issue, Step } from '#core';
import { runnerOf } from './command.ts';
import type { AnyCommand, Command, GlobalOf, InputOf, RealOf } from './command.ts';
import type { All, Obj } from './types.ts';

declare const follows: unique symbol;

export interface After<GlobalInput extends Obj> {
  readonly [follows]: (global: GlobalInput) => GlobalInput;
}

export interface CodeAfter {
  readonly [follows]: (global: unknown) => never;
}

type Follows = {
  commands: readonly object[];
  codes: readonly string[];
  next(result: unknown, input: unknown): unknown;
};

const followed = new WeakMap<object, Follows>();

export const followsOf = (value: object) => followed.get(value);

const made: object[] = [];

export const aftersMade = (): readonly object[] => made;

export function stepsOfAfter(
  follows: Follows,
  tool: string,
  ran: { result: unknown; input: unknown } = { result: undefined, input: undefined },
): readonly unknown[] | Issue {
  const steps = follows.next(ran.result, ran.input);
  if (isArray(steps)) return steps;
  return declaration.issue(`${aboutOf(follows, tool)} answers no list of steps`);
}

function aboutOf({ commands: [command], codes: [code] }: Follows, tool: string) {
  if (code !== undefined) return `the after for ${code}`;
  const words = command === undefined ? undefined : runnerOf(command)?.name;
  return words === undefined ? 'an after' : `an after for ${tool} ${words}`;
}

export function after<Input extends Obj, Output, GlobalInput extends Obj, Use, Result>(
  command: Command<Input, Output, GlobalInput, Use, Result>,
  next: (result: Result, input: All<Input, GlobalInput, Use>) => Step[],
): After<GlobalInput>;
export function after<const Followed extends readonly [AnyCommand, ...AnyCommand[]]>(
  commands: Followed,
  next: (result: RealOf<Followed[number]>, input: InputOf<Followed[number]>) => Step[],
): After<GlobalOf<Followed[number]>>;
export function after(code: Code, next: () => Step[]): CodeAfter;
export function after(codes: readonly [Code, ...Code[]], next: () => Step[]): CodeAfter;
export function after<GlobalInput extends Obj>(
  values: object | readonly object[],
  next: (result: never, input: never) => readonly Step[],
): After<GlobalInput> {
  const following = new Following<GlobalInput>();
  followed.set(following, { ...followedBy(Array.isArray(values) ? values : [values]), next });
  made.push(following);
  return following;
}

function followedBy(values: readonly object[]) {
  if (values.every(isCode))
    return { commands: [], codes: values.map(declared => factsOf(declared).code) };
  return { commands: values, codes: [] };
}

class Following<GlobalInput extends Obj> implements After<GlobalInput> {
  declare readonly [follows]: (global: GlobalInput) => GlobalInput;
}
