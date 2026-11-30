// A process with a SIGINT listener of its own, which runs the stand-in program once through the
// port of adx. The test interrupts it and reads how it ended.
// Its arguments: the file the stand-in leaves its folder in; the listener, `once` or `alone`;
// and `before` or `during`, whether the listener is added before the run begins or after.
// `once`: a listener added with process.once, which cleans up for a while and lets the process
// end by itself, with exit code 0. `alone`: a listener that sends the signal again when it is
// the only listener left, as the library signal-exit does, so the process ends by the signal.
// Each SIGINT the listener hears adds a letter to `.heard`.
import { appendFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = '', listener, when] = process.argv.slice(2);

const cleanUp = () => {
  appendFileSync(`${mark}.heard`, 'x');
  setTimeout(() => writeFileSync(`${mark}.cleaned`, ''), 200);
};

const alone = () => {
  appendFileSync(`${mark}.heard`, 'x');
  if (process.listenerCount('SIGINT') > 1) return;
  process.off('SIGINT', alone);
  process.kill(process.pid, 'SIGINT');
};

const listen = () => {
  if (listener === 'once') process.once('SIGINT', cleanUp);
  else process.on('SIGINT', alone);
};

if (when === 'before') listen();
const running = programs.run({
  args: [['hang'], [mark]],
  put: [],
  take: 'none.txt',
  limit: 100,
  env: {},
  ms: 60_000,
  keep: 1_000,
  play: { file },
});
// the run has begun, so adx listens by now
if (when === 'during') listen();
await running;
