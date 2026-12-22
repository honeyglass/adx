/**
 * What runs one command: its options, its layers of checks, and its handler.
 *
 * Kind, Run, Ready: the three kinds, what a run is asked for, and a call ready for its handler.
 * Place, Through: where a tool lists a command, and how that tool answers an invoke of it, each
 * step written by the writer of the way.
 * SHARED_OPTIONS: the options adx gives some command, and to which, for `schema`.
 * Runner: read, a call from its tokens; ready, a call from an input that holds the options of
 * adx as fields; answered, its handler run, or the values of an option given alone; through, for
 * invoke; what a step and the sources read of the command; what `schema` shows of it, the
 * schema of its answer included; the text of --help; and the input as a step carries it.
 *
 * adx checks in layers: the arguments, then the schema, then each path of a file against the
 * disk, then each value against its list, then the handler, then its result against the schema
 * the command declares for it, before any part of adx reads the result. Each layer collects all
 * its issues, and a later layer runs only when the earlier ones passed. From the schema on, a
 * refusal is thrown, as one the handler throws, so the tool answers them alike, with the
 * commands that help.
 *
 * @example const read = await runnerOf(greet)?.read(tokens, [], stdin);
 */
import { $try, RefusalError, trySync$ } from '@honeyglass/utils/ts';
import {
  answerSchema,
  callText,
  checkedBy,
  declaration,
  factsOf,
  fieldsStep,
  isRecord,
  issueAnswer,
  knownSchemaStep,
  NOTHING_CHANGED,
  movable,
  notInList,
  Refused,
  refuse,
  refusedWith,
  schemaPlaceOf,
  shownPathOf,
  successAnswer,
  UNKNOWN_STATE,
  UNSEEN_STATE,
  withNext,
  withValues,
  withVerify,
  writtenAnswer,
} from '#core';
import type {
  Act,
  Answer,
  Declared,
  Issue,
  Known,
  ResolvedStep,
  RootOption,
  Samples,
  Schema,
  Sourced,
  Sources,
  Stdin,
  Step,
  TargetField,
  Token,
  Writer,
} from '#core';
import { refused } from './answered.ts';
import type { Answered } from './answered.ts';
import { argumentsOf, optionName } from './argv.ts';
import type { Option, Read } from './argv.ts';
import { oneLine } from './escape.ts';
import { itemsOf, namesIn, namesOf, picked, pickedItems } from './runner.fields.ts';
import { helpFacts, helpText } from './runner.help.ts';
import type { AdxOption, Help } from './runner.help.ts';
import {
  acceptsValue,
  answerFieldsOf,
  enumValuesOf,
  fieldsOf,
  inputOf,
  knownOf,
  listingOf,
  optionsIn,
  parsedBy,
  resultOf,
  sharedWithGlobal,
} from './runner.schema.ts';
import type { FieldOf } from './runner.schema.ts';
import { jsonInput } from './runner.json.ts';
import { PAGE_SIZE, RUN_OPTIONS, MISSING_SCHEMAS } from './limits.ts';
import { listedAnswer } from './listed.ts';
import type { Obj, Shared, Spec } from './types.ts';
import { unknownOption } from './issues.ts';

export type Kind = 'read' | 'list' | 'effect';

/**
 * `fields` holds the names --fields gave, if any; `lists` the field whose option came alone;
 * `cursor` the cursor --cursor gave; `replace` whether the call said --replace; `directories` the
 * directory each root option gave, by the name of its root.
 */
export type Run = {
  dryRun: boolean;
  fields: readonly string[] | undefined;
  lists: string | undefined;
  cursor: string | undefined;
  replace: boolean;
  directories: Readonly<Record<string, string>>;
};

/** The input of a call as its options and --input gave it, and what the run is asked for. */
export type Ready = { input: unknown; run: Run };

/**
 * The tool answers an invoke of its command as a call of the tool: its setup checked first, then
 * the fields of adx read from the input, with the steps after it, and with the steps of each after
 * for the codes of its issues, each step written by `write`. It rejects with a refusal of the
 * samples, such as a seed that names no root, and invoke answers it.
 */
export type Through = <Next>(call: {
  runner: Runner;
  input: unknown;
  samples: Samples;
  write: (step: ResolvedStep) => Next | undefined;
}) => Promise<{ answer: Answer<unknown, Next>; err: string }>;

/**
 * `tool` is the name of the tool, `words` the words of the command in its table, `sources` the
 * port through which the command asks the sources of its fields, `roots` the tool's roots, and
 * `act` the send its `apply` gets.
 */
export type Place = {
  tool: string;
  words: string;
  through: Through;
  sources: Sources;
  roots: readonly RootOption[];
  act: Act;
};

/** What decides whether a command takes an option of adx: its kind and `replace`. */
type Taker = { kind: Kind; replace: Spec['replace'] };

/**
 * Each option adx gives some command, in words for `schema`, and in a check for the command; a
 * root option comes on top, by the tool's roots. A field takes the name of none that is
 * `everywhere`, on any command, and of none the command is given.
 */
const SHARED: readonly (AdxOption & {
  for: string;
  given: (taker: Taker) => boolean;
  everywhere: boolean;
})[] = [
  {
    option: '--input',
    type: 'json',
    description: 'the whole input as one JSON object',
    for: 'every command',
    given: () => true,
    everywhere: true,
  },
  {
    option: '--output',
    type: 'string',
    description: 'the form of the output, text or json, in place of the one stdout picks',
    for: 'every command',
    given: () => true,
    everywhere: true,
  },
  {
    option: '--help',
    type: 'boolean',
    description: 'shows what the command takes',
    for: 'every command',
    given: () => true,
    everywhere: true,
  },
  {
    option: '--dry-run',
    type: 'boolean',
    description: 'runs plan only and changes nothing',
    for: 'every effect',
    given: ({ kind }) => kind === 'effect',
    everywhere: true,
  },
  {
    option: '--replace',
    type: 'boolean',
    description: 'lets a write replace a file that holds other bytes, or a link',
    for: 'every effect without replace: false or always',
    given: ({ kind, replace }) => kind === 'effect' && replace === undefined,
    everywhere: true,
  },
  {
    option: '--cursor',
    type: 'string',
    valueName: 'cursor',
    description: 'the nextCursor of the previous answer',
    for: 'every list',
    given: ({ kind }) => kind === 'list',
    everywhere: false,
  },
  {
    option: '--fields',
    type: 'string',
    description: 'the fields of the output, each whole; alone, it lists them',
    for: 'every list and every read',
    given: ({ kind }) => kind !== 'effect',
    everywhere: false,
  },
];

/** The options adx gives some command, and the commands each goes to, as `schema` lists them. */
export const SHARED_OPTIONS = SHARED.map(({ option, type, description, for: to }) => ({
  option,
  type,
  description,
  for: to,
}));

/** Every option adx gives some command, so no root option may take its name. */
export const ADX_OPTIONS = SHARED.map(({ option }) => option.slice(2));

/** The code a value outside its list is refused with, by its name. */
const NOT_IN_LIST = factsOf(notInList).code;

export class Runner implements Sourced {
  readonly kind: Kind;
  readonly spec: Spec;
  readonly input: Obj;
  /** Every place a tool lists the command; more than one is a DECLARATION error. */
  readonly places: Place[] = [];
  readonly #global: Shared | undefined;

  constructor(kind: Kind, spec: Spec, global: Shared | undefined) {
    this.kind = kind;
    this.spec = spec;
    this.#global = global;
    this.input = inputOf(spec, global?.input);
  }

  get name() {
    return this.places[0]?.words ?? '';
  }

  get description() {
    return this.spec.description;
  }

  /** The top fields of the input, the global ones among them: the places a file may stand at. */
  fieldNames() {
    return fieldsOf(this.input).map(({ field }) => field);
  }

  get call(): readonly [string, ...string[]] | undefined {
    const place = this.places[0];
    return place === undefined ? undefined : [place.tool, ...place.words.split(' ')];
  }

  /** @returns each field of the input with its option, the global fields marked */
  fields(): TargetField[] {
    return fieldsOf(this.input).map(({ field, type, repeats, required }) => ({
      field,
      ...(type === 'json' ? {} : { option: optionName(field) }),
      type,
      repeats,
      required,
      global: this.#takesGlobal(field),
    }));
  }

  /**
   * The command's own `values` win, then those of the global input for a global field it takes;
   * an enum is a source of its own values.
   *
   * @returns the source of the field, or undefined for a field without one
   */
  sourceOf(field: string): Declared | undefined {
    const declared = this.#declaredSourceOf(field);
    if (declared !== undefined) return declared;
    const values = this.enumValuesOf(field);
    return values === undefined ? undefined : () => values;
  }

  // The source in `values` of the command, else in `values` of the global input.
  #declaredSourceOf(field: string) {
    const own = valueIn(this.spec.values, field);
    if (own !== undefined) return own;
    return this.#takesGlobal(field) ? valueIn(this.#global?.values, field) : undefined;
  }

  /**
   * A source in `values` may list fewer values than the enum of its field, and an issue names none
   * of the values that source leaves out.
   *
   * @returns the values of an enum field, or undefined for another and for one with such a source
   */
  enumValuesOf(field: string) {
    return this.#declaredSourceOf(field) === undefined
      ? enumValuesOf(this.input, field)
      : undefined;
  }

  /**
   * The one place that decides the values a step carries: each passes the schema of its field,
   * and the sources take them together, as one call. A command no tool lists has no sources to
   * ask, so every value stays out.
   *
   * @param carried - the values of the call for the fields the step carries
   * @param beside - the other fields a real call of the step would hold
   * @param listed - the field the step lists, whose source gets the values too
   * @returns the carried values a real call of the command would take
   */
  async accepts(
    carried: Readonly<Record<string, unknown>>,
    beside: Readonly<Record<string, unknown>>,
    listed: string | undefined,
  ) {
    const fitting = Object.fromEntries(
      Object.entries(carried).filter(([field, value]) => acceptsValue(this.input, field, value)),
    );
    const others = Object.fromEntries(
      Object.entries(beside).filter(([field]) => Object.hasOwn(fitting, field) === false),
    );
    const known = (given: Readonly<Record<string, unknown>>) => ({
      given,
      checked: knownOf(this.input, given).data,
    });
    return (await this.#sources()?.accepts(this, known(fitting), known(others), listed)) ?? {};
  }

  /**
   * A step carries a path as adx shows it, cleaned and relative to its root, so
   * `./internal/billing/` rides along as `internal/billing`; a field that fails its schema stays
   * as given.
   *
   * @param given - the input of the call as its caller gave it
   * @returns the same input, each path field, or list of paths, as adx shows it
   */
  shown(given: Readonly<Record<string, unknown>>): Record<string, unknown> {
    const { data } = knownOf(this.input, given);
    return Object.fromEntries(
      Object.entries(given).map(([field, value]) => [field, shownPath(data[field], value)]),
    );
  }

  /**
   * @param tokens - the tokens of the call after the command words
   * @param before - the issues of the tokens before the command words
   * @param stdin - what the call reads from stdin, read only for `--input -` and never for --help
   * @returns the answer when the call ends before its handler, `help` for --help in a call without
   * a mistake, which the tool answers, else the call ready for it
   */
  async read(
    tokens: readonly Token[],
    before: readonly Issue[],
    stdin: Stdin,
  ): Promise<Answered | Ready | { help: true }> {
    const fields = fieldsOf(this.input);
    const listable = this.#listable(fields);
    // the options of adx alone: an effect may have an input field fields
    const cuts = this.#adxOptions().some(({ option }) => option === '--fields');
    const read = argumentsOf(tokens, this.#optionsOf(fields), {
      command: this.name,
      listable: new Set([...(cuts ? ['fields'] : []), ...listable.keys()]),
    });
    const json =
      typeof read.adx.input === 'string'
        ? await jsonInput(read.given, read.adx.input, read.adx.help === true ? undefined : stdin)
        : { input: read.given, issues: [] };
    const [first, ...rest] = this.#shown([...before, ...read.issues, ...json.issues]);
    if (first !== undefined) return refused([first, ...rest]);
    if (read.adx.help === true) return { help: true };
    const run = this.#runOf(read);
    const [beside, ...others] = this.#shown(besideListed(read));
    if (beside !== undefined) return refused([beside, ...others]);
    const lists = read.listed === undefined ? undefined : listable.get(read.listed);
    if (lists !== undefined) return { input: json.input, run: { ...run, lists } };
    if (cuts) return this.#withFields(json.input, read, run);
    return { input: json.input, run };
  }

  /**
   * A field of adx is one the command takes as an option: any other stays in the input, where
   * the command's schema refuses it, and the command's own field of that name reaches its
   * handler. Without a command line nothing is given alone, so the call lists no values.
   *
   * @param given - the input of the call, with the options of adx as fields
   * @returns the refusal of a wrong field of adx, else the call ready for its handler
   */
  ready(given: unknown): Answered | Ready {
    const options = this.#adxOptions().map(({ option }) => option.slice(2));
    const roots = movable(this.#roots()).map(({ name }) => name);
    const read = optionsIn(given, { options, roots });
    const [wrong, ...more] = this.#shown(read.issues);
    if (wrong !== undefined) return refused([wrong, ...more]);
    const run = {
      dryRun: read.options.dryRun ?? false,
      fields: undefined,
      lists: undefined,
      cursor: read.options.cursor,
      replace: read.options.replace ?? false,
      directories: read.directories,
    };
    if (read.options.fields === undefined) return { input: read.input, run };
    const lists = this.#fieldsStep();
    const named = namesOf(read.options.fields, this.#answerFields(), { command: this.name, lists });
    const [unknown, ...others] = this.#shown(named.issues);
    if (unknown !== undefined) return refused([unknown, ...others]);
    return { input: read.input, run: { ...run, fields: named.names } };
  }

  /**
   * invoke answers as the tool that lists the command, and as the command alone before one does;
   * both read the fields of adx from the input, and write each step with the writer of invoke.
   *
   * @param input - the input of the call, with the options of adx as fields
   * @param samples - the variables, the seed and the mocks of the test that invokes the command
   * @param write - the writer of the way: one resolved step in its form, or undefined to leave it
   * out
   * @returns the answer, and what stderr gets
   * @throws a refusal of the samples, such as a seed that names no root, as the tool that lists
   * the command; a refusal and a bug, for the command alone; invoke answers each
   */
  async through<Next>(
    input: unknown,
    samples: Samples,
    write: (step: ResolvedStep) => Next | undefined,
  ): Promise<{ answer: Answer<unknown, Next>; err: string }> {
    const place = this.places[0];
    if (place !== undefined) return place.through({ runner: this, input, samples, write });
    const read = this.ready(input);
    const answered = 'answer' in read ? read : await this.answered(read.input, read.run, undefined);
    return writtenAnswer(answered, write);
  }

  /**
   * The answer of the handler, once the schema, the paths and the lists passed.
   *
   * A list answers its outline, the key first, or the fields --fields names, of each item of its
   * page (rule 16). What `next`, `after` and the text of a list read is the whole page.
   *
   * The sources come from the tool that lists the command, so a command no tool lists checks no
   * value against a list. An INVALID_INPUT issue with a schema place gets its command from the
   * tool, which knows the schemas it may lie in.
   *
   * @param value - the input of the call, from its options and --input, or from invoke
   * @param run - whether it is a dry run, the fields the answer keeps, and a field to list
   * @param writer - the writes of the call, which a tool gives; none for a command no tool lists
   * @returns the answer, or the values of the field to list; a refusal of the schema, of a path,
   * of a list or of the handler, and a bug, are thrown
   */
  async answered(value: unknown, run: Run, writer: Writer | undefined): Promise<Answered> {
    const given = isRecord(value) ? value : {};
    const sources = this.#sources();
    if (run.lists !== undefined && sources !== undefined) {
      return this.#listed(run.lists, given, sources);
    }
    const parsed = parsedBy(this.input, value);
    const [failed, ...rest] = this.#inputIssues(parsed.issues, given);
    if (failed !== undefined) throw refusedWith([failed, ...rest], NOTHING_CHANGED);
    const input = parsed.data ?? {};
    const [path, ...paths] = (await writer?.paths(input)) ?? [];
    if (path !== undefined) throw refusedWith([path, ...paths], NOTHING_CHANGED);
    const [wrong, ...others] = (await sources?.outside(this, { given, checked: input })) ?? [];
    if (wrong !== undefined) throw refusedWith([wrong, ...others], NOTHING_CHANGED);
    if (this.kind === 'effect') return this.#effect(input, run, writer);
    const page = { cursor: run.cursor ?? '', size: this.pageSize() };
    const answered = thrownIfRefused(await this.spec.run?.(input, { refuse, page }));
    if (this.kind === 'list') return this.#page(answered, run, input);
    const result = this.#checked(this.spec.output, answered, 'output', NOTHING_CHANGED);
    const ran = { result, input };
    if (run.fields === undefined) return { answer: successAnswer(result), ...this.#text(), ran };
    // The author's text reads the whole answer; a cut one prints in adx's own form.
    return { answer: successAnswer(picked(result, run.fields)), ran };
  }

  // A result outside the schema its command declares is the command's bug,
  // named at each place it fails.
  #checked(
    schema: Schema | undefined,
    value: unknown,
    property: keyof typeof MISSING_SCHEMAS,
    state: string,
  ) {
    if (schema === undefined) throw this.#missingSchema(property, state);
    const { data, failures } = checkedBy(schema, value, property);
    const [failed, ...more] = failures.map(({ below, message }) => {
      const at = below.length === 0 ? '' : `, at ${below.join('.')}`;
      return declaration.issue(
        `${callText(this)} answered a result outside its ${property}${at}: ${message}`,
      );
    });
    if (failed !== undefined) throw refusedWith([failed, ...more], state);
    return data;
  }

  // No value fits a result nobody declared, so its answer is the command's bug; the start says
  // the same of a listed command.
  #missingSchema(property: keyof typeof MISSING_SCHEMAS, state: string) {
    const message = `${callText(this)} ${MISSING_SCHEMAS[property]}`;
    return refusedWith([declaration.issue(message)], state);
  }

  /**
   * An issue can stand at a root by its name, so a field of that name would make its path say
   * two things; a root from envDir also takes an option of its name.
   *
   * @returns one DECLARATION issue per field named like an option adx gives the command or like
   * a root, per option two fields would share, and per field the global input would replace
   */
  clashes(): Issue[] {
    const taker = this.#taker();
    const taken = new Set(
      SHARED.filter(shared => shared.everywhere || shared.given(taker)).map(({ option }) =>
        option.slice(2),
      ),
    );
    const roots = new Set(this.#roots().map(({ name }) => name));
    const fields = fieldsOf(this.input).map(({ field }) => field);
    const rooted = fields
      .filter(field => roots.has(optionName(field)) || roots.has(field))
      .map(field => `${this.name} has a field ${field}, and a root of the tool has that name`);
    const adxTaken = fields
      .filter(field => roots.has(optionName(field)) === false && roots.has(field) === false)
      .filter(field => taken.has(optionName(field)) || taken.has(field))
      .map(field => `${this.name} has a field ${field}, and adx gives it --${optionName(field)}`);
    const shared = fields
      .filter((field, i) => fields.findIndex(other => optionName(other) === optionName(field)) < i)
      .map(field => `${this.name} has two fields for --${optionName(field)}, one is ${field}`);
    const replaced = sharedWithGlobal(this.spec, this.#global?.input).map(
      field => `${this.name} has a field ${field}, and so has the global input`,
    );
    return [...rooted, ...adxTaken, ...shared, ...replaced].map(message =>
      declaration.issue(message),
    );
  }

  /**
   * The compiler checks the type of an example, not its values, such as a `.regex()`.
   *
   * Only the input schema is checked here. A path that leaves its root and a value outside a
   * source of `values` show only at a call, since they need the disk or the sources.
   *
   * @returns one DECLARATION issue per place where the example `schema` shows fails the input,
   * or one for an input that throws on the example, such as in a transform
   */
  exampleIssues(): Issue[] {
    const example = this.#example();
    if (example === undefined) return [];
    const said = `${callText(this)} has the example ${JSON.stringify(example)}`;
    const parsed = trySync$(() => parsedBy(this.input, example));
    if (parsed.error !== null) {
      const reason = parsed.error instanceof Error ? parsed.error.message : `${parsed.error}`;
      return [declaration.issue(`${said}, and its input threw on it: ${reason}`)];
    }
    return parsed.data.issues.map(issue => {
      const { path, message } = issueAnswer(issue);
      const at = path === undefined ? '' : ` at ${path}`;
      return declaration.issue(`${said}, which fails its input${at}: ${message}`);
    });
  }

  /**
   * @returns what `schema <command>` and --help as JSON show beside the input and the answer: the
   * command with its description, its options and its example, the listing of a list, and
   * `replace` of an effect whose every write replaces
   */
  schemaFacts() {
    return {
      ...helpFacts(this.#facts(fieldsOf(this.input))),
      ...(this.kind === 'list'
        ? { listing: { key: this.spec.key, fields: this.#outline(), pageSize: this.pageSize() } }
        : {}),
      ...(this.spec.replace === 'always' ? { replace: 'always' } : {}),
    };
  }

  /** @returns the text of --help, which a person at a terminal reads */
  helpText(): string {
    return helpText(this.#facts(fieldsOf(this.input)));
  }

  /**
   * The answer of the command, not the answers of an option given alone or of --help.
   *
   * @param step - the schema of one step as the way that shows the answer writes it
   * @returns the schema of that answer, with the result whole or as --fields may cut it
   */
  answer(step: Schema): Schema {
    return answerSchema(resultOf(this.spec, this.kind), step);
  }

  /** @returns the fields of an item that the outline of a list leaves out */
  hidden() {
    const outline = this.#outline();
    return this.#answerFields()
      .map(field => field.value)
      .filter(field => outline.includes(field) === false);
  }

  /** The size of every page of a list: its own, or 50. */
  pageSize() {
    return this.spec.pageSize ?? PAGE_SIZE;
  }

  /** @returns the step to what the command takes, or undefined while no tool lists it */
  schemaStep(): Step | undefined {
    if (this.call === undefined) return undefined;
    return knownSchemaStep(`shows what ${this.name} takes`, this.name);
  }

  // The step to the call that lists the fields of the answer, or undefined while no tool lists it.
  // The field `fields` of adx lists them, with its option made as that of every other field.
  #fieldsStep() {
    const call = this.call;
    if (call === undefined) return undefined;
    const listed: TargetField = {
      field: 'fields',
      option: optionName('fields'),
      type: 'string',
      repeats: false,
      required: false,
      global: false,
    };
    return fieldsStep('lists the fields of the answer', call, listed);
  }

  // The options of adx a run takes, and the directory of each root option, by its root.
  #runOf(read: Read): Run {
    const named = this.#roots().filter(({ name }) => typeof read.adx[name] === 'string');
    return {
      dryRun: read.adx['dry-run'] === true,
      fields: undefined,
      lists: undefined,
      cursor: typeof read.adx.cursor === 'string' ? read.adx.cursor : undefined,
      replace: read.adx.replace === true,
      directories: Object.fromEntries(named.map(({ name }) => [name, `${read.adx[name]}`])),
    };
  }

  // The other fields of the call pass their schema first, so a source gets checked values.
  async #listed(field: string, given: Known['given'], sources: Sources): Promise<Answered> {
    const known = knownOf(this.input, given);
    const [failed, ...rest] = this.#inputIssues(known.issues, given);
    if (failed !== undefined) throw refusedWith([failed, ...rest], NOTHING_CHANGED);
    const listed = await sources.listed(this, field, { given, checked: known.data });
    if ('issues' in listed) throw refusedWith(listed.issues, NOTHING_CHANGED);
    return listedAnswer(optionName(field), listed);
  }

  // --fields alone, or with no name, lists the fields of the answer; else the answer keeps those
  // it names.
  #withFields(input: Record<string, unknown>, read: Read, run: Run) {
    const fields = this.#answerFields();
    if (read.listed === 'fields') return listedAnswer('fields', { values: fields });
    if (typeof read.adx.fields !== 'string') return { input, run };
    const lists = this.#fieldsStep();
    const named = namesOf(namesIn(read.adx.fields), fields, { command: this.name, lists });
    const [wrong, ...more] = this.#shown(named.issues);
    if (wrong !== undefined) return refused([wrong, ...more]);
    if (named.names.length === 0) {
      const [beside, ...others] = this.#shown(besideOptions(read, 'fields'));
      if (beside !== undefined) return refused([beside, ...others]);
      return listedAnswer('fields', { values: fields });
    }
    return { input, run: { ...run, fields: named.names } };
  }

  /**
   * plan answers the dry run; the real run answers what plan answered joined with what apply
   * answered, so it holds every field the dry run holds (rule 5). With apply, a plan that answers
   * no object leaves no place for apply's fields, and an apply without apply.output answers what
   * nobody declared, so both runs refuse either before apply can send anything. The files the
   * plan staged are written after it, before apply, and never on a dry run; --replace is known
   * only to a plan that stages a write, since it changes nothing on any other (rule 15). A refusal
   * out of apply keeps apply.verify beside it, the call that shows what apply left, which the tool
   * names when a request may have taken effect. A real run whose apply ran says that what it
   * changed beside files and requests is not known, listed or not; the tool that lists it puts
   * the files written and the requests sent it saw in that place.
   */
  async #effect(input: unknown, run: Run, writer: Writer | undefined): Promise<Answered> {
    const { plan, apply } = this.spec;
    const ctx = { refuse, ...(writer === undefined ? {} : { files: writer.files }) };
    const answered = thrownIfRefused(await plan?.run?.(input, ctx));
    const planned = this.#checked(plan?.output, answered, 'plan.output', NOTHING_CHANGED);
    const message = '--replace is no option of a call whose plan writes no file';
    const [unknown, ...more] = this.#shown([unknownOption.at('replace', message)]);
    if (run.replace && (writer?.writes ?? 0) === 0 && unknown !== undefined) {
      return refused([unknown, ...more]);
    }
    if (apply !== undefined && isRecord(planned) === false) {
      const message = `the plan of ${callText(this)} answered no object, so apply cannot add to it`;
      throw refusedWith([declaration.issue(message)], NOTHING_CHANGED);
    }
    if (apply !== undefined && apply?.output === undefined) {
      throw this.#missingSchema('apply.output', NOTHING_CHANGED);
    }
    if (run.dryRun === false) await writer?.commit();
    if (run.dryRun) {
      const ran = { result: planned, input };
      return { answer: successAnswer(planned, { code: 'PLANNED' }), ...this.#text(), ran };
    }
    const applied = await this.#applied(input, planned);
    const result = isRecord(planned)
      ? { ...planned, ...(isRecord(applied) ? applied : {}) }
      : planned;
    const state = apply === undefined ? NOTHING_CHANGED : UNSEEN_STATE;
    const answer = successAnswer(result, { code: 'APPLIED', state });
    return { answer, ...this.#text(), ran: { result, input } };
  }

  // An effect without apply adds nothing, so it has no apply.output to check. Only a refusal gets
  // the verify; any other error, a bug, flies on as it came.
  async #applied(input: unknown, planned: unknown) {
    const { apply } = this.spec;
    if (apply === undefined) return undefined;
    const act = this.places[0]?.act ?? UNPLACED;
    const ctx = { act, planned, refuse };
    const { data, error } = await $try(async () => {
      const answered = thrownIfRefused(await apply?.run?.(input, ctx));
      return this.#checked(apply?.output, answered, 'apply.output', UNKNOWN_STATE);
    });
    if (error === null) return data;
    const verify = error instanceof RefusalError ? apply?.verify?.(input) : undefined;
    if (verify !== undefined) withVerify(error, verify);
    throw error;
  }

  #optionsOf(fields: readonly FieldOf[]) {
    const options = new Map<string, Option>();
    for (const { field, type, repeats } of fields) {
      if (type === 'json') continue;
      const name = optionName(field);
      const values = this.enumValuesOf(field);
      options.set(name, {
        name,
        type,
        repeats,
        field,
        ...(values === undefined ? {} : { values }),
      });
    }
    for (const { option, type } of this.#adxOptions()) {
      options.set(option.slice(2), { name: option.slice(2), type, repeats: false });
    }
    return options;
  }

  #adxOptions() {
    const roots = movable(this.#roots()).map(({ name, variable }): AdxOption => ({
      option: `--${name}`,
      type: 'string',
      description: `the directory of the root ${name}, in place of ${variable}`,
    }));
    const taker = this.#taker();
    const given = SHARED.filter(shared => shared.given(taker)).map(
      ({ option, type, description, valueName }): AdxOption => ({
        option,
        type,
        description,
        ...(valueName === undefined ? {} : { valueName }),
      }),
    );
    return [...given, ...roots];
  }

  #taker(): Taker {
    return { kind: this.kind, replace: this.spec.replace };
  }

  #roots() {
    return this.places[0]?.roots ?? [];
  }

  // The fields of an item of a list, or of the answer of a read.
  #answerFields() {
    const output = this.kind === 'read' ? this.spec.output : undefined;
    const schema = this.kind === 'list' ? this.spec.item : output;
    return schema === undefined ? [] : answerFieldsOf(schema);
  }

  // The key stands first, once, then the further fields the list names in `fields`.
  #outline() {
    const { key, fields = [] } = this.spec;
    return key === undefined ? [...fields] : [key, ...fields.filter(field => field !== key)];
  }

  // A list answers its outline, or the fields --fields names; the author's text reads the whole
  // items, so a cut page prints in adx's own form. Each item keeps to its line, so a line break
  // in its text never shows as a second item.
  #page(answered: unknown, run: Run, input: unknown): Answered {
    const { item } = this.spec;
    const listing = item === undefined ? undefined : listingOf(item);
    const result = this.#checked(listing, answered, 'item', NOTHING_CHANGED);
    const ran = { result, input };
    const answer = successAnswer(pickedItems(result, run.fields ?? this.#outline()));
    const text = this.spec.text;
    if (run.fields !== undefined || text === undefined) return { answer, ran };
    const lines = () => itemsOf(result).map(item => oneLine(text.call(this.spec, item)));
    return { answer, text: () => lines().join('\n'), ran };
  }

  #facts(fields: readonly FieldOf[]): Help {
    const listable = new Set(this.#listable(fields).values());
    return {
      command: callText(this),
      description: this.spec.description,
      fields: fields.map(field => ({
        ...field,
        global: this.#takesGlobal(field.field),
        lists: listable.has(field.field),
      })),
      options: this.#adxOptions(),
      example: this.#example(),
    };
  }

  // The example of the whole input: the global fields the command takes, from the example of
  // the global input, then its own, so a call of it passes the schema `schema` shows. A command
  // without a required field of its own may leave its example out, as one without input does.
  #example() {
    const own = this.spec.example;
    const example = this.#global?.example;
    const shared = isRecord(example) ? example : {};
    const taken = Object.keys(shared).filter(field => this.#takesGlobal(field));
    const global = Object.fromEntries(taken.map(field => [field, shared[field]]));
    const needsOwn = this.fields().some(field => field.required && field.global === false);
    if (own === undefined && needsOwn === false && taken.length > 0) return global;
    return isRecord(own) ? { ...global, ...own } : own;
  }

  #text() {
    const text = this.spec.text;
    if (text === undefined) return {};
    return { text: (result: unknown) => text.call(this.spec, result) };
  }

  // Each field with a source and an option, by that option.
  #listable(fields: readonly FieldOf[]) {
    const listed = fields.filter(
      ({ field, type }) => type !== 'json' && this.sourceOf(field) !== undefined,
    );
    return new Map(listed.map(({ field }) => [optionName(field), field]));
  }

  #sources() {
    return this.places[0]?.sources;
  }

  #takesGlobal(field: string) {
    const global = this.#global?.input.shape;
    return global !== undefined && this.spec.global !== false && Object.hasOwn(global, field);
  }

  // A value outside its list gets the values of its enum and the call that lists them. Where a
  // source in `values` stands at the field it gets that call alone, since the source did not run.
  // Every other issue of the input names the call that shows what the command takes.
  #inputIssues(issues: readonly Issue[], given: Known['given']) {
    const sources = this.#sources();
    const listed = issues.map(issue => {
      const field = issue.code === NOT_IN_LIST ? issue.path?.[0] : undefined;
      if (field === undefined) return issue;
      const values = this.enumValuesOf(field);
      const named = values === undefined ? issue : withValues(issue, values);
      const step = sources?.listStep(this, issue, given);
      return step === undefined ? named : withNext(named, step);
    });
    return this.#shown(listed);
  }

  // Each of adx's own issues names the call that shows what the command takes, but one with a
  // schema place, whose command the tool names.
  #shown(issues: readonly Issue[]) {
    const step = this.schemaStep();
    if (step === undefined) return [...issues];
    return issues.map(issue =>
      schemaPlaceOf(issue) === undefined ? withNext(issue, step) : issue,
    );
  }
}

// A call that lists values runs nothing else, so an option of a run beside it is refused.
const besideListed = (read: Read) =>
  read.listed === undefined ? [] : besideOptions(read, read.listed);

function besideOptions(read: Read, listed: string) {
  return RUN_OPTIONS.filter(name => name !== listed && Object.hasOwn(read.adx, name)).map(name =>
    unknownOption.at(name, `--${name} is no option of a call that lists the values of --${listed}`),
  );
}

// A path field holds a file or a directory, a repeated one a list of them; each entry adx shows
// no path of, such as an address, stays as given.
function shownPath(value: unknown, given: unknown) {
  if (Array.isArray(value) && Array.isArray(given)) {
    return value.map((entry, i) => shownPathOf(entry) ?? given[i]);
  }
  return shownPathOf(value) ?? given;
}

/** The send of a command no tool lists, which has no remote to send through. */
const UNPLACED: Act = {
  async send() {
    const issue = declaration.issue('a command no tool lists sent a request');
    throw refusedWith([issue], UNKNOWN_STATE);
  },
};

function thrownIfRefused(value: unknown) {
  if (value instanceof Refused) throw value;
  return value;
}

const valueIn = <Value>(record: Readonly<Record<string, Value>> | undefined, key: string) =>
  record !== undefined && Object.hasOwn(record, key) ? record[key] : undefined;
