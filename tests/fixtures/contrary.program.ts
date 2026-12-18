// A tool whose handler writes, past adx, a success whose action is fix, as a program: the exit
// code follows the action alone, so its exit code 0 is a finding of exit codes, whatever ok says.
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

const show = read({
  description: 'shows nothing',
  example: {},
  output: z.object({}),
  run: () => {
    writeSync(1, `${JSON.stringify(answer)}\n`);
    process.exit(0);
  },
});

await tool({ name: 'contrary', version: '0.1.0', description: 'x', commands: { show } }).main();
