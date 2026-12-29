import { z } from '@honeyglass/adx/zod';
import { id } from '@honeyglass/adx';
import { effect } from '../core/app.ts';
import { LIMITS } from '../core/files.limits.ts';
import { api } from '../core/server.ts';
import { releases } from './list.ts';
import { draftFile, drafts } from './notes/drafts.ts';
import { promote } from './promote.ts';
import { Release } from './release.schema.ts';
import { show } from './show.ts';

export const create = effect({
  description: 'builds a release from a commit',
  input: z.object({
    commit: z.string().describe('the commit to build, such as 4f2a91c'),
    notes: id().optional().describe('a notes draft to attach'),
  }),
  example: { commit: '4f2a91c' },
  values: { notes: drafts },
  replace: false,
  plan: {
    output: z.object({ app: z.string(), commit: z.string(), notes: z.string() }),
    run: async ({ app, commit, notes }) => {
      const draft = notes === undefined ? undefined : draftFile(app, notes, 'notes');
      return { app, commit, notes: (await draft?.text(LIMITS.noteBytes)) ?? '' };
    },
  },
  apply: {
    output: z.object({ release: Release }),
    run: async ({ app }, { act, planned }) => {
      const body = { commit: planned.commit, notes: planned.notes };
      const request = api.post(['apps', app, 'releases'], body);
      return { release: await act.send('the new release', request, Release) };
    },
    verify: () => releases.step(),
  },
  next: ({ release }) => [
    show.step({ release: release.id }),
    promote.step({ release: release.id }),
  ],
});
