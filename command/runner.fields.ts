/**
 * --fields of a list and of a read: the fields of the answer the caller wants, each whole.
 *
 * namesIn: the names a --fields value holds, split at its commas.
 * namesOf: the names, and an issue for each the answer does not have.
 * picked: the answer with only those fields, of an object or of each item of an array.
 * pickedItems, itemsOf: the page of a list with each item cut so, and the items of a page.
 *
 * Without --fields a read answers everything, and a list its outline; the names only take
 * away. The fields stand in the order the names give, so the key of an outline comes first.
 *
 * @example const answer = picked(result, ['code', 'formal']);
 */
import { notInList, withValues } from '#core';
import type { PossibleValue, Step } from '#core';

/**
 * @param value - the value of --fields, names joined by commas
 * @returns the names, each trimmed, without the empty ones
 */
export function namesIn(value: string) {
  return value
    .split(',')
    .map(name => name.trim())
    .filter(name => name !== '');
}

/**
 * @param names - the names the caller gave
 * @param fields - the fields of the answer
 * @param call - the words of the command, and the step to the call that lists the fields, none
 * while no tool lists the command
 * @returns the names, and a NOT_IN_LIST issue for each name no field has, with the fields as its
 * values, as far as withValues() names a list
 */
export function namesOf(
  names: readonly string[],
  fields: readonly PossibleValue[],
  call: { command: string; lists: Step | undefined },
) {
  const known = new Set(fields.map(field => field.value));
  const issues = names
    .filter(name => known.has(name) === false)
    .map(name => {
      const message = `${call.command} answers no field ${name}`;
      const issue = withValues(notInList.at('fields', message), fields);
      return call.lists === undefined ? issue : issue.next(call.lists);
    });
  return { names, issues };
}

/** @returns the answer with only the named fields; a value that is no object stays as it is */
export function picked(result: unknown, names: readonly string[]): unknown {
  if (Array.isArray(result)) return result.map(item => picked(item, names));
  if (typeof result !== 'object' || result === null) return result;
  const kept = Object.entries(result).filter(([key]) => names.includes(key));
  return Object.fromEntries(kept.sort(([a], [b]) => names.indexOf(a) - names.indexOf(b)));
}

/** @returns the page with each item cut to the named fields; a value that is no page stays */
export function pickedItems(listing: unknown, names: readonly string[]): unknown {
  if (isListing(listing) === false) return listing;
  return { ...listing, items: listing.items.map(item => picked(item, names)) };
}

/** @returns the items of a page, or none for a value that is no page */
export const itemsOf = (listing: unknown): unknown[] => (isListing(listing) ? listing.items : []);

const isListing = (value: unknown): value is { items: unknown[] } =>
  typeof value === 'object' && value !== null && 'items' in value && Array.isArray(value.items);
