import { writeSync } from 'node:fs';
import process from 'node:process';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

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
