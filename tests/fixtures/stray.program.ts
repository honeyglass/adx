// A tool whose handler writes, past adx, an answer whose result holds a key its output does not
// declare, as a program: adx never sees that answer, so only the kit's answer schema can. The
// write is synchronous, since process.exit() drops what a pipe has not yet taken.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const HEAD = '"ok":true,"code":"OK","action":"none","state":"Nothing was changed.",';

const show = read({
  description: 'shows a greeting',
  example: {},
  output: z.object({ greeting: z.string() }),
  run: () => {
    writeSync(1, `{${HEAD}"result":{"greeting":"hi","extra":1},"issues":[],"next":[]}\n`);
    process.exit(0);
  },
});

const many = read({
  description: 'shows a greeting with more',
  example: {},
  output: z.object({ greeting: z.string() }),
  run: () => {
    writeSync(1, `{${HEAD}"result":{"greeting":"hi","extra":1,"more":2},"issues":[],"next":[]}\n`);
    process.exit(0);
  },
});

await tool({
  name: 'stray',
  version: '0.1.0',
  description: 'x',
  commands: { show, many },
}).main();
