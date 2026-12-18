// A tool whose handlers write to stdout past adx: an answer of their own that names a line that
// is no plain call, text in place of an answer, and text beside adx's answer, each with
// characters that do not show, so the test sees the kit's findings quote what the tool wrote.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

// adx moves a write to process.stdout during a call to stderr, so the text goes to the file of
// stdout itself, and the program ends before adx writes an answer after it.
const endWith = (text: string) => {
  writeSync(1, text);
  return process.exit(0);
};

const named = {
  ok: true,
  code: 'OK',
  action: 'none',
  state: 'Nothing was changed.',
  result: {},
  issues: [],
  next: [{ description: 'pipes', command: 'raw x | cat' }],
};

const show = read({
  description: 'names a line that is no plain call',
  example: {},
  output: z.object({}),
  run: () => endWith(`${JSON.stringify(named)}\n`),
});

const junk = read({
  description: 'answers no JSON',
  example: {},
  output: z.object({}),
  run: () => endWith('ok\u202e\x1b[31m\n'),
});

const chat = read({
  description: 'talks beside its answer',
  example: {},
  output: z.object({ said: z.boolean() }),
  run: () => {
    writeSync(1, 'note\u202e\n');
    return { said: true };
  },
});

await tool({
  name: 'raw',
  version: '0.1.0',
  description: 'x',
  commands: { show, junk, chat },
}).main();
