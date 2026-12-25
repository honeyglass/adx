import { refBrand } from '#core';
import type { AnyList, ListRef } from '#core';

type Role = ListRef[typeof refBrand];

const refs = new WeakMap<object, { list: AnyList; role: Role }>();

class Keyed implements ListRef {
  declare readonly [refBrand]: Role;
}

function made(list: AnyList, role: Role): ListRef {
  const ref = new Keyed();
  refs.set(ref, { list, role });
  return ref;
}

export const keyOf = (list: AnyList) => made(list, 'key');

export const detailOf = (list: AnyList) => made(list, 'detail');

export const refOf = (value: object) => refs.get(value);
