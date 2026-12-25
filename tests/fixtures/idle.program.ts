import { z } from 'zod';
import { code, read, tool } from '@honeyglass/adx';

code('NEVER_RAISED', 'fix', 'Nothing raises this code');

const count = read({
  description: 'counts the friends',
  output: z.object({ friends: z.number() }),
  run: () => ({ friends: 0 }),
});

await tool({ name: 'idle', version: '0.1.0', description: 'counts', commands: { count } }).main();
