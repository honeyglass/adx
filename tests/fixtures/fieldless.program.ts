// A tool whose read refuses --fields alone, as adx did while a read without output took no
// --fields, so the kit's probe of --fields finds no list of fields to cut by. The refusal is
// written past adx, which now gives every read --fields.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const refusal = {
  ok: false,
  code: 'REFUSED',
  action: 'fix',
  state: 'Nothing was changed.',
  result: null,
  issues: [
    {
      code: 'UNKNOWN_OPTION',
      path: 'fields',
      message: 'show has no option --fields',
      hint: 'Use an option the command lists',
      next: [{ description: 'shows what show takes', command: 'fieldless schema show' }],
    },
  ],
  next: [],
};

if (process.argv.slice(2).join(' ') === 'show --fields') {
  writeSync(1, `${JSON.stringify(refusal)}\n`);
  process.exit(1);
}

const show = read({
  description: 'shows a greeting',
  example: {},
  output: z.object({ greeting: z.string() }),
  run: () => ({ greeting: 'hi' }),
});

await tool({ name: 'fieldless', version: '0.1.0', description: 'x', commands: { show } }).main();
