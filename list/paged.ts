import { NOTHING_CHANGED, notInList, refusedWith } from '#core';
import type { Listing, Page } from '#core';
import { OFFSET } from './limits.ts';

export function paged<Item>(all: readonly Item[], page: Page): Listing<Item> {
  const start = offsetOf(page.cursor);
  const end = start + page.size;
  const nextCursor = end < all.length ? { nextCursor: `${end}` } : {};
  return { items: all.slice(start, end), ...nextCursor, total: all.length };
}

function offsetOf(cursor: string) {
  if (cursor === '') return 0;
  if (OFFSET.test(cursor)) return Number(cursor);
  const message = `${JSON.stringify(cursor)} is no cursor this list names`;
  throw refusedWith([notInList.at('cursor', message)], NOTHING_CHANGED);
}
