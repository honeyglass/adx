import { refBrand } from '#core';
import type { AnyList, ListRef } from '#core';
type Role = ListRef[typeof refBrand];
export declare const keyOf: (list: AnyList) => ListRef;
export declare const detailOf: (list: AnyList) => ListRef;
export declare const refOf: (value: object) => {
    list: AnyList;
    role: Role;
} | undefined;
export {};
