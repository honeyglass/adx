import type { Known, Sourced } from '#core';
/**
 * @param command - the command the step names
 * @param carried - the values of the call for the fields the step carries, each past its schema
 * @param beside - the other fields the real call would hold, as given and checked
 * @param listed - the field the step lists, if any
 * @returns the carried values, as given, that a real call of the command would take together
 */
export declare function accepts(command: Sourced, carried: Known, beside: Known, listed: string | undefined): Promise<Record<string, unknown>>;
