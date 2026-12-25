import type { LineStep } from '#command';
import { MOCK_ORIGINS_VARIABLE, MOCKS_ONLY_VARIABLE } from '#core';
import type { Incoming } from '#core';
import type { Rule } from './rules.ts';

export const PROBE = 'adx-probe';

export const STORED_FILE = 'adx.stored.json';

export const STORED_FILE_BYTES = 1_048_576;

export const FRONTMATTER_BYTES = 4096;

export const REPORT_NAME = 20;
export const REPORT_GAP = 2;

export const REPORT_STATUS = 13;

// A definition: the options of adxcheck that take a value, from the guide's adxcheck section.
export const VALUED_OPTIONS = ['env', 'seed', 'skill-file', 'output'];

export const ENV_PAIR = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;

export const SEED_PAIR = /^([^=]+)=(.+)$/s;

export const CONTROL = /\p{Cc}/gu;

export const ADXCHECK_STARTED = {
  name: 'adxcheck',
  description: 'checks a tool built on adx against the Agent DX rules, as a program',
  skill: null,
  commands: [
    { command: 'adxcheck report', description: 'answers one line per rule, and exits 0' },
    { command: 'adxcheck run', description: 'refuses with one issue per rule that is not met' },
  ],
};

export const ADXCHECK_FIRST_STEP: LineStep = {
  description: 'reports on a tool, its command line after --, such as -- node bin/tool.ts',
  command: 'adxcheck report',
  requires: ['command'],
};

export const FRONTMATTER = /^---\r?\n(?:.*\r?\n)*?---\r?\n/;

export const STORED_FAILURE = {
  reason: 'a stored schema no longer matches its fingerprint in adx.stored.json',
  next: 'raise the version of a kind whose schema changed',
};

// A definition: adx's own codes for a field left open or given a value it does not take.
export const UNFIT_INPUT_CODES = new Set(['INVALID_INPUT', 'MISSING_VALUE', 'NOT_IN_LIST']);

// A definition: adx's own codes for a call it does not know.
export const UNKNOWN_CALL_CODES = new Set([
  'UNKNOWN_COMMAND',
  'OPTION_BEFORE_COMMAND',
  'UNKNOWN_OPTION',
  'UNEXPECTED_ARGUMENT',
  'UNEXPECTED_VALUE',
  'REPEATED_OPTION',
  'INVALID_JSON',
  'MISSING_INPUT',
]);

export const NO_ROUTE: Incoming = {
  status: 404,
  headers: { 'content-type': 'text/plain; charset=utf-8' },
  body: { text: 'this origin serves the mocks of programs only\n' },
};

// A definition: the variables node/program.ts and kit/program.ts always set.
export const KIT_VARIABLES = ['PATH', 'HOME', 'TMPDIR', MOCKS_ONLY_VARIABLE, MOCK_ORIGINS_VARIABLE];

export const RULES: readonly Rule[] = [
  { rule: 'Raw JSON input', checks: ['raw JSON input'] },
  { rule: 'Schema at run time', checks: ['schema at run time', 'answer schema'] },
  { rule: 'JSON when piped', checks: ['JSON when piped'] },
  { rule: 'Input hardening', checks: ['input hardening'] },
  { rule: 'Dry runs', checks: ['dry runs', '--replace'] },
  { rule: 'Agent skill', checks: ['agent skill'] },
  { rule: 'Checks in layers', checks: [], unprobed: 'no probe tells which layer refused a call' },
  {
    rule: 'Errors with a hint',
    checks: [],
    unprobed: 'no probe judges whether a hint says what to change',
  },
  { rule: 'All or nothing', checks: [], unprobed: 'no probe makes a write fail halfway' },
  { rule: 'Exit codes 0, 1, 2', checks: ['exit codes'] },
  {
    rule: 'Plan before the file',
    checks: [],
    unprobed: 'no probe compares a plan with the file it writes',
  },
  { rule: 'Hints that run', checks: ['values outside a list', 'hints that run'] },
  { rule: 'Options that list', checks: ['options that list'] },
  { rule: 'Next steps', checks: ['start answer'] },
  { rule: 'Nothing passes silently', checks: ['nothing passes silently'] },
  { rule: 'Context discipline', checks: ['--fields'] },
];
