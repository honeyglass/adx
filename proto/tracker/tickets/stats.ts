import { z } from '@honeyglass/adx/zod';
import { api, read } from '../core/tracker.ts';

const Stats = z.object({ open: z.number(), closed: z.number() });

export const stats = read({
  description: 'counts the tickets of one project, or of all',
  global: { project: 'optional' },
  output: Stats,
  run: ({ project }) => {
    const path = project === undefined ? ['stats'] : ['projects', project, 'stats'];
    return api.get(path, Stats);
  },
});
