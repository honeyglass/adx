/**
 * The constants of kit/.
 *
 * PROBE: the word the probes give where a call must not know it.
 * STORED_FILE, STORED_FILE_BYTES, STORED_FAILURE: the file of the fingerprints of stored kinds,
 * how much of it the kit reads, and what the kit says of a schema that left its fingerprint.
 * FRONTMATTER, FRONTMATTER_BYTES: the frontmatter of a skill, and how much of the skill the kit
 * reads to find it.
 * REPORT_NAME, REPORT_GAP, REPORT_STATUS: the columns of adxcheck report, as the guide shows it.
 * VALUED_OPTIONS, ENV_PAIR, SEED_PAIR, CONTROL: the options of adxcheck that take a value, the
 * forms of --env and --seed, and a control character.
 * ADXCHECK_STARTED, ADXCHECK_FIRST_STEP: the start answer of adxcheck, and its first step, a line.
 * UNFIT_INPUT_CODES, UNKNOWN_CALL_CODES: the codes of a field without a fitting value, and of an
 * unknown call.
 * NO_ROUTE, KIT_VARIABLES: what the kit's origin answers off its route, and the variables it sets.
 * RULES: the 16 rules of the README, each with the checks of conformance that cover it.
 *
 * @example const other = await probing.alone({ argv: ['schema', '--output', PROBE] });
 */
import type { LineStep } from '#command';
import { MOCK_ORIGINS_VARIABLE, MOCKS_ONLY_VARIABLE } from '#core';
import type { Incoming } from '#core';
import type { Rule } from './rules.ts';

/** A command, option, word and field no tool has, since a tool names none with this prefix. */
export const PROBE = 'adx-probe';

export const STORED_FILE = 'adx.stored.json';

/** A mebibyte, far beyond the fingerprints of any tool. */
export const STORED_FILE_BYTES = 1_048_576;

/** Four KiB, far beyond a frontmatter with a name and a description. */
export const FRONTMATTER_BYTES = 4096;

/** The status of a rule starts at column 20, or two spaces after a longer name. */
export const REPORT_NAME = 20;
export const REPORT_GAP = 2;

/** The reason starts 13 characters after the status: "not probed" and three spaces. */
export const REPORT_STATUS = 13;

/** The options of adxcheck that take a value; a definition, from the guide's adxcheck section. */
export const VALUED_OPTIONS = ['env', 'seed', 'skill-file', 'output'];

/** A variable of --env: a name a shell takes, an equals sign, and any value. */
export const ENV_PAIR = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s;

/** A seed of --seed: the name of a root, an equals sign, and its directory, which may hold `=`. */
export const SEED_PAIR = /^([^=]+)=(.+)$/s;

/** A control character, which a terminal would act on. */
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

/** The frontmatter of a skill: its first line, then `name` and `description`, then its end. */
export const FRONTMATTER = /^---\r?\n(?:.*\r?\n)*?---\r?\n/;

export const STORED_FAILURE = {
  reason: 'a stored schema no longer matches its fingerprint in adx.stored.json',
  next: 'raise the version of a kind whose schema changed',
};

/**
 * The codes of an issue that says a call leaves a field open or gives it a value it does not
 * take: a step without requires must give every field it needs a fitting value. A definition,
 * from adx's own codes in the guide's "What every tool gets". A refusal of the tool's own, such
 * as an item the mock does not know, depends on the data and does not count.
 */
export const UNFIT_INPUT_CODES = new Set(['INVALID_INPUT', 'MISSING_VALUE', 'NOT_IN_LIST']);

/**
 * The codes of an issue that says adx does not know a call: the command, an option, a word, a
 * value of a boolean, an option given twice, or --input. A definition, from adx's own codes in the
 * guide's "What every tool gets".
 */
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

/** What the kit's own origin answers any request that is none of the kit's route. */
export const NO_ROUTE: Incoming = {
  status: 404,
  headers: { 'content-type': 'text/plain; charset=utf-8' },
  body: { text: 'this origin serves the mocks of programs only\n' },
};

/** The variables the kit always sets: a definition, from node/program.ts and kit/program.ts. */
export const KIT_VARIABLES = ['PATH', 'HOME', 'TMPDIR', MOCKS_ONLY_VARIABLE, MOCK_ORIGINS_VARIABLE];

/** The 16 rules of the README, each with the checks of conformance that cover it. */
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
