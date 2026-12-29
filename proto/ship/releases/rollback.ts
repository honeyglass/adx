import { z } from '@honeyglass/adx/zod';
import { effect } from '../core/app.ts';
import { Env } from '../core/env.schema.ts';
import { api } from '../core/server.ts';
import { envValues } from '../core/sources.ts';
import * as codes from './issues.ts';
import { releases } from './list.ts';

export const rollback = effect({
  description: 'puts the release that was live before back',
  input: z.object({ env: z.string().describe('the environment to roll back') }),
  example: { env: 'staging' },
  values: { env: envValues },
  replace: false,
  plan: {
    output: z.object({ app: z.string(), env: z.string(), from: z.string(), to: z.string() }),
    run: async ({ app, env }, { refuse }) => {
      const { release, previous } = await api.get(['apps', app, 'envs', env], Env);
      if (release === undefined) return refuse(codes.noPrevious.at('env', `${env} has no release`));
      return previous === undefined
        ? refuse(codes.noPrevious.at('env', `${env} had no release before ${release}`))
        : { app, env, from: release, to: previous };
    },
  },
  apply: {
    output: z.object({ live: Env }),
    run: async ({ app, env }, { act, planned }) => {
      const request = api.put(['apps', app, 'envs', env, 'release'], { release: planned.to });
      return { live: await act.send('the rollback', request, Env) };
    },
    verify: () => releases.step({ state: 'live' }),
  },
});
