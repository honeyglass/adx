// Where the notes drafts of an app lie in the data directory, and which exist.
import { needs } from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';
import { home } from '../../core/home.ts';

// `at` is the field that names the draft: `name` of notes draft, `notes` of create.
export const draftFile = (app: string, name: string, at: string) =>
  home.file(`notes/${app}/${name}.md`, { at, as: 'draft' });

export const draftNames = async (app: string) =>
  (await home.list(`notes/${app}`, '.md', { at: home, as: 'draft' })).map(f => f.stem);

export const draftChoices: Source<{ app: string }> = async ({ app }) =>
  app === undefined ? needs('app') : (await draftNames(app)).map(value => ({ value }));
