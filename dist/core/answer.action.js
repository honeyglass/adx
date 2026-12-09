/**
 * A refusal of kind blocked becomes ask: an answer has no blocked, and only the person can open
 * a route that is shut.
 *
 * @param kind - the kind of a RefusalError
 * @returns the action the answer names
 */
export const actionOf = (kind) => (kind === 'blocked' ? 'ask' : kind);
