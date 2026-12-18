/**
 * The input every command of a tool shares, such as `--project`.
 *
 * Global, global: the shared input, and the three kinds with it typed into every handler and
 * its sources known to every command.
 * Shares: the value global() makes.
 *
 * With global() the input is declared before the commands, so a command knows its type without
 * importing the tool; the tool takes the same value as its `global`.
 *
 * @example const { read } = global({ input: z.object({ project: id() }), example: { project: 'web' } });
 */
import { Makers } from './kinds.ts';
import type { Kinds } from './kinds.ts';
import type { Existing, Source } from '#core';
import type { AdxFields, Always, Field, Free, Given, In, Obj, Shared } from './types.ts';

export interface Global<GlobalInput extends Obj> extends Kinds<GlobalInput> {
  readonly input: GlobalInput;
}

export class Shares<GlobalInput extends Obj>
  extends Makers<GlobalInput>
  implements Global<GlobalInput>
{
  readonly input: GlobalInput;

  constructor(input: GlobalInput, values: Shared['values'], example: Shared['example']) {
    super({ input, values, example });
    this.input = input;
  }
}

/** A global field goes to every kind of command, so it takes no name of an option of any kind. */
export function global<GlobalInput extends Obj>(spec: {
  input: GlobalInput & Free<GlobalInput, Always | keyof AdxFields>;
  example: Given<GlobalInput>;
  /**
   * Every source but `keyOf` and `detailOf`: a list is made before the global input, so no tool
   * with one lists it.
   */
  values?: { [Key in Field<GlobalInput>]?: Source<In<GlobalInput>> | Existing<In<GlobalInput>> };
}): Global<GlobalInput> {
  return new Shares<GlobalInput>(spec.input, spec.values ?? {}, spec.example);
}
