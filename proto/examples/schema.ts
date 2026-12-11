// Guide, "The tool explains itself": hello names its skill, and adx answers the rest.
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  commands: { greet },
  start: () => [greet.step()],
});

if (import.meta.main) await hello.main();
