import type { Refusal } from '@honeyglass/utils/ts';
import type { Answer } from './answer.schema.ts';

export type Action = Exclude<Answer<unknown, unknown>['action'], 'none'>;

export const actionOf = (kind: Refusal['kind']): Action => (kind === 'blocked' ? 'ask' : kind);
