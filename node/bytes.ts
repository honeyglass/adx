import { internalError, NOTHING_CHANGED, refusedWith } from '#core';

export const byteLength = (text: string) => Buffer.byteLength(text, 'utf8');

export async function* byteChunks(stream: AsyncIterable<unknown>, name: string) {
  for await (const chunk of stream) {
    if (chunk instanceof Uint8Array === false) {
      const issue = internalError.issue(`${name} gave a chunk that is no bytes`);
      throw refusedWith([issue], NOTHING_CHANGED);
    }
    yield chunk;
  }
}
