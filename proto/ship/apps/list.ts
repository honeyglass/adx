import { z } from '@honeyglass/adx/zod';
import { id, paged } from '@honeyglass/adx';
import { list } from '../core/app.ts';
import { api } from '../core/server.ts';

const App = z.object({
  key: id().describe('the app key, such as shop-web'),
  name: z.string().describe('the name people use'),
  team: z.string().describe('the team that owns it'),
});

export const apps = list({
  description: 'lists the apps you can release',
  global: false,
  item: App,
  key: 'key',
  fields: ['name', 'team'],
  run: async (_, { page }) => paged(await api.get(['apps'], z.array(App)), page),
});
