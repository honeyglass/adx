// The tool `converting` of the tests of a declared program: one effect that runs the repository's
// stand-in program and writes the file it leaves. Its tests run it in the process and, through
// converting.program.ts, as a program.
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { code, cwd, effect, outFile, program, root, runDir, tool, Written } from '@honeyglass/adx';

const STAND_IN = fileURLToPath(new URL('programs/stand-in.sh', import.meta.url));

const missing = code('NO_CONVERTER', 'ask', 'Ask the person to install the converter');
const failed = code('CONVERSION_FAILED', 'ask', 'Tell the person what the converter said');
const timeout = code('CONVERTER_SLOW', 'retry', 'Call again');

export const converter = program('converter', {
  label: 'The converter',
  paths: ['/no/such/converter', STAND_IN],
  timeout: 5_000,
  bytes: 1_000,
  codes: { missing, failed, timeout },
});

const here = root('here', cwd, { description: 'takes the copies' });

export const convert = effect({
  description: 'writes a copy the converter makes',
  input: z.object({ out: outFile(here, { label: 'copy' }), text: z.string().default('a text') }),
  example: { out: 'copy.txt' },
  plan: {
    output: Written,
    run: async ({ out, text }, { files }) => {
      const copied = await converter.run({
        at: 'out',
        args: ['copy', 'in.txt', 'out.txt', ['--profile=', runDir('profile')]],
        inputs: { 'in.txt': new TextEncoder().encode(text) },
        target: 'out.txt',
        env: { WORK: [runDir()] },
      });
      return files.write(out, copied);
    },
  },
});

export const converting = tool({
  name: 'converting',
  version: '0.1.0',
  description: 'copies through a program',
  roots: [here],
  programs: [converter],
  commands: { convert },
});
