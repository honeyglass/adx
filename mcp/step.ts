import { internalError, lineOf, refusedWith, SCHEMA_COMMAND, UNKNOWN_STATE } from '#core';
import type { AdxFields, ResolvedStep } from '#core';
import type { ToolStep } from './step.schema.ts';

export const toolName = (words: readonly string[]) => words.join('_');

export function toolStep(step: ResolvedStep): ToolStep | undefined {
  const { description } = step;
  switch (step.kind) {
    case 'person':
      return { description };
    case 'schema':
      return {
        description,
        tool: SCHEMA_COMMAND,
        arguments: step.name === '' ? {} : { name: step.name },
      };
    case 'command': {
      if (step.listed !== undefined) return undefined;
      const { fields, cursor, replace, dryRun } = step.options;
      const adx: { readonly [Field in keyof AdxFields & string]: AdxFields[Field] | undefined } = {
        fields,
        cursor,
        replace,
        dryRun,
      };
      const entries = [
        ...step.given.map(({ field, value }) => [field.field, value] as const),
        ...step.directories.map(({ option, directory }) => [option, directory] as const),
        ...Object.entries(adx).filter(([, value]) => value !== undefined),
      ];
      return {
        description,
        tool: toolName(step.call.slice(1)),
        arguments: Object.fromEntries(entries),
        ...(step.requires.length > 0 ? { requires: [...step.requires] } : {}),
      };
    }
    default:
      throw refusedWith(
        [
          internalError.issue(
            `a step names ${lineOf(step.words)}, a call only the command line has`,
          ),
        ],
        UNKNOWN_STATE,
      );
  }
}
