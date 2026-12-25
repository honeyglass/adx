import { trySync$ } from '@honeyglass/utils/ts';
import type { Around } from '#core';
import type { Output } from '#node';
import { call, lostAnswer } from './call.ts';
import type { ResolvedSpec } from './tool.ts';

export async function main(spec: ResolvedSpec) {
  const node = await import('#node');
  const around = node.around();
  const out = node.output();
  node.catchLost(error => lost(out, spec, around, error));
  out.answer(await call(spec, around));
}

function lost(out: Output, spec: ResolvedSpec, around: Around, error: unknown) {
  const { error: broke } = trySync$(() => out.bug(lostAnswer(spec, around, error)));
  if (broke !== null) out.stop();
}
