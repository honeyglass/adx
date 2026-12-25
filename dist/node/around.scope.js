import { AsyncLocalStorage } from 'node:async_hooks';
const storage = new AsyncLocalStorage();
export const scope = {
    run: (key, value, work) => storage.run(new Map(storage.getStore()).set(key, value), work),
    get: key => storage.getStore()?.get(key),
};
