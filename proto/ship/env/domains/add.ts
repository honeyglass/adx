import { z } from '@honeyglass/adx/zod';
import { effect } from '../../core/app.ts';
import { api } from '../../core/server.ts';
import { envValues } from '../../core/sources.ts';
import * as codes from '../issues.ts';
import { Domain } from './domain.schema.ts';
import { domains } from './list.ts';

export const add = effect({
  description: 'serves an environment under one more host name',
  input: z.object({
    env: z.string().describe('the environment'),
    host: z.string().describe('the host name, such as beta.shop.example.com'),
  }),
  example: { env: 'staging', host: 'beta.shop.example.com' },
  values: { env: envValues },
  replace: false,
  plan: {
    output: z.object({ env: z.string(), host: z.string() }),
    run: async ({ app, env, host }, { refuse }) => {
      if (/^[a-z0-9.-]+$/.test(host) === false)
        return refuse(codes.badHost.at('host', `${host} is no host name`));
      const served = await api.get(['apps', app, 'envs', env, 'domains'], z.array(Domain));
      return served.some(d => d.host === host)
        ? refuse(codes.hostTaken.at('host', `${env} already serves ${host}`))
        : { env, host };
    },
  },
  apply: {
    output: z.object({ domain: Domain }),
    run: async ({ app, env, host }, { act }) => {
      const request = api.post(['apps', app, 'envs', env, 'domains'], { host });
      return { domain: await act.send('the new host name', request, Domain) };
    },
    verify: ({ env }) => domains.step({ env }),
  },
});
