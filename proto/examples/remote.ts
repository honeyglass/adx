// Guide, "Wrapping a remote API": one ticket, read through a remote that checks each response.
import { z } from 'zod';
import { bearer, code, envUrl, id, multiline, read, remote, tool } from '@honeyglass/adx';

export const api = remote('tracker', {
  label: 'the tracker',
  url: envUrl('TRACKER_URL', 'https://tracker.example.com/api'),
  auth: bearer('TRACKER_TOKEN'),
});

export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});

const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use the id of a ticket of that project');

const show = read({
  description: 'shows one ticket in full',
  input: z.object({
    project: z.string().describe('the project key, such as checkout-web'),
    id: z.string().describe('the ticket id'),
  }),
  example: { project: 'checkout-web', id: 'CW-112' },
  output: Ticket,
  run: async ({ project, id }, { refuse }) => {
    const path = ['projects', project, 'tickets', id];
    const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
    return ticket ?? refuse(noTicket.at('id', `${project} has no ticket ${id}`));
  },
});

export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads the tickets of a project',
  remotes: [api],
  commands: { ticket: { show } },
});

if (import.meta.main) await tracker.main();
