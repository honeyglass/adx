import { stdin } from 'node:process';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import {
  codePointsIn,
  NOTHING_CHANGED,
  Refused,
  refusedWith,
  STDIN_LIMIT,
  systemRefused,
} from '#core';
import type { Piped } from '#core';
import { byteChunks } from './bytes.ts';

export async function stdinText(): Promise<Piped> {
  if (stdin.isTTY === true) return null;
  const { data, error } = await $try(() => textUpTo(byteChunks(stdin, 'stdin'), STDIN_LIMIT));
  if (error === null) return data;
  if (error instanceof Refused) throw error;
  const issue = systemRefused.issue(`stdin could not be read: ${error.message}`);
  throw refusedWith([issue], NOTHING_CHANGED, error);
}

async function textUpTo(stream: AsyncIterable<Uint8Array>, limit: number): Promise<Piped> {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  let count = 0;
  for await (const chunk of stream) {
    const piece = trySync$(() => decoder.decode(chunk, { stream: true }));
    if (piece.error !== null) return { utf8: false };
    text += piece.data;
    count += codePointsIn(piece.data);
    if (count > limit) return { text };
  }
  const rest = trySync$(() => decoder.decode());
  return rest.error === null ? { text: `${text}${rest.data}` } : { utf8: false };
}
