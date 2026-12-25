import type { AdxFields } from './command.ts';
import { declaration, internalError } from './issues.ts';
import { UNKNOWN_STATE } from './limits.ts';
import { refusedWith } from './refused.ts';

declare const made: unique symbol;

export interface Step {
  readonly description: string;
  readonly [made]: true;
}

export interface CommandStep<
  Fields,
  Lists extends string = never,
  Requires extends string = keyof Fields & string,
> extends Step {
  requires<Field extends Requires = never>(
    ...fields: Field[]
  ): CommandStep<Fields, Exclude<Lists, Field>, Requires>;
  carry(...fields: (keyof Fields & string)[]): CommandStep<Fields, Lists, Requires>;
  lists<Field extends Lists>(field: Field): CommandStep<Fields, Lists, Exclude<Requires, Field>>;
}

export type OptionType = 'boolean' | 'string' | 'number' | 'json';

export type TargetField = {
  field: string;
  option?: string;
  type: OptionType;
  repeats: boolean;
  required: boolean;
  global: boolean;
};

export interface Target {
  readonly description: string;
  readonly call: readonly string[] | undefined;
  fields(): readonly TargetField[];
  accepts(
    carried: Readonly<Record<string, unknown>>,
    beside: Readonly<Record<string, unknown>>,
    listed: string | undefined,
  ): Promise<Record<string, unknown>>;
}

export const callText = (target: Target) =>
  target.call === undefined ? `the command that ${target.description}` : target.call.join(' ');

export type StepParts = {
  description: string;
  target: Target;
  given: Readonly<Record<string, unknown>>;
  fromCall: Readonly<Record<string, unknown>>;
  required: readonly string[];
  carried: readonly string[];
  listed: string | undefined;
  options: Readonly<Partial<AdxFields>>;
};

type Origin =
  | { kind: 'command'; parts: StepParts }
  | { kind: 'schema'; name: string; known: boolean }
  | { kind: 'call'; words: readonly string[] }
  | { kind: 'fields'; call: readonly string[]; listed: TargetField }
  | { kind: 'person' };

const originsByStep = new WeakMap<object, Origin>();

// Each method answers a new step, so a step a tool keeps, such as in an after, never changes.
class Planned<Fields, Lists extends string, Requires extends string> implements CommandStep<
  Fields,
  Lists,
  Requires
> {
  readonly description: string;
  declare readonly [made]: true;
  readonly #parts: StepParts;

  constructor(parts: StepParts) {
    this.description = parts.description;
    this.#parts = parts;
    originsByStep.set(this, { kind: 'command', parts });
  }

  requires<Field extends Requires = never>(
    ...fields: Field[]
  ): CommandStep<Fields, Exclude<Lists, Field>, Requires> {
    return new Planned({ ...this.#parts, required: [...this.#parts.required, ...fields] });
  }

  carry(...fields: (keyof Fields & string)[]): CommandStep<Fields, Lists, Requires> {
    return new Planned({ ...this.#parts, carried: [...this.#parts.carried, ...fields] });
  }

  lists<Field extends Lists>(field: Field): CommandStep<Fields, Lists, Exclude<Requires, Field>> {
    return new Planned({ ...this.#parts, listed: field });
  }
}

export function commandStep<Fields, Lists extends string>(
  target: Target,
  given: Readonly<Record<string, unknown>>,
  parts: Partial<Pick<StepParts, 'options' | 'description' | 'fromCall'>> = {},
): CommandStep<Fields, Lists> {
  return new Planned({
    description: parts.description ?? target.description,
    target,
    given,
    fromCall: parts.fromCall ?? {},
    required: [],
    carried: [],
    listed: undefined,
    options: parts.options ?? {},
  });
}

class Described implements Step {
  readonly description: string;
  declare readonly [made]: true;

  constructor(description: string, origin: Origin) {
    this.description = description;
    originsByStep.set(this, origin);
  }
}

export const isStep = (value: unknown): value is Step =>
  typeof value === 'object' && value !== null && originsByStep.has(value);

const originOf = (step: Step) => originsByStep.get(step);

export const partsOfStep = (step: Step) => {
  const origin = originOf(step);
  return origin?.kind === 'command' ? origin.parts : undefined;
};

export const step = (description: string): Step => new Described(description, { kind: 'person' });

export const schemaStep = (description: string, name: string): Step =>
  new Described(description, { kind: 'schema', name, known: false });

export const knownSchemaStep = (description: string, name: string): Step =>
  new Described(description, { kind: 'schema', name, known: true });

export const schemaNameOf = (step: Step) => {
  const origin = originOf(step);
  return origin?.kind === 'schema' && origin.known === false ? origin.name : undefined;
};

export const callStep = (description: string, words: readonly string[]): Step =>
  new Described(description, { kind: 'call', words: [...words] });

export const wordsOfStep = (step: Step): readonly string[] | undefined => {
  const origin = originOf(step);
  return origin?.kind === 'call' ? origin.words : undefined;
};

export const fieldsStep = (
  description: string,
  call: readonly string[],
  listed: TargetField,
): Step => new Described(description, { kind: 'fields', call: [...call], listed });

export const unmadeStepIssue = (owner: string) =>
  declaration.issue(`a step of ${owner} was not made by command.step(), schema.step() or step()`);

export type ResolvedStep =
  | { readonly kind: 'person'; readonly description: string }
  | { readonly kind: 'call'; readonly description: string; readonly words: readonly string[] }
  | { readonly kind: 'schema'; readonly description: string; readonly name: string }
  | {
      readonly kind: 'command';
      readonly description: string;
      readonly call: readonly string[];
      readonly given: readonly { readonly field: TargetField; readonly value: unknown }[];
      readonly directories: readonly { readonly option: string; readonly directory: string }[];
      readonly listed?: TargetField;
      readonly options: Readonly<Partial<AdxFields>>;
      readonly requires: readonly string[];
    };

const uncalledStepIssue = (description: string) =>
  declaration.issue(
    `a step names the command that ${description}, and only a call of the tool writes its line`,
  );

export function staticStepAnswer(step: Step, owner: string): ResolvedStep {
  const origin = isStep(step) ? originOf(step) : undefined;
  if (origin === undefined) throw refusedWith([unmadeStepIssue(owner)], UNKNOWN_STATE);
  const { description } = step;
  switch (origin.kind) {
    case 'person':
      return { kind: 'person', description };
    case 'call':
      return { kind: 'call', description, words: origin.words };
    case 'schema':
      if (origin.known) return { kind: 'schema', description, name: origin.name };
      throw refusedWith([uncalledStepIssue(description)], UNKNOWN_STATE);
    case 'fields':
      return {
        kind: 'command',
        description,
        call: origin.call,
        given: [],
        directories: [],
        listed: origin.listed,
        options: {},
        requires: [],
      };
    case 'command':
      throw refusedWith([uncalledStepIssue(description)], UNKNOWN_STATE);
  }
}

export function personStep(step: ResolvedStep): { description: string } {
  if (step.kind === 'person') return { description: step.description };
  const message = `a step names the command that ${step.description}, and no way writes it where no tool answers`;
  throw refusedWith([internalError.issue(message)], UNKNOWN_STATE);
}
