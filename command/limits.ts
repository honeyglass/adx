/**
 * The constants of command/.
 *
 * PAGE_SIZE: the size of the page a list gets when it names none.
 * GAP: the spaces between the column of a text answer and the text beside it.
 * OUTPUT_OPTION, OUTPUT_FORMS: the option --output, and the forms it takes.
 * FROM_STDIN, PROTO: the value of --input that reads stdin, and the one key its object refuses.
 * MISSING_SCHEMAS: what a command without the schema of a result lacks, by the property of the
 * schema.
 * RUN_OPTIONS: the options of a run, which a call that lists values does not take.
 * ONE_WORD: the form of a key of the command table.
 *
 * @example const page = { cursor: '', size: spec.pageSize ?? PAGE_SIZE };
 */

/** Fifty items: up to 50 a list is no long list yet, so one page holds it whole. */
export const PAGE_SIZE = 50;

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

/**
 * What a command without the schema of a result lacks, by the property that holds the schema. The
 * start and the run say it after the words of the command, so one fact has one sentence.
 */
export const MISSING_SCHEMAS = {
  output: 'has no output, the schema of its answer',
  item: 'has no item, the schema of each item',
  'plan.output': 'has no plan.output, the schema of what plan answers',
  'apply.output': 'has apply and no apply.output, the schema of what apply adds',
} as const;

/** The options of a run, which a call that lists values does not take. */
export const RUN_OPTIONS = ['dry-run', 'replace', 'fields', 'cursor'];

/**
 * A key is one word a shell passes as it is, and that util.parseArgs reads as a positional:
 * letters, digits and `-`, not first.
 */
export const ONE_WORD = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
