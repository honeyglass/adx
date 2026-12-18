/**
 * The answer of --help: what a command takes, made from its declaration, as facts and as text.
 *
 * AdxOption, Help: an option adx gives a command, with what it does, and what help reads.
 * helpOf: the facts, and the text a person at a terminal reads.
 * helpFacts: the facts alone, which `schema <command>` shows too.
 *
 * There is no help text to write: the words, `description`, the fields with their `.describe()`, the
 * options of adx and the example all come from the command.
 *
 * @example return helpOf({ command: 'hello greet', description, fields, options, example });
 */
import { successAnswer } from '#core';
import type { OptionType } from '#core';
import type { Answered } from './answered.ts';
import { optionName } from './argv.ts';
import type { FieldOf } from './runner.schema.ts';
import { GAP } from './limits.ts';

/** `valueName` stands for the value in the help text only, in place of the type. */
export type AdxOption = {
  option: string;
  type: OptionType;
  description: string;
  valueName?: string;
};

export type Help = {
  /** The words of the call, the tool's name first. */
  command: string;
  description: string;
  /** `global` for a field of the global input, `lists` for one whose option alone lists values. */
  fields: readonly (FieldOf & { global: boolean; lists: boolean })[];
  options: readonly AdxOption[];
  example: unknown;
};

export function helpOf(help: Help): Answered {
  return { answer: successAnswer(helpFacts(help)), text: () => textOf(help) };
}

// The fields of the input stand first among the options, then the options of adx.
export function helpFacts(help: Help) {
  return {
    command: help.command,
    description: help.description,
    options: [
      ...help.fields.map(fieldFacts),
      ...help.options.map(({ option, type, description }) => ({ option, type, description })),
    ],
    ...(help.example === undefined ? {} : { example: help.example }),
  };
}

// A field of --input only has no option.
function fieldFacts(field: Help['fields'][number]) {
  return {
    ...(field.type === 'json' ? {} : { option: optionOf(field.field) }),
    field: field.field,
    type: field.type,
    ...(field.description === undefined ? {} : { description: field.description }),
    ...(field.required ? { required: true } : {}),
    ...(field.default === undefined ? {} : { default: field.default }),
    ...(field.repeats ? { repeats: true } : {}),
    ...(field.global ? { global: true } : {}),
    ...(field.lists ? { lists: true } : {}),
  };
}

function textOf(help: Help) {
  const rows = [...help.fields.map(fieldRow), ...help.options.map(optionRow)];
  const width = Math.max(...rows.map(([left]) => left.length)) + GAP;
  const lines = rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`.trimEnd());
  const example =
    help.example === undefined ? [] : ['', `example  ${JSON.stringify(help.example)}`];
  return [`${help.command}: ${help.description}`, '', ...lines, ...example, ''].join('\n');
}

function fieldRow(field: FieldOf): [string, string] {
  const notes = [
    field.description,
    field.required ? 'required' : undefined,
    field.default === undefined ? undefined : `default ${JSON.stringify(field.default)}`,
    field.repeats ? 'repeats' : undefined,
    field.type === 'json' ? 'only in --input' : undefined,
  ];
  const left =
    field.type === 'json' ? field.field : usageOf(optionOf(field.field), field.type, field.type);
  return [left, notes.filter(note => note !== undefined).join('; ')];
}

const optionRow = (option: AdxOption): [string, string] => [
  usageOf(option.option, option.type, option.valueName ?? option.type),
  option.description,
];

// A field has no valueName of its own, so its type stands for the value.
const usageOf = (option: string, type: OptionType, valueName: string) =>
  type === 'boolean' ? option : `${option} <${valueName}>`;

const optionOf = (field: string) => `--${optionName(field)}`;
