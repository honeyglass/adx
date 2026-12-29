import { z } from '@honeyglass/adx/zod';
import { list } from '../core/app.ts';
import { api } from '../core/server.ts';
import { Release } from './release.schema.ts';

const ReleaseListing = z.object({
  items: z.array(Release),
  nextCursor: z.string().optional(),
  total: z.number(),
});

export const releases = list({
  description: 'lists the releases of an app',
  input: z.object({
    state: z.enum(['built', 'live', 'retired']).optional().describe('only releases in this state'),
  }),
  item: Release,
  key: 'id',
  fields: ['state', 'author'],
  run: ({ app, state }, { page }) => {
    const query = { state, cursor: page.cursor, limit: page.size };
    return api.get(['apps', app, 'releases'], ReleaseListing, { query });
  },
});
