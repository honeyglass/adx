// Guide, "Errors you did not map": a refusal from apply, for a server that says no. It concerns
// no field. The command expects the status 409 of its send, so `on` maps it, as for `get`.
import { z } from '@honeyglass/adx/zod';
import { code, id, keyOf } from '@honeyglass/adx';
import { api, effect } from '../core/tracker.ts';
import { tickets } from './list.ts';
import { show } from './show.ts';
import { Ticket } from './ticket.schema.ts';

const stillOpen = code('STILL_OPEN', 'retry', 'Look at the ticket, then close it again');

export const close = effect({
  description: 'closes one ticket',
  input: z.object({ id: id().describe('the ticket id') }),
  example: { id: 'CW-112' },
  values: { id: keyOf(tickets) },
  replace: false,
  plan: {
    output: z.object({ id: z.string(), state: z.literal('closed') }),
    run: ({ id }) => ({ id, state: 'closed' as const }),
  },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ project, id }, { act, refuse }) => {
      const request = api.patch(['projects', project, 'tickets', id], { state: 'closed' });
      const ticket = await act.send('the closed ticket', request, Ticket, {
        on: { 409: undefined },
      });
      return ticket === undefined ? refuse(stillOpen.issue(`${id} is still open`)) : { ticket };
    },
    verify: ({ id }) => show.step({ id }),
  },
});
