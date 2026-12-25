import { AsyncLocalStorage } from 'node:async_hooks';
import type { Scope } from '#core';

const storage = new AsyncLocalStorage<ReadonlyMap<object, unknown>>();

export const scope: Scope = {
  run: (key, value, work) => storage.run(new Map(storage.getStore()).set(key, value), work),
  get: key => storage.getStore()?.get(key),
};
