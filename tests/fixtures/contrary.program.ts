// A tool whose handlers write, past adx, a success whose action is fix, as a program: the exit
// code follows the action alone, so `show`, which exits 0, and `crash`, which exits 2, are each a
// finding of exit codes, whatever ok says, and `crash` did not break, since it answered.
// The write is synchronous, since process.exit() drops what a pipe has not yet taken.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const answer = {
  ok: true,
  code: 'OK',
  action: 'fix',
  state: 'Nothing was changed.',
  result: {},
  issues: [],
  next: [],
};

const exitingWith = (code: number) => () => {
  writeSync(1, `${JSON.stringify(answer)}\n`);
  process.exit(code);
};

const show = read({
  description: 'shows nothing',
  example: {},
  output: z.object({}),
  run: exitingWith(0),
});

const crash = read({
  description: 'shows nothing and exits 2',
  example: {},
  output: z.object({}),
  run: exitingWith(2),
});

await tool({
  name: 'contrary',
  version: '0.1.0',
  description: 'x',
  commands: { show, crash },
}).main();
