import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = ''] = process.argv.slice(2);

await programs.run({
  args: [['away'], [process.execPath], [mark], ['']],
  inputs: [],
  target: 'none.txt',
  limit: 100,
  env: {},
  ms: 10_000,
  keep: 1_000,
  play: { file },
});
