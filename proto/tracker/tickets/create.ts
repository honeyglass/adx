import { z } from 'zod';
import { multiline, requires } from '@honeyglass/adx';
import { api, effect, Named } from '../core/tracker.ts';
import { tickets } from './list.ts';
import { show } from './show.ts';
import { Ticket } from './ticket.schema.ts';

export const create = effect({
  description: 'files a new ticket',
  input: z.object({
    title: z.string().describe('the one-line title'),
    body: multiline().default('').describe('the description, Markdown'),
    label: z.array(z.string()).default([]).describe('a label; may repeat'),
  }),
  example: { title: 'Pay button overlaps the footer', label: ['bug'] },
  values: {
    label: async ({ project }) => {
      if (project === undefined) return requires('project');
      const all = await api.get(['projects', project, 'labels'], Named);
      return all.map(l => ({ value: l.name, description: l.description }));
    },
  },
  replace: false,
  plan: {
    output: z.object({ project: z.string(), title: z.string(), labels: z.array(z.string()) }),
    run: ({ project, title, label }) => ({ project, title, labels: label }),
  },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ project, title, body, label }, { act }) => {
      const data = { title, body, labels: label };
      const request = api.post(['projects', project, 'tickets'], data);
      return { ticket: await act.send('the new ticket', request, Ticket) };
    },
    verify: () => tickets.step(),
  },
  next: ({ ticket }) => [show.step({ id: ticket.id })],
});
