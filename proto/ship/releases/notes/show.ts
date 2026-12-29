import { z } from '@honeyglass/adx/zod';
import { id, multiline } from '@honeyglass/adx';
import { read } from '../../core/app.ts';
import { LIMITS } from '../../core/files.limits.ts';
import { draftFile, drafts } from './drafts.ts';

export const show = read({
  description: 'shows one notes draft',
  input: z.object({ name: id().describe('the name of the draft') }),
  example: { name: 'spring' },
  values: { name: drafts },
  output: z.object({
    name: z.string().describe('the name of the draft'),
    text: multiline().describe('the notes, Markdown'),
  }),
  run: async ({ app, name }) => ({
    name,
    text: await draftFile(app, name, 'name').text(LIMITS.noteBytes),
  }),
});
