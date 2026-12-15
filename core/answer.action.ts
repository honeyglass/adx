/**
 * The action of a refusal: who acts next.
 *
 * Action: fix, retry, ask or bug, the four an answer of adx names.
 * actionOf: the kind of a refusal from @honeyglass/utils as the action an answer names.
 *
 * @example const action = actionOf(error.kind);
 */
import type { Refusal } from '@honeyglass/utils/ts';
import type { answerSchema } from './answer.schema.ts';
import type { Checked } from './command.schema.ts';

export type Action = NonNullable<Checked<ReturnType<typeof answerSchema>>['action']>;

/**
 * A refusal of kind blocked becomes ask: an answer has no blocked, and only the person can open
 * a route that is shut.
 *
 * @param kind - the kind of a RefusalError
 * @returns the action the answer names
 */
export const actionOf = (kind: Refusal['kind']): Action => (kind === 'blocked' ? 'ask' : kind);
