import { RefusalError } from '@honeyglass/utils/ts';
import type { Program, Ran, Samples } from '#core';
import { call, inScratch, specOf } from '#tool';
import type { Tool } from '#tool';

export type { Samples } from '#core';

export interface RunOptions<RootName extends string = string> extends Samples<RootName> {
  cwd?: string;
  stdin?: string | null;
  tty?: boolean;
  programs?: Program[];
}

export async function run<RootName extends string>(
  tool: Tool<RootName>,
  argv: readonly string[],
  options: RunOptions<NoInfer<RootName>> = {},
): Promise<Ran> {
  const spec = specOf(tool);
  if (spec === undefined) {
    throw new RefusalError({
      kind: 'fix',
      step: 'run',
      reason: 'the tool was not made by tool() of this adx',
      next: 'pass the value that tool() returned',
    });
  }
  const node = await import('#node');
  const piped = options.stdin ?? null;
  const stdin = async () => (piped === null ? null : { text: piped });
  const asked = { tokens: node.tokensOf(argv), tty: options.tty ?? false, stdin };
  const { data, out, err } = await inScratch(spec, options, around =>
    node.captured(() => call(spec, { ...around, ...asked })),
  );
  return {
    exitCode: data.exitCode,
    stdout: `${out}${data.stdout}`,
    stderr: `${err}${data.stderr}`,
  };
}
