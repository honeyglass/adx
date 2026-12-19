/**
 * The form of MCP: a step as a tool with its arguments, for a way without a command line.
 *
 * toolStep: one resolved step as MCP writes it, in next and in the next of an issue.
 * toolName: the name of the tool of a command, its words joined by `_`.
 *
 * @example const written = writtenAnswer(answered, toolStep);
 */
import { internalError, lineOf, refusedWith, SCHEMA_COMMAND, UNKNOWN_STATE } from '#core';
import type { AdxFields, ResolvedStep } from '#core';
import type { ToolStep } from './step.schema.ts';

/** @returns the name of the tool of a command: its words, without the tool's name, joined by `_` */
export const toolName = (words: readonly string[]) => words.join('_');

/**
 * A step for the person has neither a tool nor arguments. A step to `schema` names the tool
 * `schema`, with the name as its one field, or with none for the name ''.
 *
 * A step to a command names the tool of its command, and its arguments hold the fields in one
 * order: each value the step gives, as it is, under its field; each directory the call moved,
 * under its option, the name of its root, since a client may start the tool anew for each call;
 * and last the options of adx, in the order fields, cursor, replace, dryRun, each as given.
 * `requires` stands only when it names a field.
 *
 * Any other kind of step is a bug here: a step to a call of adx's own, such as `hello --version`,
 * names words of the command line, which no tool takes.
 *
 * @param step - a step resolved for the call that answers it
 * @returns the step as MCP writes it; undefined for a step that lists, which MCP has no call for
 * @throws a bug refusal, INTERNAL_ERROR, for every kind of step this list does not name
 */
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
      // MCP has no call that lists yet, so a step that lists has no form here and is left out.
      if (step.listed !== undefined) return undefined;
      const { fields, cursor, replace, dryRun } = step.options;
      // Each option of adx stands here, in this order; `& string` keeps no modifier of AdxFields,
      // so every key it gains, required or optional, must be written here.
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
