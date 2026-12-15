// What must and must not compile in tracker.
import { z } from 'zod';
import { after, code, hint, step, Written } from '@honeyglass/adx';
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
  output: z.object({ project: z.string() }),
  applied: z.object({ file: Written }),
  replace: false,
  plan: ({ project }) => ({ project }),
  // @ts-expect-error act has no write: files are staged in plan only
  apply: ({ project }, { act }) => ({ file: act.write(project) }),
  verify: () => tickets.step(),
});
effect({
  description: 'x',
  output: z.object({ project: z.string() }),
  applied: z.object({ ticket: Ticket }),
  replace: false,
  plan: ({ project }) => ({ project }),
  apply: async ({ project }, { act }) => {
    const request = api.post(['projects', project, 'tickets'], {});
    return { ticket: await act.send('the new ticket', request, Ticket) };
  },
  verify: () => tickets.step(),
  // @ts-expect-error a dry run answers the plan only, so ticket may be missing
  text: result => result.ticket.id,
});
effect({
  description: 'x',
  replace: false,
  plan: ({ project }) => ({ project }),
  // @ts-expect-error apply returns an object, which adx merges into the plan
  apply: () => 5,
  verify: () => tickets.step(),
});
read({
  description: 'x',
  output: Ticket,
  // @ts-expect-error run must answer what output declares
  run: () => ({ id: 'CW-112' }),
});
effect({
  description: 'x',
  output: z.object({ name: z.string() }),
  // @ts-expect-error plan must answer what output declares
  plan: () => ({ name: 1 }),
});
effect({
  description: 'x',
  output: z.object({ project: z.string() }),
  applied: z.object({ ticket: Ticket }),
  replace: false,
  plan: ({ project }) => ({ project }),
  // @ts-expect-error apply must answer what applied declares
  apply: () => ({ ticket: 1 }),
  verify: () => tickets.step(),
});
effect({
  description: 'x',
  output: z.object({}),
  // @ts-expect-error applied is the schema of an object
  applied: z.string(),
  plan: () => ({}),
});
// What compiles: an effect without applied keeps the type of its apply, as nothing or an interface.
interface Sent {
  id: string;
}
const sent = async (): Promise<Sent> => ({ id: 'CW-112' });
effect({
  description: 'x',
  replace: false,
  plan: ({ project }) => ({ project }),
  apply: async () => {},
  verify: () => tickets.step(),
});
effect({
  description: 'x',
  replace: false,
  plan: ({ project }) => ({ project }),
  apply: async () => sent(),
  verify: () => tickets.step(),
});
const answer = await create.invoke({ project: 'checkout-web', title: 'x' }, { dryRun: true });
// @ts-expect-error a refusal carries issues only; requires stands in a step of next
void answer.requires;

// A step across directories: `after` gets the answer of the real run and the input of the command.
after(create, ({ ticket }, { project }) => [tickets.step({ project, state: ticket.state })]);
// @ts-expect-error tikcet is no field of the answer of create
after(create, ({ tikcet }) => [tickets.step({ state: tikcet })]);
// @ts-expect-error whoami takes no project
after(whoami, (_, { project }) => [tickets.step({ project })]);

// A hint across directories: a code, and a function that answers the step to the command that helps.
const noAccount = code('NO_ACCOUNT', 'ask', 'Ask an admin for an account');
hint(noAccount, () => whoami.step());
// @ts-expect-error a hint names a command, and a step for the person has none
hint(noAccount, () => step('ask an admin'));
// @ts-expect-error a hint takes the code, not its name
hint('NO_ACCOUNT', () => whoami.step());
// @ts-expect-error a hint stands for a code, not for one issue of it
hint(noAccount.issue(), () => whoami.step());
// @ts-expect-error titel is no field of create
hint(noAccount, () => create.step({ titel: 'x' }));
