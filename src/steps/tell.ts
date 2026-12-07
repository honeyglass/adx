/**
 * A step for the person, such as an upload by hand: it has a description and no command.
 *
 * step: the step.
 *
 * @example next: result => (result.items.length > 0 ? [step('fix the findings, then check again')] : []),
 */
import type { Step } from '../core/index.ts';

export const step = (description: string): Step => ({ description });
