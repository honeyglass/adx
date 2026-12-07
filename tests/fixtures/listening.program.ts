// A process with a listener of its own for a signal, which runs the stand-in program through the
// port of adx. The test sends it the signal and reads how it ended.
// Its arguments: the file the stand-in leaves its directory in; the listener, `once` or `alone`;
// `before`, `during` or `between`: whether the listener is added before the run begins, after,
// or between the starts of two runs, the second leaving its directory in the file with a `2` added;
// `add` or `prepend`: whether the listener is added after the others or put first; and the
// signal, SIGINT or SIGTERM.
// `once`: a listener taken away as it is called, which cleans up for a while and lets the process
// end by itself, with exit code 0. `alone`: a listener that sends the signal again when it is
// the only listener left, as the library signal-exit does, so the process ends by the signal.
// Each signal the listener hears adds a letter to `.heard`.
import { appendFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { programs } from '@honeyglass/adx/node';

const file = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));
const [mark = '', listener, when, how, given] = process.argv.slice(2);
const signal = given === 'SIGTERM' ? 'SIGTERM' : 'SIGINT';

const cleanUp = () => {
  appendFileSync(`${mark}.heard`, 'x');
  setTimeout(() => writeFileSync(`${mark}.cleaned`, ''), 200);
};

const alone = () => {
  appendFileSync(`${mark}.heard`, 'x');
  if (process.listenerCount(signal) > 1) return;
  process.off(signal, alone);
  process.kill(process.pid, signal);
};

const listen = () => {
  if (listener === 'once' && how === 'prepend') process.prependOnceListener(signal, cleanUp);
  else if (listener === 'once') process.once(signal, cleanUp);
  else if (how === 'prepend') process.prependListener(signal, alone);
  else process.on(signal, alone);
};

const run = (where: string) =>
  programs.run({
    args: [['hang'], [where]],
    inputs: [],
    output: 'none.txt',
    limit: 100,
    env: {},
    ms: 60_000,
    keep: 1_000,
    play: { file },
  });

if (when === 'before') listen();
const running = [run(mark)];
// the run has begun, so adx listens by now
if (when === 'during') listen();
if (when === 'between') {
  listen();
  running.push(run(`${mark}2`));
}
await Promise.all(running);
