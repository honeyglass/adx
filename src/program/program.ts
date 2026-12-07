/**
 * A program a tool declares and runs: found at its paths, run in a fresh directory.
 *
 * program: the program under its name, with the words a message names it by, where it lies, its
 * limits and the three codes of its failures.
 *
 * Nothing is checked when a program is made: a tool makes it when its files load, and each call
 * checks what it uses. `run` answers the bytes of one file the program left; it is for a
 * program that leaves nothing behind outside its directory, so it starts on a dry run too. `dir`
 * names a directory beside the program for a run to link in; nothing is looked up until the run.
 * A program has the members its declaration names; what it is stands beside it, in declared.ts.
 *
 * @example export const soffice = program('soffice', { label: 'LibreOffice', paths, timeout: 120_000, bytes: 20_000_000, codes: { missing, failed, timeout } });
 */
import { linkedDir } from '../core/index.ts';
import type { Code, LinkedDir, Program } from '../core/index.ts';
import { made } from './declared.ts';
import { besideOf, ran } from './run.ts';

export function program(
  name: string,
  declared: {
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
    codes: { missing: Code; failed: Code; timeout: Code };
  },
): Program {
  const runnable = new Runnable();
  made(runnable, name, declared);
  return runnable;
}

class Runnable implements Program {
  run(options: unknown): Promise<Uint8Array> {
    return ran(this, options);
  }

  dir(path: string): LinkedDir<true> {
    return linkedDir({
      readOnly: () => true,
      ofProgram: true,
      directory: at => besideOf(this, path, at),
    });
  }
}
