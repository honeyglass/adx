import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const say = read({
  description: 'talks while it answers',
  output: z.object({ said: z.boolean() }),
  run: () => {
    console.log('a line of console.log');
    process.stdout.write('a write to stdout\n');
    return { said: true };
  },
});

const chatty = tool({ name: 'chatty', version: '0.1.0', description: 'x', commands: { say } });
await chatty.main();
await chatty.main();
