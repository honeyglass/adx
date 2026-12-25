import {
  factsOf,
  invalidInput,
  isRecord,
  kitMark,
  lineOf,
  noMockLead,
  noProgramLead,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  wordsOf,
} from '#core';
import { ADX_CODES } from '#tool';
import { answerIn, Facts, isField, keysIn, Overview, resultOf, Started } from './answer.schema.ts';
import type { Answer } from './answer.schema.ts';
import type { Asked, Called, Caller, Session } from './caller.ts';
import { UNFIT_INPUT_CODES, UNKNOWN_CALL_CODES } from './limits.ts';

export type Command = {
  words: string[];
  facts: Facts;
  example: Record<string, unknown> | undefined;
};

export type Known = {
  name: string;
  commands: Command[];
  schemas: string[];
  remotes: string[];
  codes: string[];
  skill: string | undefined;
  groups: string[][];
  started: string[];
  schema: string[];
  unexampled: string[];
};

const ADX_NAMES = new Set(ADX_CODES.map(made => factsOf(made).code));

export class Probing {
  readonly calls: Called[] = [];
  readonly namedCalls: Called[] = [];
  readonly named: string[] = [];
  readonly #caller: Caller;
  readonly #ran = new Set<string>();
  #name = '';
  #commands: readonly Command[] = [];
  #unmocked: readonly string[] = [];
  #unmockedPrograms: readonly string[] = [];

  constructor(caller: Caller) {
    this.#caller = caller;
  }

  async known(): Promise<Known> {
    const first = await this.alone({ argv: [] });
    const listed = await this.alone({ argv: ['schema'] });
    const [command] = resultOf(answerIn(listed.stdout).answer, Overview)?.commands ?? [];
    const name =
      resultOf(answerIn(first.stdout).answer, Started)?.name ?? command?.command.split(' ')[0];
    if (name === undefined) {
      const message = 'neither the tool called alone nor its schema answers as a tool of adx does';
      throw refusedWith([invalidInput.at('command', message)], NOTHING_CHANGED);
    }
    this.#name = name;
    const start = await this.ask({ argv: [] });
    const schema = await this.ask({ argv: ['schema'] });
    const overview = resultOf(answerIn(schema.stdout).answer, Overview);
    const commands: Command[] = [];
    const shown: Called[] = [];
    const unread: string[] = [];
    for (const { command } of overview?.commands ?? []) {
      const words = command.split(' ').slice(1);
      const called = await this.ask({ argv: ['schema', ...words] });
      shown.push(called);
      const facts = resultOf(answerIn(called.stdout).answer, Facts);
      if (facts === undefined) unread.push(`${this.line(called)} answers no facts of the command`);
      else commands.push(commandOf(words, facts));
    }
    this.#commands = commands;
    const remotes = (overview?.remotes ?? []).map(({ remote }) => remote);
    this.#unmocked = remotes.filter(remote => this.#caller.mocked.includes(remote) === false);
    this.#unmockedPrograms = (overview?.programs ?? [])
      .map(({ program }) => program)
      .filter(program => this.#caller.mockedPrograms.includes(program) === false);
    const schemas = (overview?.schemas ?? []).map(({ name }) => name);
    for (const schema of schemas) shown.push(await this.ask({ argv: ['schema', schema] }));
    return {
      name,
      commands,
      schemas,
      remotes,
      codes: (overview?.codes ?? [])
        .map(({ code }) => code)
        .filter(code => ADX_NAMES.has(code) === false),
      skill: resultOf(answerIn(first.stdout).answer, Started)?.skill ?? undefined,
      groups: groupsOf(commands.map(command => command.words)),
      started: refusedOf([start]),
      unexampled: commands
        .filter(command => command.example === undefined)
        .map(known => [name, ...known.words].join(' ')),
      schema: [
        ...refusedOf([schema, ...shown]),
        ...unread,
        ...(overview === undefined ? [`${this.line(schema)} answers no list of commands`] : []),
      ],
    };
  }

  ask(asked: Asked): Promise<Called> {
    return this.#caller.session(async session => {
      const called = await session.call(asked);
      this.calls.push(called);
      await this.#namedIn(session, called);
      return called;
    });
  }

  alone(asked: Asked): Promise<Called> {
    return this.#caller.session(session => session.call(asked));
  }

  unreached(called: Called) {
    const issues = answerIn(called.stdout).answer?.issues ?? [];
    // No program can guess the mark, so a refusal the program prints itself still counts.
    const mark = kitMark(this.#caller.closedBy);
    const refusedBy = (lead: string) =>
      issues.some(
        ({ code, message }) =>
          code === 'DECLARATION' && message.startsWith(lead) && message.endsWith(mark),
      );
    return (
      this.#unmocked.find(remote => refusedBy(noMockLead(remote))) ??
      this.#unmockedPrograms.find(program => refusedBy(noProgramLead(program)))
    );
  }

  get unmocked() {
    return this.#unmocked;
  }

  get closed() {
    return [...this.#unmocked, ...this.#unmockedPrograms];
  }

  raised() {
    return new Set(
      this.calls
        .flatMap(called => answerIn(called.stdout).answer?.issues ?? [])
        .map(issue => issue.code),
    );
  }

  get watched() {
    return this.#caller.watched;
  }

  line(called: Asked) {
    return lineOf(this.wordsOf(called));
  }

  wordsOf(called: Asked) {
    return [this.#name, ...called.argv];
  }

  async #namedIn(session: Session, called: Called) {
    const { answer } = answerIn(called.stdout);
    const steps = (answer?.next ?? []).flatMap(({ command, requires }) =>
      command === undefined ? [] : [{ command, runs: requires === undefined }],
    );
    const issues = (answer?.issues ?? [])
      .flatMap(issue => issue.next)
      .flatMap(({ command }) => (command === undefined ? [] : [{ command, runs: false }]));
    for (const { command, runs } of [...steps, ...issues]) {
      if (this.#ran.has(command)) continue;
      this.#ran.add(command);
      this.named.push(...(await this.#namedFindings(session, called, command, runs)));
    }
  }

  async #namedFindings(session: Session, called: Called, command: string, runs: boolean) {
    const said = `${this.line(called)} names ${quoted(command)}`;
    const words = wordsOf(command);
    if (words === undefined) return [`${said}, which is no plain call of one program`];
    const [program, ...argv] = words;
    if (program !== this.#name) return [`${said}, which does not call ${this.#name}`];
    const named = await session.call({ argv });
    this.calls.push(named);
    this.namedCalls.push(named);
    const { answer } = answerIn(named.stdout);
    const unknown = (answer?.issues ?? []).filter(issue => UNKNOWN_CALL_CODES.has(issue.code));
    if (unknown.length > 0) return [`${said}, and adx does not know it: ${messagesOf(unknown)}`];
    const unfit = (answer?.issues ?? []).filter(issue => UNFIT_INPUT_CODES.has(issue.code));
    if (runs && unfit.length > 0)
      return [`${said}, which does not run as it stands: ${messagesOf(unfit)}`];
    const given = givenIn(argv, this.#commands);
    const wrong = unfit.filter(issue => given.has(issue.path?.split('.')[0] ?? ''));
    if (wrong.length > 0)
      return [`${said}, which gives a value it does not take: ${messagesOf(wrong)}`];
    return [];
  }
}

function givenIn(argv: readonly string[], commands: readonly Command[]) {
  const command = commands.find(known => known.words.every((word, i) => argv[i] === word));
  const given = new Set<string>();
  if (command === undefined) return given;
  const rest = argv.slice(command.words.length);
  for (const [at, word] of rest.entries()) {
    const [option = '', inline] = word.split(/=(.*)/s);
    const value = inline ?? rest[at + 1];
    if (option === '--input') keysIn(value).forEach(field => given.add(field));
    const field = command.facts.options.filter(isField).find(known => known.option === option);
    const valued =
      value !== undefined && (inline !== undefined || value.startsWith('--') === false);
    if (field !== undefined && valued) given.add(field.field);
  }
  return given;
}

function commandOf(words: string[], facts: Facts): Command {
  const required = facts.options.filter(isField).some(field => field.required === true);
  const example = isRecord(facts.example) ? facts.example : required ? undefined : {};
  return { words, facts, example };
}

function refusedOf(calls: readonly Called[]) {
  return calls.flatMap(called => {
    const { answer } = answerIn(called.stdout);
    return called.exitCode === 0 && answer?.ok === true
      ? []
      : [`${lineOf(called.argv)}: ${firstOf(answer)}`];
  });
}

export const firstOf = (answer: Answer | undefined) => {
  const [issue] = answer?.issues ?? [];
  if (answer === undefined) return 'no answer';
  return issue === undefined ? 'no issue' : `${issue.code} ${issue.message}`;
};

const messagesOf = (issues: Answer['issues'] & object) =>
  issues.map(issue => `${issue.code} ${issue.message}`).join('; ');

function groupsOf(commands: readonly string[][]) {
  const lines = new Set(commands.map(words => words.join(' ')));
  const groups = commands.flatMap(words => words.slice(1).map((_, i) => words.slice(0, i + 1)));
  const unique = new Map(groups.map(words => [words.join(' '), words]));
  return [...unique.values()].filter(words => lines.has(words.join(' ')) === false);
}
