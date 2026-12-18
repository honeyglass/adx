// A source names every field that is surely missing, in one `requires`.
import { z } from 'zod';
import { global, id, requires, tool } from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';

const project = global({
  input: z.object({ project: id().describe('the project key') }),
  example: { project: 'checkout-web' },
});
const { effect } = project;

const toValues = (names: string[]) => names.map(value => ({ value }));

// A named source says which fields it reads, with the type `Source`.
type Fields = { project: string; team: string };

// Both fields are surely missing: one answer names both.
const milestones: Source<Fields> = async ({ project, team }) => {
  if (project === undefined && team === undefined) return requires('project', 'team');
  if (project === undefined) return requires('project');
  if (team === undefined) return requires('team');
  return toValues([`${project}/${team}/m1`]);
};

// Whether the second field is needed depends on the first: name only what is surely missing.
const sprints: Source<Fields> = async ({ project, team }) => {
  if (project === undefined) return requires('project');
  if (project === 'shop' && team === undefined) return requires('team');
  return toValues(['s1']);
};

const input = z.object({
  team: id().describe('the team key'),
  milestone: z.string().describe('a milestone of the team'),
  sprint: z.string().describe('a sprint'),
});

const schedule = effect({
  description: 'puts a ticket into a milestone',
  input,
  example: { team: 'web', milestone: 'checkout-web/web/m1', sprint: 's1' },
  values: {
    team: () => toValues(['web']),
    milestone: milestones,
    sprint: sprints,
  },
  plan: {
    output: z.object({ project: z.string(), team: z.string(), milestone: z.string() }),
    run: ({ project, team, milestone }) => ({ project, team, milestone }),
  },
});

export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads and files tickets',
  global: project,
  commands: { ticket: { schedule } },
});

export { input, project, toValues };
export type { Fields };
