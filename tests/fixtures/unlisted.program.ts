// A tool whose handler writes, past adx, an answer with a step to a command no tool has, as a
// program: adx refuses such a step where it writes one, so only a program not built on adx names
// it, and the kit runs it. The write is synchronous, since process.exit() drops what a pipe has
// not yet taken.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const named = {
  ok: true,
  code: 'OK',
  action: 'none',
  state: 'Nothing was changed.',
  result: {},
  issues: [],
  next: [{ description: 'goes nowhere', command: 'hello nowhere' }],
};

const lost = read({
  description: 'answers',
  output: z.object({}),
  run: () => {
    writeSync(1, `${JSON.stringify(named)}\n`);
    return process.exit(0);
  },
});

await tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { lost } }).main();
