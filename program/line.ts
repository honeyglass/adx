import { BARE, quoted } from '#core';

export const lineOf = (words: readonly string[]) =>
  words.map(word => (BARE.test(word) ? word : quoted(word))).join(' ');
