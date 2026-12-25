import { linkedDir } from '#core';
import type { Code, LinkedDir, Program } from '#core';
import { made } from './declared.ts';
import { besideOf, ran } from './program.run.ts';

export function program(
  name: string,
  spec: {
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
    codes: { missing: Code; failed: Code; timeout: Code };
  },
): Program {
  const runnable = new Runnable();
  made(runnable, name, spec);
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
