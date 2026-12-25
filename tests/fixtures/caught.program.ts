import { appendFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = '', first = '1'] = process.argv.slice(2);

const run = (name: string) =>
  programs.run({
    args: [['hang'], [`${mark}.${name}`]],
    inputs: [],
    target: 'none.txt',
    limit: 100,
    env: {},
    ms: 60_000,
    keep: 1_000,
    play: { file },
  });

let second: Promise<unknown> | undefined;
process.on('SIGINT', () => {
  appendFileSync(`${mark}.heard`, 'x');
  setImmediate(() => {
    second ??= run('second');
  });
});

await Promise.all(Array.from({ length: Number(first) }, (_, index) => run(`first${index}`)));
await second;
