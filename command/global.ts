import { Makers } from './kinds.ts';
import type { Kinds } from './kinds.ts';
import type { Existing, Source, Unmixed } from '#core';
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

export function global<GlobalInput extends Obj>(spec: {
  input: GlobalInput & Free<GlobalInput, Always | keyof AdxFields> & Unmixed<GlobalInput>;
  example: Given<GlobalInput>;
  values?: { [Key in Field<GlobalInput>]?: Source<In<GlobalInput>> | Existing<In<GlobalInput>> };
}): Global<GlobalInput> {
  return new Shares<GlobalInput>(spec.input, spec.values ?? {}, spec.example);
}
