// The lists two features need: the apps, and the environments of one app.
import { z } from '@honeyglass/adx/zod';
import { requires } from '@honeyglass/adx';
import { api } from './server.ts';

const Named = z.array(z.object({ name: z.string(), description: z.string().default('') }));

// An app is called by its key; its name only says which app that is.
export const appValues = async () => {
  const apps = await api.get(['apps'], z.array(z.object({ key: z.string(), name: z.string() })));
  return apps.map(a => ({ value: a.key, description: a.name }));
};

export const envValues = requires(['app'], async ({ app }) => {
  const all = await api.get(['apps', app, 'envs'], Named);
  return all.map(e => ({ value: e.name, description: e.description }));
});
