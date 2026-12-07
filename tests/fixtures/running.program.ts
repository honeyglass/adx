// A process that runs the stand-in program through the port of adx and does not end by itself:
// the test interrupts it, or it exits while the run is live, and the test reads what is left.
// Its arguments: the file the stand-in leaves its directory in, and `exit` to end itself once the
// test has left a file beside that one, named with `.go` at its end.
import { existsSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = '', way] = process.argv.slice(2);

if (way === 'exit') {
  const timer = setInterval(() => {
    if (existsSync(`${mark}.go`) === false) return;
    clearInterval(timer);
    process.exit(3);
  }, 20);
}

await programs.run({
  args: [['hang'], [mark]],
  inputs: [],
  output: 'none.txt',
  limit: 100,
  env: {},
  ms: 60_000,
  keep: 1_000,
  play: { file },
});
