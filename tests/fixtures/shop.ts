// The tool \`shop\` of remote.api.spec.ts: a remote with a token, and commands that read and send.
// Its tests run it as a program, outside the test kit, so it reaches a local server. The hosts
// its URL may name come from SHOP_HOSTS, so a test lists its server; a real tool writes them.
// \`stockroom\` has limits of its own, and \`web\` reads the open web, where no local server lies.
import { z } from 'zod';
import {
  after,
  bearer,
  code,
  cwd,
  effect,
  envUrl,
  failed,
  read,
  remote,
  requires,
  root,
  tool,
  Written,
} from '@honeyglass/adx';

export const api = remote('shop', {
  label: 'the shop',
  url: envUrl(
    'SHOP_URL',
    'https://shop.example.com/api',
    (process.env.SHOP_HOSTS ?? '').split(',').filter(host => host !== ''),
  ),
  auth: bearer('SHOP_TOKEN'),
});

const hosts = (process.env.SHOP_HOSTS ?? '').split(',').filter(host => host !== '');

export const stockroom = remote('stockroom', {
  label: 'the stockroom',
  url: envUrl('STOCKROOM_URL', 'https://stockroom.example.com', hosts),
  timeout: 1_000,
  bytes: 10,
});

export const web = remote('web', { label: 'the web', public: true });

export const Item = z.object({ id: z.string(), name: z.string() });

export const noItem = code('ITEM_NOT_FOUND', 'fix', 'Use an id the shop knows');
export const stillOpen = code('STILL_OPEN', 'fix', 'Wait until the item is free');

export const show = read({
  description: 'shows one item',
  input: z.object({ id: z.string() }),
  example: { id: 'a1' },
  output: Item,
  run: async ({ id }, { refuse }) => {
    const item = await api.get(['items', id], Item, { on: { 404: undefined } });
    return item ?? refuse(noItem.at('id', `the shop has no item ${id}`));
  },
});

export const search = read({
  description: 'finds items',
  input: z.object({ q: z.string() }),
  example: { q: 'pen' },
  output: z.array(Item),
  run: ({ q }) => api.get(['items'], z.array(Item), { query: { q, limit: 5, cursor: undefined } }),
});

export const create = effect({
  description: 'adds an item',
  input: z.object({ name: z.string() }),
  example: { name: 'pen' },
  replace: false,
  plan: {
    output: z.object({ name: z.string() }),
    run: ({ name }) => ({ name }),
  },
  apply: {
    output: z.object({ item: Item }),
    run: async ({ name }, { act }) => ({
      item: await act.send('the new item', api.post(['items'], { name }), Item),
    }),
    verify: ({ name }) => search.step({ q: name }),
  },
});

export const close = effect({
  description: 'closes an item',
  input: z.object({ id: z.string() }),
  example: { id: 'a1' },
  replace: false,
  plan: {
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  },
  apply: {
    output: z.object({ item: Item }),
    run: async ({ id }, { act, refuse }) => {
      await act.send(
        'the note',
        api.post(['items', id, 'notes'], { text: 'closing' }),
        z.unknown(),
      );
      const request = api.patch(['items', id], { state: 'closed' });
      const item = await act.send('the closed item', request, Item, { on: { 409: undefined } });
      return item === undefined ? refuse(stillOpen.issue(`${id} is still open`)) : { item };
    },
    verify: ({ id }) => show.step({ id }),
  },
});

export const remove = effect({
  description: 'removes an item',
  input: z.object({ id: z.string() }),
  example: { id: 'a1' },
  replace: false,
  plan: {
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  },
  apply: {
    output: z.object({ item: Item.nullable() }),
    run: async ({ id }, { act }) => ({
      item: await act.send('the removed item', api.delete(['items', id]), Item, {
        on: { 204: null },
      }),
    }),
    verify: ({ id }) => show.step({ id }),
  },
});

export const pick = read({
  description: 'picks an item',
  input: z.object({ id: z.string() }),
  example: { id: 'a1' },
  values: {
    id: async () => (await api.get(['ids'], z.array(z.string()))).map(value => ({ value })),
  },
  output: z.object({ id: z.string() }),
  run: ({ id }) => ({ id }),
});

export const move = read({
  description: 'moves an item to a slot',
  input: z.object({ shelf: z.string().optional(), slot: z.string() }),
  example: { shelf: 'top', slot: 's1' },
  values: {
    shelf: async () => (await api.get(['shelves'], z.array(z.string()))).map(value => ({ value })),
    slot: ({ shelf }) => (shelf === undefined ? requires('shelf') : [{ value: 's1' }]),
  },
  output: z.object({ slot: z.string() }),
  run: ({ slot }) => ({ slot }),
});

export const work = root('work', cwd, { description: 'holds the files of the test' });

export const stock = effect({
  description: 'stocks an item and tells the shop',
  input: z.object({ name: z.string() }),
  example: { name: 'pen' },
  plan: {
    output: Written,
    run: ({ name }, { files }) =>
      files.write(work.file(`${name}.json`, { at: 'name', label: 'item' }), '{}'),
  },
  apply: {
    output: z.object({ item: Item }),
    run: async ({ name }, { act }) => ({
      item: await act.send('the stock', api.post(['items'], { name }), Item),
    }),
    verify: ({ name }) => search.step({ q: name }),
  },
});

export const migrate = effect({
  description: 'migrates the shop',
  replace: false,
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
  apply: {
    output: z.object({}),
    run: async (_, { act }) => {
      await act.send('the note', api.post(['notes'], { text: 'migrating' }), z.unknown());
      throw failed('The migration ran up to step 3.', new Error('step 4 broke'));
    },
    verify: () => search.step({ q: 'migration' }),
  },
});

export const reserve = effect({
  description: 'reserves an item',
  input: z.object({ id: z.string() }),
  example: { id: 'a1' },
  replace: false,
  plan: {
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  },
  apply: {
    output: z.object({}),
    run: ({ id }, { refuse }) => refuse(noItem.at('id', `the shop has no item ${id}`)),
    verify: ({ id }) => show.step({ id }),
  },
});

export const weigh = effect({
  description: 'weighs an item',
  replace: false,
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
  apply: {
    output: z.object({}),
    run: async (_, { act }) => {
      await act.send('the weight', api.post(['weights'], {}), z.unknown());
      return {};
    },
    verify: () => search.step({ q: 'weight' }),
  },
});

export const count = read({
  description: 'counts the stock',
  output: z.unknown(),
  run: () => stockroom.get(['count'], z.unknown()),
});

export const fetch = read({
  description: 'reads a page of the web',
  input: z.object({ address: z.string() }),
  example: { address: 'https://shop.example.com/' },
  output: z.object({ text: z.string() }),
  run: async ({ address }) => ({ text: await web.get(address, 'text', { at: 'address' }) }),
});

export const shop = tool({
  name: 'shop',
  version: '1.0.0',
  description: 'sells things',
  roots: [work],
  remotes: [api, stockroom, web],
  commands: {
    show,
    search,
    create,
    close,
    remove,
    pick,
    move,
    stock,
    migrate,
    reserve,
    weigh,
    count,
    fetch,
  },
  next: [
    after(noItem, () => [pick.step().carry('id')]),
    after(stillOpen, () => [search.step({ q: 'open' })]),
  ],
});
