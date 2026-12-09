/**
 * The constants of command/.
 *
 * PAGE_SIZE: the size of the page a list gets when it names none.
 * LONG_LIST, LARGE_OUTPUT: when an answer is a long list or a large output.
 * GAP: the spaces between the column of a text answer and the text beside it.
 * OUTPUT_OPTION, OUTPUT_FORMS: the option --output, and the forms it takes.
 * FROM_STDIN, PROTO: the value of --input that reads stdin, and the one key its object refuses.
 * RUN_OPTIONS: the options of a run, which a call that lists values does not take.
 * ONE_WORD: the form of a key of the command table.
 *
 * @example const page = { cursor: '', size: spec.pageSize ?? PAGE_SIZE };
 */

/** Fifty items: up to 50 a list is no long list yet, so one page holds it whole. */
export const PAGE_SIZE = 50;

/** More entries than fifty in one array of an answer make a long list. */
export const LONG_LIST = 50;

/** More bytes than 8 KiB make a large output. */
export const LARGE_OUTPUT = 8192;

/**
 * Two spaces after the longest label, command or option, so the text beside each starts in one
 * column.
 */
export const GAP = 2;

export const OUTPUT_OPTION = 'output';

export const OUTPUT_FORMS = [
  { value: 'text', description: 'text for a person' },
  { value: 'json', description: 'one JSON document for a program' },
] as const;

/** The value of --input that reads the object from stdin. */
export const FROM_STDIN = '-';

/**
 * The one key JSON.parse keeps that an object cannot hold as a plain field. A definition, from
 * ECMAScript (the `__proto__` accessor of Object.prototype, Annex B): no property of the input
 * closes it, since Zod builds its output as plain objects, where the key sets the prototype.
 */
export const PROTO = '__proto__';

/** The options of a run, which a call that lists values does not take. */
export const RUN_OPTIONS = ['dry-run', 'replace', 'fields', 'page'];

/**
 * A key is one word a shell passes as it is, and that util.parseArgs reads as a positional:
 * letters, digits and `-`, not first.
 */
export const ONE_WORD = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
