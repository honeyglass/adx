/**
 * The form of the command line: a step as a line an agent runs word for word.
 *
 * lineStep: one resolved step as the command line writes it, in next and in the next of an issue.
 *
 * @example const written = writtenAnswer(answered, step => lineStep(step, 'hello'));
 */
import { isDecimal, lineOf, optionWords, SCHEMA_COMMAND } from '#core';
import type { AdxFields, ResolvedStep, TargetField } from '#core';
import { optionName } from './argv.ts';
import type { LineStep } from './line.schema.ts';

/**
 * A step for the person has no command. A step to a call of adx's own is written from its words,
 * so each value stands as one word, and a step to `schema` names the tool, `schema` and the name.
 *
 * A step to a command is written in one order: the tool and the words of the command; each value
 * the step gives as its option, a boolean true as the option alone and a repeated field once per
 * item, then every value no option can write, such as false or an object, in one --input after
 * them; each directory the call moved, since a variable set for one shell call does not reach the
 * next; the option of a listed field alone, with no value, so the call lists its values; and last
 * the options of adx, in the order fields, cursor, replace, dry-run. `requires` stands only when
 * it names a field.
 *
 * @param step - a step resolved for the call that answers it
 * @param tool - the name of the tool that answers
 * @returns the step as the command line writes it
 */
export function lineStep(step: ResolvedStep, tool: string): LineStep {
  if (step.kind === 'person') return { description: step.description };
  if (step.kind === 'call') return { description: step.description, command: lineOf(step.words) };
  if (step.kind === 'schema') {
    const words = step.name === '' ? [] : step.name.split(' ');
    return { description: step.description, command: lineOf([tool, SCHEMA_COMMAND, ...words]) };
  }
  const { fields, cursor, replace, dryRun } = step.options;
  // Each option of adx has its words here, in this order; `& string` keeps no modifier of
  // AdxFields, so every key it gains, required or optional, must be written here.
  const adx: { readonly [Field in keyof AdxFields & string]: readonly string[] } = {
    fields: fields === undefined ? [] : optionWords(optionName('fields'), fields.join(',')),
    cursor: cursor === undefined ? [] : optionWords(optionName('cursor'), cursor),
    replace: replace === true ? [`--${optionName('replace')}`] : [],
    dryRun: dryRun === true ? [`--${optionName('dryRun')}`] : [],
  };
  const words = [
    ...step.call,
    ...optionsOf(step.given),
    ...step.directories.flatMap(({ option, directory }) => optionWords(option, directory)),
    ...(step.listed?.option === undefined ? [] : [`--${step.listed.option}`]),
    ...Object.values(adx).flat(),
  ];
  return {
    description: step.description,
    command: lineOf(words),
    ...(step.requires.length > 0 ? { requires: [...step.requires] } : {}),
  };
}

// A value no option can write, such as false or an object, goes into one --input after them.
function optionsOf(given: readonly { readonly field: TargetField; readonly value: unknown }[]) {
  const written = given.map(({ field, value }) => ({
    field: field.field,
    value,
    words: wordsOf(field, value),
  }));
  const options = written.flatMap(({ words }) => words ?? []);
  const rest = written.filter(({ words }) => words === undefined);
  if (rest.length === 0) return options;
  const json = Object.fromEntries(rest.map(({ field, value }) => [field, value]));
  return [...options, '--input', JSON.stringify(json)];
}

// A boolean is true or absent; an array field takes its option once per string or number.
function wordsOf(field: TargetField, value: unknown) {
  const option = field.option;
  if (option === undefined) return undefined;
  if (field.type === 'boolean') return value === true ? [`--${option}`] : undefined;
  if (field.repeats && Array.isArray(value) && value.length > 0 && value.every(isWord)) {
    return value.flatMap(item => optionWords(option, `${item}`));
  }
  return isWord(value) ? optionWords(option, `${value}`) : undefined;
}

// A number argv would not read as one, such as 1e21, goes into --input, which keeps it a number.
const isWord = (value: unknown): value is string | number =>
  typeof value === 'string' || (typeof value === 'number' && isDecimal(`${value}`));
