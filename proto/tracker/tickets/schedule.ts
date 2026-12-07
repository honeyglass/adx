import { z } from 'zod';
import { code, id, keyOf, needs } from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';
import { api, effect, Named } from '../core/tracker.ts';
import { tickets } from './list.ts';
import { show } from './show.ts';
import { Ticket } from './ticket.schema.ts';

const archived = code('PROJECT_ARCHIVED', 'ask', 'Ask an admin to restore the project');

// The server answers 410 for an archived project, which has no teams to list.
const teams: Source<{ project: string }> = async ({ project }, { refuse }) => {
  if (project === undefined) return needs('project');
  const all = await api.get(['projects', project, 'teams'], Named, { on: { 410: undefined } });
  if (all === undefined) return refuse(archived.at('project', `${project} is archived`));
  return all.map(t => ({ value: t.name, description: t.description }));
};

const milestones: Source<{ project: string; team: string }> = async ({ project, team }) => {
  if (project === undefined && team === undefined) return needs('project', 'team');
  if (project === undefined) return needs('project');
  if (team === undefined) return needs('team');
  const path = ['projects', project, 'teams', team, 'milestones'];
  return (await api.get(path, Named)).map(m => ({ value: m.name }));
};

export const schedule = effect({
  description: 'puts a ticket into a milestone',
  input: z.object({
    id: id().describe('the ticket key'),
    team: z.string().describe('a team of the project'),
    milestone: z.string().describe('a milestone of the team'),
  }),
  example: { id: 'CW-112', team: 'web', milestone: 'q3' },
  values: { id: keyOf(tickets), team: teams, milestone: milestones },
  replace: false,
  plan: ({ id, team, milestone }) => ({ id, team, milestone }),
  apply: async ({ project, id, milestone }, { act }) => {
    const path = ['projects', project, 'tickets', id];
    const request = api.patch(path, { milestone });
    return { ticket: await act.send('the scheduled ticket', request, Ticket) };
  },
  look: ({ id }) => show.step({ id }),
});
