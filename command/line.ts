import { isDecimal, lineOf, optionWords, SCHEMA_COMMAND } from '#core';
import type { AdxFields, ResolvedStep, TargetField } from '#core';
import { optionName } from './argv.ts';
import type { LineStep } from './line.schema.ts';

export function lineStep(step: ResolvedStep, tool: string): LineStep {
  if (step.kind === 'person') return { description: step.description };
  if (step.kind === 'call') return { description: step.description, command: lineOf(step.words) };
  if (step.kind === 'schema') {
    const words = step.name === '' ? [] : step.name.split(' ');
    return { description: step.description, command: lineOf([tool, SCHEMA_COMMAND, ...words]) };
  }
  const { fields, cursor, replace, dryRun } = step.options;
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

function wordsOf(field: TargetField, value: unknown) {
  const option = field.option;
  if (option === undefined) return undefined;
  if (field.type === 'boolean') return value === true ? [`--${option}`] : undefined;
  if (field.repeats && Array.isArray(value) && value.length > 0 && value.every(isWord)) {
    return value.flatMap(item => optionWords(option, `${item}`));
  }
  return isWord(value) ? optionWords(option, `${value}`) : undefined;
}

const isWord = (value: unknown): value is string | number =>
  typeof value === 'string' || (typeof value === 'number' && isDecimal(`${value}`));
