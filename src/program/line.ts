/**
 * A run as one command line, as the record of the test kit names it (decision 106).
 *
 * lineOf: the name of the program and its arguments, each word bare or in quotes.
 *
 * @example const run = lineOf(['soffice', '--headless', 'cv.docx']);
 */
import { BARE, quoted } from '../core/index.ts';

/** @returns one command line, as a step writes one: a word outside BARE stands in quotes */
export const lineOf = (words: readonly string[]) =>
  words.map(word => (BARE.test(word) ? word : quoted(word))).join(' ');
