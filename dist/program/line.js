import { BARE, quoted } from '#core';
export const lineOf = (words) => words.map(word => (BARE.test(word) ? word : quoted(word))).join(' ');
