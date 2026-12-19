/**
 * A next move: a step for the person, or a step to a command, which the call that answers it
 * resolves.
 *
 * Step, isStep: what every step has, what it does, and whether a maker of this file made a value.
 * step: a step for the person, such as an upload by hand: it has a description and no command.
 * CommandStep, commandStep: a step to a command, with the fields it gives, requires, carries and
 * lists.
 * Target, TargetField, OptionType: what a step reads of the command it names, and an option's type.
 * callText: how a message names a command, by its call or, while no tool lists it, by what it does.
 * StepParts, partsOfStep: what a step to a command holds, the options of adx it gives as fields.
 * schemaStep, schemaNameOf: a step to adx's own command `schema`, and the name it shows.
 * callStep, wordsOfStep: a step to a call of adx's own, such as `hello --version`, and its words.
 * ResolvedStep: a step as an answer holds it, what it names and gives, in the form of no way.
 * staticStepAnswer: a static step, which needs no call, resolved as the answer holds it.
 * personStep: the step for the person, as every way writes it.
 * unmadeStepIssue: the DECLARATION issue of a value no maker of a step made.
 *
 * Only the makers of this file make a step, so the command a step names exists and its options
 * fit its fields. A step is made before its call can be known: the tool that lists the command,
 * the global fields of the call and the fields a refusal carries come from the call that answers
 * it. So a step keeps what it was made of in a table beside it, and the call resolves it. The step
 * then has only the members an author reads, as an Issue has. A step to `schema` keeps its name in
 * the table the same way, since only the call checks it against the tool. A static step, one for
 * the person or one to a call of adx's own, needs no call: core/ resolves it as it stands. core/
 * writes no step in the form of a way: each way writes a resolved step in its own form, such as
 * the line of the command line. A value the table does not know is a value no maker of a step
 * made, such as a step written by hand in a tool without types.
 *
 * @example const step = commandStep(runner, { lang: 'de' }).requires('style');
 */
import type { AdxFields } from './command.ts';
import { declaration } from './issues.ts';
import { UNKNOWN_STATE } from './limits.ts';
import { refusedWith } from './refused.ts';

declare const made: unique symbol;

/** A next move. Only command.step(), schema.step() and step() make one. */
export interface Step {
  readonly description: string;
  /** On the type only, so a step written by hand does not compile; no value has it. */
  readonly [made]: true;
}

/**
 * `Lists` names the fields the step can list: those with a source in the `values` of the command.
 * `Requires` names the fields `requires` takes. A field is listed or required, never both.
 */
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

/** The type of an option: no value, a string, a number read from its text, or --input only. */
export type OptionType = 'boolean' | 'string' | 'number' | 'json';

/**
 * One field of the command a step names. `option` is absent for a field of --input only;
 * `global` marks a field of the tool's global input.
 */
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
  /** The name of the tool and the words of the command, or undefined while no tool lists it. */
  readonly call: readonly string[] | undefined;
  fields(): readonly TargetField[];
  /**
   * The carried values a real call of the command would take together, as one call, beside the
   * fields that call would hold and the field it lists.
   */
  accepts(
    carried: Readonly<Record<string, unknown>>,
    beside: Readonly<Record<string, unknown>>,
    listed: string | undefined,
  ): Promise<Record<string, unknown>>;
}

/**
 * @param target - a command
 * @returns how a message names the command: its call, such as `hello greet`, or what it does while
 * no tool lists it, such as `the command that greets one person`
 */
export const callText = (target: Target) =>
  target.call === undefined ? `the command that ${target.description}` : target.call.join(' ');

/**
 * `given` holds the values the step gives; `fromCall` the values a step adx derives takes from the
 * call, which the answer lets into a global field only when the call takes it too; `options` are
 * the options of adx the step gives, each as the field a call takes, such as `replace: true`.
 */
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

// What a maker made a step of: the parts of a step to a command, the name of a step to `schema`,
// the words of a call of adx's own, or nothing beside the description, for a step for the person.
type Origin =
  | { kind: 'command'; parts: StepParts }
  | { kind: 'schema'; name: string }
  | { kind: 'call'; words: readonly string[] }
  | { kind: 'person' };

// The one table that knows every step a maker of this file made.
const originsByStep = new WeakMap<object, Origin>();

/** Each method answers a new step, so a step a tool keeps, such as in an after, never changes. */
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

/**
 * @param target - the command the step names
 * @param given - the fields the step gives, as a caller writes them
 * @param parts - the options of adx the step gives, such as replace; what it does, when it is
 * not what the command does, as a following page; and the values it takes from the call
 * @returns the step, which requires, carries and lists nothing yet
 */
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

/**
 * A step that holds only its description, and no parts of a command: one to `schema`, to a call of
 * adx's own, or for the person. The table holds what it was made of.
 */
class Described implements Step {
  readonly description: string;
  declare readonly [made]: true;

  constructor(description: string, origin: Origin) {
    this.description = description;
    originsByStep.set(this, origin);
  }
}

/** @returns whether a maker of this file made the value */
export const isStep = (value: unknown): value is Step =>
  typeof value === 'object' && value !== null && originsByStep.has(value);

const originOf = (step: Step) => originsByStep.get(step);

/** @returns the parts of a step to a command, or undefined for any other step */
export const partsOfStep = (step: Step) => {
  const origin = originOf(step);
  return origin?.kind === 'command' ? origin.parts : undefined;
};

/** A step for the person: it has a description and no command. */
export const step = (description: string): Step => new Described(description, { kind: 'person' });

/**
 * @param description - what the step does
 * @param name - a schema or a command by its words, '' for every command
 * @returns the step to `schema` with that name
 */
export const schemaStep = (description: string, name: string): Step =>
  new Described(description, { kind: 'schema', name });

/**
 * @returns the name a step to `schema` shows, '' for every command, undefined for any other step
 */
export const schemaNameOf = (step: Step) => {
  const origin = originOf(step);
  return origin?.kind === 'schema' ? origin.name : undefined;
};

/**
 * A step to a call of adx's own, by its words, the program first: `['hello', 'schema', 'greet']`.
 */
export const callStep = (description: string, words: readonly string[]): Step =>
  new Described(description, { kind: 'call', words: [...words] });

/** @returns the words of a step callStep made, or undefined for any other step */
export const wordsOfStep = (step: Step): readonly string[] | undefined => {
  const origin = originOf(step);
  return origin?.kind === 'call' ? origin.words : undefined;
};

/**
 * @param owner - what the step belongs to, such as a call, an issue or an after
 * @returns the DECLARATION issue of a value no maker of a step made
 */
export const unmadeStepIssue = (owner: string) =>
  declaration.issue(`a step of ${owner} was not made by command.step(), schema.step() or step()`);

/** A step as an answer holds it before a way wrote it: what it names and gives, in no form. */
export type ResolvedStep =
  | { readonly kind: 'person'; readonly description: string }
  | { readonly kind: 'call'; readonly description: string; readonly words: readonly string[] }
  | { readonly kind: 'schema'; readonly description: string; readonly name: string }
  | {
      readonly kind: 'command';
      readonly description: string;
      /** The name of the tool that lists the command, then the words of the command. */
      readonly call: readonly string[];
      /**
       * Each field the step gives a value, the global fields first, then in the order of the
       * schema.
       */
      readonly given: readonly { readonly field: TargetField; readonly value: unknown }[];
      /** Each root the call moved, by its option, as the call that answers holds them. */
      readonly directories: readonly { readonly option: string; readonly directory: string }[];
      /** The field whose values the step lists, in place of a run. */
      readonly listed?: TargetField;
      /** The options of adx the step gives, each as the field a call takes. */
      readonly options: Readonly<Partial<AdxFields>>;
      /** Each field the caller still gives. */
      readonly requires: readonly string[];
    };

// The DECLARATION issue of a step that only a call of the tool writes, where no call does.
const uncalledStepIssue = (description: string) =>
  declaration.issue(
    `a step names the command that ${description}, and only a call of the tool writes its line`,
  );

/**
 * @param step - a static step: one for the person, or one to a call of adx's own
 * @param owner - what the step belongs to, as the message of a value no maker of a step made names
 * it
 * @returns a step for the person or to a call of adx's own, as an answer holds it
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema`, which only a call
 * of the tool resolves, and for a value no maker of a step made
 */
export function staticStepAnswer(step: Step, owner: string): ResolvedStep {
  const origin = isStep(step) ? originOf(step) : undefined;
  if (origin === undefined) throw refusedWith([unmadeStepIssue(owner)], UNKNOWN_STATE);
  if (origin.kind === 'command' || origin.kind === 'schema') {
    throw refusedWith([uncalledStepIssue(step.description)], UNKNOWN_STATE);
  }
  if (origin.kind === 'person') return { kind: 'person', description: step.description };
  return { kind: 'call', description: step.description, words: origin.words };
}

/**
 * Where no tool answers, such as for invoke of a command no tool lists, a step for the person is
 * the only one a way can write.
 *
 * @param step - a resolved step
 * @returns the step for the person as every way writes it
 * @throws a bug refusal, DECLARATION, for any other step: only a call of the tool writes it
 */
export function personStep(step: ResolvedStep): { description: string } {
  if (step.kind === 'person') return { description: step.description };
  throw refusedWith([uncalledStepIssue(step.description)], UNKNOWN_STATE);
}
