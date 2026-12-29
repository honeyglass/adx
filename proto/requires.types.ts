// What must not compile in requires.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import { requires } from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';
import { input, project, toValues } from './requires.ts';
import type { Fields } from './requires.ts';

const { effect } = project;

// A typo in requires of a named source does not compile, and the error stands at the source.
const typo: Source<Fields> = async ({ project }) =>
  // @ts-expect-error tema is no field the source reads
  project === undefined ? requires('project', 'tema') : toValues([]);

// A source written in `values` gets its fields from the command, and a typo stands at its line.
effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'm1', sprint: 's1' },
  values: {
    team: () => toValues(['web']),
    // @ts-expect-error tema is no field of this command
    milestone: ({ project }) =>
      project === undefined ? requires('project', 'tema') : toValues([]),
  },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});

// A typo in the fields a source always needs stands at its line too.
effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'm1', sprint: 's1' },
  values: {
    team: () => toValues(['web']),
    // @ts-expect-error tema is no field of this command
    milestone: requires(['project', 'tema'], async ({ project }) => toValues([project])),
  },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});

// A source that reads a field the command does not have does not compile where it is used.
const other: Source<{ region: string }> = ({ region }) =>
  region === undefined ? requires('region') : toValues([]);
effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'm1', sprint: 's1' },
  // @ts-expect-error region is no field of this command
  values: { team: () => toValues(['web']), milestone: other },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});

// requires without a field does not compile.
// @ts-expect-error requires takes at least one field
requires();

export { typo };
