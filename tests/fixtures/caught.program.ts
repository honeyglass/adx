// A process that hears SIGINT itself and goes on. It runs the stand-in program through the port
// of adx, as many times at once as its second argument says, and once more as soon as it hears
// the interrupt, before the runs the interrupt closed have ended. So the test interrupts the
// first runs and ends the process in the next one.
// Its arguments: the file each run adds its own name to, for what the stand-in leaves there,
// and the number of the first runs. Each SIGINT the process hears adds a letter to `.heard`.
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
    output: 'none.txt',
    limit: 100,
    env: {},
    ms: 60_000,
    keep: 1_000,
    play: { file },
  });

let second: Promise<unknown> | undefined;
process.on('SIGINT', () => {
  appendFileSync(`${mark}.heard`, 'x');
  // after the listeners of this signal, and before the exit of a program it ended is seen
  setImmediate(() => {
    second ??= run('second');
  });
});

await Promise.all(Array.from({ length: Number(first) }, (_, index) => run(`first${index}`)));
await second;
