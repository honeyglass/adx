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
  target: 'none.txt',
  limit: 100,
  env: {},
  ms: 60_000,
  keep: 1_000,
  play: { file },
});
