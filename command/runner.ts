import { $try, RefusalError, trySync$ } from '@honeyglass/utils/ts';
import {
  answerSchema,
  callText,
  checkedBy,
  declaration,
  factsOf,
  fieldsStep,
  isArray,
  isRecord,
  issueAnswer,
  knownSchemaStep,
  NOTHING_CHANGED,
  movable,
  notInList,
  otherVersionIssue,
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

export type Run = {
  dryRun: boolean;
  fields: readonly string[] | undefined;
  lists: string | undefined;
  cursor: string | undefined;
  replace: boolean;
  directories: Readonly<Record<string, string>>;
};

export type Ready = { input: unknown; run: Run };

export type Through = <Next>(call: {
  runner: Runner;
  input: unknown;
  samples: Samples;
  write: (step: ResolvedStep) => Next | undefined;
}) => Promise<{ answer: Answer<unknown, Next>; err: string }>;

export type Place = {
  tool: string;
  words: string;
  through: Through;
  sources: Sources;
  roots: readonly RootOption[];
  act: Act;
};

type Taker = { kind: Kind; replace: Spec['replace'] };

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

export const SHARED_OPTIONS = SHARED.map(({ option, type, description, for: to }) => ({
  option,
  type,
  description,
  for: to,
}));

export const ADX_OPTIONS = SHARED.map(({ option }) => option.slice(2));

const NOT_IN_LIST = factsOf(notInList).code;

export class Runner implements Sourced {
  readonly kind: Kind;
  readonly spec: Spec;
  readonly places: Place[] = [];
  readonly #global: Shared | undefined;
  #input: Obj | undefined;

  constructor(kind: Kind, spec: Spec, global: Shared | undefined) {
    this.kind = kind;
    this.spec = spec;
    this.#global = global;
  }

  get input() {
    return (this.#input ??= inputOf(this.spec, this.#global?.input));
  }

  get name() {
    return this.places[0]?.words ?? '';
  }

  get description() {
    return this.spec.description;
  }

  fieldNames() {
    return fieldsOf(this.input).map(({ field }) => field);
  }

  get call(): readonly [string, ...string[]] | undefined {
    const place = this.places[0];
    return place === undefined ? undefined : [place.tool, ...place.words.split(' ')];
  }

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

  sourceOf(field: string): Declared | undefined {
    const declared = this.#declaredSourceOf(field);
    if (declared !== undefined) return declared;
    const values = this.enumValuesOf(field);
    return values === undefined ? undefined : () => values;
  }

  #declaredSourceOf(field: string) {
    const own = valueIn(this.spec.values, field);
    if (own !== undefined) return own;
    return this.#takesGlobal(field) ? valueIn(this.#global?.values, field) : undefined;
  }

  enumValuesOf(field: string) {
    return this.#declaredSourceOf(field) === undefined
      ? enumValuesOf(this.input, field)
      : undefined;
  }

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

  shown(given: Readonly<Record<string, unknown>>): Record<string, unknown> {
    const { data } = knownOf(this.input, given);
    return Object.fromEntries(
      Object.entries(given).map(([field, value]) => [field, shownPath(data[field], value)]),
    );
  }

  async read(
    tokens: readonly Token[],
    before: readonly Issue[],
    stdin: Stdin,
  ): Promise<Answered | Ready | { help: true }> {
    const fields = fieldsOf(this.input);
    const listable = this.#listable(fields);
    // The options of adx alone: an effect may have an input field of its own named fields.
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

  async through<Next>(
    input: unknown,
    samples: Samples,
    write: (step: ResolvedStep) => Next | undefined,
  ): Promise<{ answer: Answer<unknown, Next>; err: string }> {
    const place = this.places[0];
    if (place !== undefined) return place.through({ runner: this, input, samples, write });
    // The start checks this too, but the invoke of a command no tool lists runs no start check.
    const [wrong, ...more] = this.otherVersionIssues(callText(this));
    if (wrong !== undefined) return writtenAnswer(refused([wrong, ...more]), write);
    const read = this.ready(input);
    const answered = 'answer' in read ? read : await this.answered(read.input, read.run, undefined);
    return writtenAnswer(answered, write);
  }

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
    return { answer: successAnswer(picked(result, run.fields)), ran };
  }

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

  #missingSchema(property: keyof typeof MISSING_SCHEMAS, state: string) {
    const message = `${callText(this)} ${MISSING_SCHEMAS[property]}`;
    return refusedWith([declaration.issue(message)], state);
  }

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

  otherVersionIssues(about: string): Issue[] {
    const global = this.spec.global === false ? undefined : this.#global?.input;
    const taken = [this.spec.input, global].filter(schema => schema !== undefined);
    return [
      ...taken.map(schema => otherVersionIssue(about, schema, undefined)),
      ...this.outputs().map(([property, schema]) => otherVersionIssue(about, schema, property)),
    ].filter(issue => issue !== undefined);
  }

  outputs(): [property: string, schema: Schema][] {
    const { output, item, plan, apply } = this.spec;
    const declared = { output, item, 'plan.output': plan?.output, 'apply.output': apply?.output };
    return Object.entries(declared).flatMap(([property, schema]) =>
      schema === undefined ? [] : [[property, schema]],
    );
  }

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

  schemaFacts() {
    return {
      ...helpFacts(this.#facts(fieldsOf(this.input))),
      ...(this.kind === 'list'
        ? { listing: { key: this.spec.key, fields: this.#outline(), pageSize: this.pageSize() } }
        : {}),
      ...(this.spec.replace === 'always' ? { replace: 'always' } : {}),
    };
  }

  helpText(): string {
    return helpText(this.#facts(fieldsOf(this.input)));
  }

  answer(step: Schema): Schema {
    return answerSchema(resultOf(this.spec, this.kind), step);
  }

  hidden() {
    const outline = this.#outline();
    return this.#answerFields()
      .map(field => field.value)
      .filter(field => outline.includes(field) === false);
  }

  pageSize() {
    return this.spec.pageSize ?? PAGE_SIZE;
  }

  schemaStep(): Step | undefined {
    if (this.call === undefined) return undefined;
    return knownSchemaStep(`shows what ${this.name} takes`, this.name);
  }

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

  async #listed(field: string, given: Known['given'], sources: Sources): Promise<Answered> {
    const known = knownOf(this.input, given);
    const [failed, ...rest] = this.#inputIssues(known.issues, given);
    if (failed !== undefined) throw refusedWith([failed, ...rest], NOTHING_CHANGED);
    const listed = await sources.listed(this, field, { given, checked: known.data });
    if ('issues' in listed) throw refusedWith(listed.issues, NOTHING_CHANGED);
    return listedAnswer(optionName(field), listed);
  }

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

  #answerFields() {
    const output = this.kind === 'read' ? this.spec.output : undefined;
    const schema = this.kind === 'list' ? this.spec.item : output;
    return schema === undefined ? [] : answerFieldsOf(schema);
  }

  #outline() {
    const { key, fields = [] } = this.spec;
    return key === undefined ? [...fields] : [key, ...fields.filter(field => field !== key)];
  }

  // Each item keeps to its line, so a line break in its text never shows as a second item.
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

  #shown(issues: readonly Issue[]) {
    const step = this.schemaStep();
    if (step === undefined) return [...issues];
    return issues.map(issue =>
      schemaPlaceOf(issue) === undefined ? withNext(issue, step) : issue,
    );
  }
}

const besideListed = (read: Read) =>
  read.listed === undefined ? [] : besideOptions(read, read.listed);

function besideOptions(read: Read, listed: string) {
  return RUN_OPTIONS.filter(name => name !== listed && Object.hasOwn(read.adx, name)).map(name =>
    unknownOption.at(name, `--${name} is no option of a call that lists the values of --${listed}`),
  );
}

function shownPath(value: unknown, given: unknown) {
  if (isArray(value) && isArray(given)) {
    return value.map((entry, i) => shownPathOf(entry) ?? given[i]);
  }
  return shownPathOf(value) ?? given;
}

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
