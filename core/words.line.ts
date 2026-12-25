import { BARE } from './limits.ts';
import { quoted } from './words.quote.ts';

export const lineOf = (words: readonly string[]) =>
  words.map(word => (BARE.test(word) ? word : quoted(word))).join(' ');

// A value that starts with a dash would read as an option of its own, so it follows `=`.
export const optionWords = (option: string, value: string) =>
  value.startsWith('-') ? [`--${option}=${value}`] : [`--${option}`, value];
