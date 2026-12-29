// What must and must not compile in tracker.
import { z } from '@honeyglass/adx/zod';
import { after, code, Written } from '@honeyglass/adx';
import { api, effect, read } from '../core/tracker.ts';
import { create } from '../tickets/create.ts';
import { tickets } from '../tickets/list.ts';
import { Ticket } from '../tickets/ticket.schema.ts';
import { whoami } from '../user/whoami.ts';

read({
  description: 'x',
  output: Ticket,
  // @ts-expect-error api.find is gone: get with on answers undefined for a 404
  run: ({ project }) => api.find(['projects', project, 'tickets', 'CW-112'], Ticket),
});
read({
  description: 'x',
  output: Ticket,
  // @ts-expect-error the query stands in the options: { query: { state } }
  run: ({ project }) => api.get(['projects', project, 'tickets'], Ticket, { state: 'open' }),
});
effect({
  description: 'x',
  replace: false,
  plan: { output: z.object({ project: z.string() }), run: ({ project }) => ({ project }) },
  apply: {
    output: z.object({ file: Written }),
    // @ts-expect-error act has no write: files are staged in plan only
    run: ({ project }, { act }) => ({ file: act.write(project) }),
    verify: () => tickets.step(),
  },
});
effect({
  description: 'x',
  replace: false,
  plan: { output: z.object({ project: z.string() }), run: ({ project }) => ({ project }) },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ project }, { act }) => {
      const request = api.post(['projects', project, 'tickets'], {});
      return { ticket: await act.send('the new ticket', request, Ticket) };
    },
    verify: () => tickets.step(),
  },
  // @ts-expect-error a dry run answers the plan only, so ticket may be missing
  text: result => result.ticket.id,
});
effect({
  description: 'x',
  replace: false,
  plan: { output: z.object({ project: z.string() }), run: ({ project }) => ({ project }) },
  // @ts-expect-error apply declares output, the schema of what it adds
  apply: { run: async () => ({}), verify: () => tickets.step() },
});
read({
  description: 'x',
  output: Ticket,
  // @ts-expect-error run must answer what output declares
  run: () => ({ id: 'CW-112' }),
});
effect({
  description: 'x',
  // @ts-expect-error plan's run must answer what plan.output declares
  plan: { output: z.object({ name: z.string() }), run: () => ({ name: 1 }) },
});
effect({
  description: 'x',
  replace: false,
  plan: { output: z.object({ project: z.string() }), run: ({ project }) => ({ project }) },
  apply: {
    output: z.object({ ticket: Ticket }),
    // @ts-expect-error apply's run must answer what apply.output declares
    run: () => ({ ticket: 1 }),
    verify: () => tickets.step(),
  },
});
effect({
  description: 'x',
  replace: false,
  plan: { output: z.object({}), run: () => ({}) },
  apply: {
    // @ts-expect-error apply's output is no z.object(), whose fields join plan's
    output: z.string(),
    run: async () => 'x',
    verify: () => tickets.step(),
  },
});
const answer = await create.invoke({ project: 'checkout-web', title: 'x', dryRun: true });
// @ts-expect-error an answer has no key requires; requires stands in a step of next
void answer.requires;

// A step across directories: `after` gets the answer of the real run and the input of the command.
after(create, ({ ticket }, { project }) => [tickets.step({ project, state: ticket.state })]);
// @ts-expect-error tikcet is no field of the answer of create
after(create, ({ tikcet }) => [tickets.step({ state: tikcet })]);
// @ts-expect-error whoami takes no project
after(whoami, (_, { project }) => [tickets.step({ project })]);

// A step across directories after a code: a function that gets nothing and answers the steps.
const noAccount = code('NO_ACCOUNT', 'ask', 'Ask an admin for an account');
after(noAccount, () => [whoami.step()]);
// @ts-expect-error a code gives its function no result and no input
after(noAccount, (_, { project }) => [tickets.step({ project })]);
// @ts-expect-error an after takes the code, not its name
after('NO_ACCOUNT', () => [whoami.step()]);
// @ts-expect-error an after stands for a code, not for one issue of it
after(noAccount.issue('The token names no account'), () => [whoami.step()]);
// @ts-expect-error titel is no field of create
after(noAccount, () => [create.step({ titel: 'x' })]);
