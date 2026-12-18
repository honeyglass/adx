import type { Listing, Page } from '#core';
/**
 * @param all - every item of the list
 * @param page - the page the call asks for
 * @returns the items of the page, `nextCursor` while items follow, and `total`
 * @throws a refusal NOT_IN_LIST at `cursor` for a cursor paged never names
 */
export declare function paged<Item>(all: readonly Item[], page: Page): Listing<Item>;
