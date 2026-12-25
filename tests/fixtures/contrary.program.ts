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
