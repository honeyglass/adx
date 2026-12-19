import type { ResolvedStep } from '#core';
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
export declare function lineStep(step: ResolvedStep, tool: string): LineStep;
