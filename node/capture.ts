import { AsyncLocalStorage } from 'node:async_hooks';
import { Console } from 'node:console';
import process from 'node:process';
import { Writable } from 'node:stream';
import { $try } from '@honeyglass/utils/ts';

type Lines = { out: string[]; err: string[] };

const lines = new AsyncLocalStorage<Lines>();

const capturing = { calls: 0, original: globalThis.console };

export async function captured<Returned>(work: () => Promise<Returned>) {
  const caught: Lines = { out: [], err: [] };
  if (capturing.calls === 0) {
    capturing.original = globalThis.console;
    globalThis.console = new Console({ stdout: sink('out'), stderr: sink('err') });
  }
  capturing.calls += 1;
  const { data, error } = await $try(() => lines.run(caught, work));
  capturing.calls -= 1;
  if (capturing.calls === 0) globalThis.console = capturing.original;
  if (error !== null) throw error;
  return { data, out: caught.out.join(''), err: caught.err.join('') };
}

const sink = (stream: keyof Lines) =>
  new Writable({
    decodeStrings: false,
    write(chunk: string, _encoding, done) {
      const call = lines.getStore();
      if (call === undefined) process[stream === 'out' ? 'stdout' : 'stderr'].write(chunk);
      else call[stream].push(chunk);
      done();
    },
  });
