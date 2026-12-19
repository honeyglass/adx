import type { ResolvedStep } from '#core';
import type { ToolStep } from './step.schema.ts';
/** @returns the name of the tool of a command: its words, without the tool's name, joined by `_` */
export declare const toolName: (words: readonly string[]) => string;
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
export declare function toolStep(step: ResolvedStep): ToolStep | undefined;
