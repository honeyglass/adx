import type { Listing, Page } from '#core';
export declare function paged<Item>(all: readonly Item[], page: Page): Listing<Item>;
