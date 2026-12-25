import { stdin } from 'node:process';
import type { Readable } from 'node:stream';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { codePointsIn, NOTHING_CHANGED, refusedWith, STDIN_LIMIT, systemRefused } from '#core';
import type { Piped } from '#core';

export async function stdinText(): Promise<Piped> {
  if (stdin.isTTY === true) return null;
  const { data, error } = await $try(() => textUpTo(stdin, STDIN_LIMIT));
  if (error === null) return data;
  const issue = systemRefused.issue(`stdin could not be read: ${error.message}`);
  throw refusedWith([issue], NOTHING_CHANGED, error);
}

async function textUpTo(stream: Readable, limit: number): Promise<Piped> {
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
