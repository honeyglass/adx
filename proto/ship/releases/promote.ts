import { z } from '@honeyglass/adx/zod';
import { id, keyOf } from '@honeyglass/adx';
import { effect } from '../core/app.ts';
import { Env } from '../core/env.schema.ts';
import * as shared from '../core/issues.ts';
import { api } from '../core/server.ts';
import { envValues } from '../core/sources.ts';
import * as codes from './issues.ts';
import { releases } from './list.ts';
import { Release } from './release.schema.ts';
import { rollback } from './rollback.ts';
import { show } from './show.ts';

export const promote = effect({
  description: 'makes a release live in an environment',
  input: z.object({
    release: id().describe('the release id'),
    env: z.string().describe('the environment to release to'),
  }),
  example: { release: 'r214', env: 'staging' },
  values: { release: keyOf(releases), env: envValues },
  replace: false,
  plan: {
    output: z.object({
      app: z.string(),
      release: z.string(),
      env: z.string(),
      previous: z.string().nullable(),
    }),
    run: async ({ app, release, env }, { refuse }) => {
      const target = await api.get(['apps', app, 'envs', env], Env);
      const path = ['apps', app, 'releases', release];
      const found = await api.get(path, Release, { on: { 404: undefined } });
      // both checks cost a request, so one answer names both
      const issues = [];
      if (target.frozen) issues.push(shared.frozen.at('env', `${env} is frozen`));
      if (found === undefined)
        issues.push(codes.noRelease.at('release', `${app} has no release ${release}`));
      if (found?.state === 'retired')
        issues.push(codes.retired.at('release', `${release} is retired`));
      const [first, ...more] = issues;
      if (first !== undefined) return refuse(first, ...more);
      return { app, release, env, previous: target.release ?? null };
    },
  },
  apply: {
    output: z.object({ live: Env }),
    run: async ({ app, release, env }, { act }) => {
      const request = api.put(['apps', app, 'envs', env, 'release'], { release });
      return { live: await act.send('the promotion', request, Env) };
    },
    verify: ({ release }) => show.step({ release }),
  },
  next: (_, { env }) => [rollback.step({ env })],
});
