/**
 * The probes of conformance: each checks one behavior of the Agent DX rules on every command.
 *
 * Probe, PROBES: a probe, its name, what to do when it fails, and the findings of its calls; all
 * of them, in the order they run.
 *
 * The probes that call come first. One of them checks that a read or a list answers only the
 * field `--fields` names. The last ones read every call made before them: each answer fits the
 * answer schema of its command, each answer is one JSON document, each exit code fits its
 * answer, and each named command runs. The valid calls come from the examples `schema` shows,
 * so the mocks and the seed must answer them. A call that the kit's closed network refused,
 * since no mock stands for its remote, breaks no rule: the probe that made it is not probed in
 * full, and says so, as does a probe that cannot see what it needs, such as the sends of a
 * remote without a mock, or the hint of a code no call raised.
 *
 * @example for (const probe of PROBES) findings.push(...(await probe.findings(probing, known)));
 */
import { exitCodeOf, saidPart } from '#core';
import { answerIn, failuresIn, fieldsIn, isField, otherFieldsIn } from './answer.schema.ts';
import type { Called } from './caller.ts';
import { PROBE } from './limits.ts';
import { firstOf } from './probing.ts';
import type { Command, Known, Probing } from './probing.ts';

export type Probe = {
  name: string;
  /** What the author does when the probe fails. */
  next: string;
  /** Whether it calls a command only with its example, so it leaves out one without. */
  example?: true;
  /** Why the tool gives it nothing to call, such as no effect for the dry runs; else undefined. */
  idle?: (known: Known) => string | undefined;
  /** Why it could not probe all it calls, read once it ran, such as a mock missing; else undefined. */
  unprobed?: (probing: Probing, known: Known) => string | undefined;
  /** The calls that are its own, when they are no calls it made itself. */
  calls?: (probing: Probing) => readonly Called[];
  findings: (probing: Probing, known: Known) => Promise<string[]>;
};

export const PROBES: readonly Probe[] = [
  {
    name: 'start answer',
    next: 'run the tool alone and fix what it answers',
    findings: async (_, known) => known.started,
  },
  {
    name: 'schema at run time',
    next: 'run the schema of each command and fix what it answers',
    findings: async (_, known) => known.schema,
  },
  {
    name: 'raw JSON input',
    next: 'give each command an example that succeeds, and mocks and a seed that answer it',
    findings: rawJson,
  },
  {
    name: 'dry runs',
    next: 'stage files in plan and send in apply only, through adx, never straight to the disk or the network',
    example: true,
    idle: known => (withExample(known).some(isEffect) ? undefined : 'no effect to dry-run'),
    unprobed: (probing, known) =>
      probing.unmocked.length === 0 || withExample(known).some(isEffect) === false
        ? undefined
        : `no recorder for ${quotedNames(probing.unmocked)}: pass a mock to probe sends`,
    findings: dryRuns,
  },
  {
    name: 'nothing passes silently',
    next: 'let adx read the arguments and the input, and refuse in the handler what it does not know',
    example: true,
    findings: unknowns,
  },
  {
    name: 'options that list',
    next: 'give each field whose option lists values a source that answers them',
    idle: known =>
      known.commands.some(command =>
        command.facts.options.filter(isField).some(f => f.lists === true),
      )
        ? undefined
        : 'no option that lists values',
    findings: listing,
  },
  {
    name: 'values outside a list',
    next: 'give each issue at a field with a list the command that lists its values',
    example: true,
    idle: known =>
      withExample(known).some(command =>
        command.facts.options.filter(isField).some(f => f.lists === true),
      )
        ? undefined
        : 'no field with a list',
    findings: outside,
  },
  {
    name: 'input hardening',
    next: 'keep every string field a string adx checks, such as z.string(), id() or a path',
    example: true,
    idle: known =>
      withExample(known).some(command =>
        command.facts.options.filter(isField).some(f => f.type === 'string'),
      )
        ? undefined
        : 'no string field to probe',
    findings: hardening,
  },
  {
    name: '--replace',
    next: 'add replace: false to an effect that writes no file with files.write',
    example: true,
    idle: known =>
      withExample(known).filter(isEffect).some(takesReplace)
        ? undefined
        : 'no effect that takes --replace',
    findings: replacing,
  },
  {
    name: '--fields',
    next: 'let adx write every answer, so --fields cuts it',
    example: true,
    idle: known =>
      withExample(known).some(command => isEffect(command) === false)
        ? undefined
        : 'no read or list to cut',
    findings: cutting,
  },
  {
    name: 'answer schema',
    next: 'let adx write every answer, and declare the schema of each result as its handler answers it',
    idle: known =>
      withExample(known).length > 0 ? undefined : 'no command with an example to call',
    findings: fitting,
  },
  {
    name: 'JSON when piped',
    next: 'return the value and let adx write it; write logs to stderr, such as with console.error',
    findings: piped,
  },
  {
    name: 'exit codes',
    next: 'fix the bug the error names, or refuse with a code of the tool',
    unprobed: probing => {
      const unreached = probing.calls.filter(called => reached(probing, called) === false);
      if (unreached.length === 0) return undefined;
      return `${countOf(unreached.length)} reached ${quotedNames(probing.closed)}, which no mock stands for, so their exit codes show nothing`;
    },
    findings: exits,
  },
  {
    name: 'hints that run',
    next: 'name steps with step() of a listed command, and commands adx knows',
    unprobed: (probing, known) => {
      const raised = probing.raised();
      const never = known.codes.filter(code => raised.has(code) === false);
      if (never.length === 0) return undefined;
      return `${never.join(', ')} ${never.length === 1 ? 'was' : 'were'} never raised`;
    },
    calls: probing => probing.namedCalls,
    findings: async probing => probing.named,
  },
];

async function rawJson(probing: Probing, known: Known) {
  const findings = known.unexampled.map(
    line => `${line} has a required field and no example, so no probe can call it validly`,
  );
  for (const command of withExample(known)) {
    const called = await probing.ask(exampleCall(command));
    if (called.exitCode !== 0 && reached(probing, called)) findings.push(refused(probing, called));
  }
  return findings;
}

async function dryRuns(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of withExample(known).filter(isEffect)) {
    const called = await probing.ask(exampleCall(command, ['--dry-run']));
    const { answer } = answerIn(called.stdout);
    const line = probing.line(called);
    if (called.exitCode !== 0 && reached(probing, called)) findings.push(refused(probing, called));
    if (called.exitCode === 0 && answer?.code !== 'PLANNED') findings.push(`${line} applied it`);
    if (called.changed.length > 0)
      findings.push(`${line} changed ${called.changed.join(', ')} (${probing.watched})`);
    const sends = called.sent.filter(route => route.startsWith('GET ') === false);
    if (sends.length > 0) findings.push(`${line} sent ${sends.join(', ')}`);
  }
  return findings;
}

// A word no tool knows, as a command, an option, a stray argument and a field, and a group alone.
async function unknowns(probing: Probing, known: Known) {
  const findings = await refusedWith(probing, [PROBE], ['UNKNOWN_COMMAND']);
  for (const command of known.commands) {
    const argv = [...command.words, `--${PROBE}`, 'x', PROBE];
    findings.push(...(await refusedWith(probing, argv, ['UNKNOWN_OPTION', 'UNEXPECTED_ARGUMENT'])));
  }
  for (const command of withExample(known)) {
    const input = { ...command.example, [PROBE]: 1 };
    const called = await probing.ask(inputCall(command, input));
    const issues = answerIn(called.stdout).answer?.issues ?? [];
    if (issues.some(issue => issue.code === 'INVALID_INPUT' && issue.path === PROBE) === false)
      findings.push(`${probing.line(called)} took the field ${PROBE}`);
  }
  for (const words of known.groups) {
    const called = await probing.ask({ argv: words });
    if (called.exitCode !== 0)
      findings.push(
        `${probing.line(called)} lists no commands: ${firstOf(answerIn(called.stdout).answer)}`,
      );
  }
  return findings;
}

// All mistakes of one call come back in one answer (rule 7).
async function refusedWith(probing: Probing, argv: string[], codes: readonly string[]) {
  const called = await probing.ask({ argv });
  const issues = answerIn(called.stdout).answer?.issues ?? [];
  const missing = codes.filter(code => issues.some(issue => issue.code === code) === false);
  return missing.length === 0
    ? []
    : [`${probing.line(called)} was not refused with ${missing.join(' and ')}`];
}

// An option alone lists its values, or names the fields its list needs first; one without a
// list is refused as an option without its value.
async function listing(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of known.commands) {
    for (const field of command.facts.options.filter(isField)) {
      if (field.option === undefined || field.type === 'boolean') continue;
      const called = await probing.ask({ argv: [...command.words, field.option] });
      const issues = answerIn(called.stdout).answer?.issues ?? [];
      const listed = field.lists === true;
      const missing = issues.every(issue => issue.code === 'MISSING_VALUE');
      const line = probing.line(called);
      if (listed && called.exitCode !== 0 && missing === false && reached(probing, called))
        findings.push(`${line} lists no values: ${messages(issues)}`);
      if (listed === false && (called.exitCode !== 1 || missing === false))
        findings.push(`${line} was not refused with MISSING_VALUE`);
    }
  }
  return findings;
}

async function outside(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of withExample(known)) {
    for (const field of command.facts.options.filter(isField).filter(f => f.lists === true)) {
      const value = field.repeats === true ? [PROBE] : PROBE;
      const called = await probing.ask(
        inputCall(command, { ...command.example, [field.field]: value }),
      );
      const issues = (answerIn(called.stdout).answer?.issues ?? []).filter(issue =>
        atField(issue.path, field.field),
      );
      const bare = issues.filter(issue => issue.next.every(step => step.command === undefined));
      if (bare.length > 0)
        findings.push(`${probing.line(called)} names no command for ${messages(bare)}`);
    }
  }
  return findings;
}

// Every string field takes one visible line, so a control character is refused at the field.
async function hardening(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of withExample(known)) {
    for (const field of command.facts.options.filter(isField).filter(f => f.type === 'string')) {
      const text = `${PROBE}\u0007`;
      const value = field.repeats === true ? [text] : text;
      const called = await probing.ask(
        inputCall(command, { ...command.example, [field.field]: value }),
      );
      const issues = answerIn(called.stdout).answer?.issues ?? [];
      if (called.exitCode !== 1 || issues.some(issue => atField(issue.path, field.field)) === false)
        findings.push(`${probing.line(called)} took a control character in ${field.field}`);
    }
  }
  return findings;
}

async function replacing(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of withExample(known).filter(isEffect).filter(takesReplace)) {
    const called = await probing.ask(exampleCall(command, ['--dry-run', '--replace']));
    const issues = answerIn(called.stdout).answer?.issues ?? [];
    if (issues.some(issue => issue.code === 'UNKNOWN_OPTION' && issue.path === 'replace'))
      findings.push(
        `${probing.line(called)}: its plan stages no files.write, so --replace guards nothing`,
      );
  }
  return findings;
}

// The listing call is an option alone, which `answer schema` does not read; the first field it
// lists stands for all, since adx cuts each alike. A call with the field that does not exit 0 is
// a finding of raw JSON input, which judges the example.
async function cutting(probing: Probing, known: Known) {
  const findings: string[] = [];
  for (const command of withExample(known).filter(command => isEffect(command) === false)) {
    const listing = await probing.ask({ argv: [...command.words, '--fields'] });
    const listed = answerIn(listing.stdout).answer;
    const fields = fieldsIn(listed);
    if (fields === undefined) {
      findings.push(`${probing.line(listing)} lists no fields: ${firstOf(listed)}`);
      continue;
    }
    const [first] = fields;
    if (first === undefined) continue;
    const called = await probing.ask(exampleCall(command, ['--fields', first]));
    const { answer } = answerIn(called.stdout);
    if (called.exitCode !== 0 || answer?.ok !== true) continue;
    const keys = otherFieldsIn(answer.result, first, isList(command));
    if (keys.length > 0)
      findings.push(
        `${probing.line(called)} answered ${keys.join(', ')} beside the field it named`,
      );
  }
  return findings;
}

// Each answer so far, and --output, which forces the form, also into text when piped.
async function piped(probing: Probing) {
  const node = await import('#node');
  const findings = probing.calls.flatMap(called => {
    const { answer, beside } = answerIn(called.stdout);
    const line = probing.line(called);
    // what the tool wrote to stdout stands quoted, as its stderr does
    if (answer === undefined)
      return [`${line} answered no JSON document${saidPart(called.stdout, [])}`];
    if (beside === '') return [];
    const bytes = node.byteLength(beside);
    return [`${line} wrote ${bytes} bytes to stdout beside its answer${saidPart(beside, [])}`];
  });
  const text = await probing.alone({ argv: ['schema', '--output', 'text'] });
  if (text.exitCode !== 0 || answerIn(text.stdout).answer !== undefined)
    findings.push(`${probing.line(text)} answered no text`);
  const other = await probing.alone({ argv: ['schema', '--output', PROBE] });
  if (other.exitCode !== 1) findings.push(`${probing.line(other)} was not refused`);
  return findings;
}

// Only a call of a command with its input counts: the answer of --help or of an option alone is
// none `answer` describes, and an answer that is no JSON is a finding of JSON when piped.
async function fitting(probing: Probing, known: Known) {
  const schemas = new Map(
    known.commands.map(command => [command.words.join(' '), command.facts.answer]),
  );
  return probing.calls.flatMap(called => {
    const schema = called.command === undefined ? undefined : schemas.get(called.command);
    const { answer } = answerIn(called.stdout);
    if (schema === undefined || answer === undefined) return [];
    const failures = failuresIn(schema, answer).map(({ below, message }) =>
      below.length === 0 ? message : `at ${below.join('.')}: ${message}`,
    );
    if (failures.length === 0) return [];
    return [`${probing.line(called)} answered outside its answer schema, ${failures.join('; ')}`];
  });
}

async function exits(probing: Probing) {
  return probing.calls
    .filter(called => reached(probing, called))
    .flatMap(called => {
      const { answer } = answerIn(called.stdout);
      const line = probing.line(called);
      // what the tool wrote to stderr stands quoted, as adx quotes the other side
      if (called.exitCode === null)
        return [`${line} did not end in time${saidPart(called.stderr, [])}`];
      // an answer read says what its exit code is; only an exit 2 that fits it, or comes with no
      // answer, is a call that broke
      if (answer !== undefined && called.exitCode !== exitCodeOf(answer))
        return [`${line} exited ${called.exitCode} for action ${answer.action}`];
      if (called.exitCode === 2)
        return [`${line} broke: ${firstOf(answer)}${saidPart(called.stderr, [])}`];
      return [];
    });
}

/** A call the closed network refused shows nothing of a rule, so it breaks none. */
const reached = (probing: Probing, called: Called) => probing.unreached(called) === undefined;

/** @returns the number of calls in words, such as "1 call" or "7 calls" */
export const countOf = (count: number) => `${count} ${count === 1 ? 'call' : 'calls'}`;

export const quotedNames = (names: readonly string[]) =>
  names.map(name => JSON.stringify(name)).join(', ');

const withExample = (known: Known) =>
  known.commands.filter(command => command.example !== undefined);

const isEffect = (command: Command) => command.facts.options.some(o => o.option === '--dry-run');

const takesReplace = (command: Command) =>
  command.facts.options.some(o => o.option === '--replace');

const isList = (command: Command) => command.facts.options.some(o => o.option === '--cursor');

/** A call with the example as its input; an effect runs for real, after its plan. */
const exampleCall = (command: Command, options: string[] = []) => ({
  argv: [...command.words, '--input', JSON.stringify(command.example), ...options],
  command: command.words.join(' '),
});

/** A call that must be refused, so an effect runs as a dry run and never writes. */
const inputCall = (command: Command, input: unknown) => ({
  argv: [
    ...command.words,
    '--input',
    JSON.stringify(input),
    ...(isEffect(command) ? ['--dry-run'] : []),
  ],
  command: command.words.join(' '),
});

const atField = (path: string | undefined, field: string) =>
  path === field || path?.startsWith(`${field}.`) === true;

const refused = (probing: Probing, called: Called) =>
  `${probing.line(called)} was refused: ${firstOf(answerIn(called.stdout).answer)}`;

const messages = (issues: readonly { code: string; message: string }[]) =>
  issues.map(issue => `${issue.code} ${issue.message}`).join('; ');
