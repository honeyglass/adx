// A tool whose handler of say writes, past adx, an answer that names the values of exact in
// other quotings of sh, as a program: adx writes every line of a step itself, so only a program
// not built on adx names such lines, and the kit reads each as the one call it is. The write is
// synchronous, since process.exit() drops what a pipe has not yet taken.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const lines = [
  'hello exact --value "C:\\path\\x"',
  'hello exact --value C:\\\\path\\\\x',
  "hello exact --value 'C:\\path\\x'",
  "hello ex\\\nact --value 'a#b~c'",
  'hello exact --value "a#b~c"',
];

const named = {
  ok: true,
  code: 'OK',
  action: 'none',
  state: 'Nothing was changed.',
  result: {},
  issues: [],
  next: lines.map(command => ({ description: 'takes the value', command })),
};

const exact = read({
  description: 'takes one of three values',
  input: z.object({ value: z.enum(['C:\\path\\x', 'a#b~c', 'a|b']) }),
  example: { value: 'a#b~c' },
  output: z.object({}),
  run: () => ({}),
});

const say = read({
  description: 'names commands',
  output: z.object({}),
  run: () => {
    writeSync(1, `${JSON.stringify(named)}\n`);
    return process.exit(0);
  },
});

await tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { exact, say } }).main();
