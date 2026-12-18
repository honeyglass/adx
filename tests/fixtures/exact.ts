// The tool of quoting.program.ts and unquoted.program.ts: its handler of say writes, past adx, an
// answer that names the given lines, each a call of exact, so a program not built on adx names
// lines adx never writes, and the kit reads each. The write is synchronous, since process.exit()
// drops what a pipe has not yet taken.
import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

/** @param lines - the lines say names, each with the description `takes the value` */
export const exactly = (lines: readonly string[]) => {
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
  return tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { exact, say } });
};
