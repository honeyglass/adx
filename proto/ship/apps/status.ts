import { z } from '@honeyglass/adx/zod';
import { read } from '../core/app.ts';
import { api } from '../core/server.ts';

const Status = z.object({ live: z.number(), frozen: z.number() });

export const status = read({
  description: 'counts the live releases of one app, or of all',
  global: { app: 'optional' },
  output: Status,
  run: ({ app }) => {
    const path = app === undefined ? ['status'] : ['apps', app, 'status'];
    return api.get(path, Status);
  },
});
