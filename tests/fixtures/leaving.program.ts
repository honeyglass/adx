// A process that runs the stand-in program once through the port of adx and then ends as a tool
// does, with nothing left to do. The program starts a child that leaves its group and holds the
// output open, so the test sees that the process does not wait for that child.
// Its argument: the file the stand-in leaves the process id of that child in.
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = ''] = process.argv.slice(2);

await programs.run({
  args: [['away'], [process.execPath], [mark], ['']],
  inputs: [],
  output: 'none.txt',
  limit: 100,
  env: {},
  ms: 10_000,
  keep: 1_000,
  play: { file },
});
