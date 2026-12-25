export const PAGE_SIZE = 50;

export const GAP = 2;

export const OUTPUT_OPTION = 'output';

export const OUTPUT_FORMS = [
  { value: 'text', description: 'text for a person' },
  { value: 'json', description: 'one JSON document for a program' },
] as const;

export const FROM_STDIN = '-';

// A definition: the `__proto__` accessor of ECMAScript, Annex B.
export const PROTO = '__proto__';

export const MISSING_SCHEMAS = {
  output: 'has no output, the schema of its answer',
  item: 'has no item, the schema of each item',
  'plan.output': 'has no plan.output, the schema of what plan answers',
  'apply.output': 'has apply and no apply.output, the schema of what apply adds',
} as const;

export const RUN_OPTIONS = ['dry-run', 'replace', 'fields', 'cursor'];

export const ONE_WORD = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
