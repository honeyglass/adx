/**
 * A next move: a step for the person, or a step to a command that the answer writes out later.
 *
 * Step: what every step has, what it does and, for a command, the command.
 * CommandStep, commandStep: a step to a command, with the fields it gives, requires, carries and
 * lists.
 * Target, TargetField, OptionType: what a step reads of the command it names, and an option's type.
 * StepOption, StepParts, partsOfStep: an option of adx a step gives, and what a step to a
 * command holds.
 *
 * A step is made before its command line can be known: the tool that lists the command, the
 * global fields of the call and the fields a refusal carries come from the call that answers it.
 * So a step keeps its parts in a table beside it, and the answer writes the line. The step then
 * has only the members an author reads, as an Issue has.
 *
 * @example const step = commandStep(runner, { lang: 'de' }).requires('style');
 */
export interface Step {
  readonly description: string;
  readonly command?: string;
}

/**
 * `L` names the fields the step can list: those with a source in the `values` of the command.
 * `N` names the fields `requires` takes. A field is listed or required, never both.
 */
export interface CommandStep<
  I,
  L extends string = never,
  N extends string = keyof I & string,
> extends Step {
  requires<K extends N = never>(...fields: K[]): CommandStep<I, Exclude<L, K>, N>;
  carry(...fields: (keyof I & string)[]): CommandStep<I, L, N>;
  lists<K extends L>(field: K): CommandStep<I, L, Exclude<N, K>>;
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

/** An option of adx, without its dashes, such as `replace`, or `page` with its cursor. */
export type StepOption = { option: string; value?: string };

/**
 * `given` holds the values the step gives; `fromCall` the values a step adx derives takes from the
 * call, which the answer lets into a global field only when the call takes it too; `options` are
 * options of adx the call gives, such as `replace`, written after the fields.
 */
export type StepParts = {
  description: string;
  target: Target;
  given: Readonly<Record<string, unknown>>;
  fromCall: Readonly<Record<string, unknown>>;
  required: readonly string[];
  carried: readonly string[];
  listed: string | undefined;
  options: readonly StepOption[];
};

const partsByStep = new WeakMap<Step, StepParts>();

/** Each method answers a new step, so a step a tool keeps, such as in a hint, never changes. */
class Planned<I, L extends string, N extends string> implements CommandStep<I, L, N> {
  readonly description: string;
  readonly #parts: StepParts;

  constructor(parts: StepParts) {
    this.description = parts.description;
    this.#parts = parts;
    partsByStep.set(this, parts);
  }

  requires<K extends N = never>(...fields: K[]): CommandStep<I, Exclude<L, K>, N> {
    return new Planned({ ...this.#parts, required: [...this.#parts.required, ...fields] });
  }

  carry(...fields: (keyof I & string)[]): CommandStep<I, L, N> {
    return new Planned({ ...this.#parts, carried: [...this.#parts.carried, ...fields] });
  }

  lists<K extends L>(field: K): CommandStep<I, L, Exclude<N, K>> {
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
export function commandStep<I, L extends string>(
  target: Target,
  given: Readonly<Record<string, unknown>>,
  parts: Partial<Pick<StepParts, 'options' | 'description' | 'fromCall'>> = {},
): CommandStep<I, L> {
  return new Planned({
    description: parts.description ?? target.description,
    target,
    given,
    fromCall: parts.fromCall ?? {},
    required: [],
    carried: [],
    listed: undefined,
    options: parts.options ?? [],
  });
}

/** @returns the parts of a step to a command, or undefined for any other step */
export const partsOfStep = (step: Step) => partsByStep.get(step);
