/**
 * A step for the person, such as an upload by hand: it has a description and no command.
 *
 * tell: the step.
 *
 * @example next: result => (result.items.length > 0 ? [tell('fix the findings, then check again')] : []),
 */
import type { Step } from '../core/index.ts';

export const tell = (description: string): Step => ({ description });
