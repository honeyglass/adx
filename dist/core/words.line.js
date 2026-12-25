import { BARE } from "./limits.js";
import { quoted } from "./words.quote.js";
export const lineOf = (words) => words.map(word => (BARE.test(word) ? word : quoted(word))).join(' ');
// A value that starts with a dash would read as an option of its own, so it follows `=`.
export const optionWords = (option, value) => value.startsWith('-') ? [`--${option}=${value}`] : [`--${option}`, value];
