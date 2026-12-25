import { notInList, withValues } from '#core';
import type { PossibleValue, Step } from '#core';

export function namesIn(value: string) {
  return value
    .split(',')
    .map(name => name.trim())
    .filter(name => name !== '');
}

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

export function picked(result: unknown, names: readonly string[]): unknown {
  if (Array.isArray(result)) return result.map(item => picked(item, names));
  if (typeof result !== 'object' || result === null) return result;
  const kept = Object.entries(result).filter(([key]) => names.includes(key));
  return Object.fromEntries(kept.sort(([a], [b]) => names.indexOf(a) - names.indexOf(b)));
}

export function pickedItems(listing: unknown, names: readonly string[]): unknown {
  if (isListing(listing) === false) return listing;
  return { ...listing, items: listing.items.map(item => picked(item, names)) };
}

export const itemsOf = (listing: unknown): unknown[] => (isListing(listing) ? listing.items : []);

const isListing = (value: unknown): value is { items: unknown[] } =>
  typeof value === 'object' && value !== null && 'items' in value && Array.isArray(value.items);
