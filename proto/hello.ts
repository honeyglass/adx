import { z } from '@honeyglass/adx/zod';
import { read, tool } from '@honeyglass/adx';

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    greet: read({
      description: 'greets one person',
      input: z.object({ name: z.string().describe('who to greet') }),
      example: { name: 'Ada' },
      output: z.object({ greeting: z.string() }),
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
    }),
  },
});

if (import.meta.main) await hello.main();
