import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { effect, read, tool } from '../../index.ts';
import { failuresIn, fieldsIn, otherFieldsIn } from '../../kit/answer.schema.ts';
import { checksOf } from '../../kit/checks.ts';
import { run } from '../../kit/run.ts';
import { ruleLines } from '../../kit/rules.ts';
import type { Outcome } from '../../kit/rules.ts';

const IDLE = fileURLToPath(new URL('../fixtures/idle.program.ts', import.meta.url));
const LOOKALIKE = fileURLToPath(new URL('../fixtures/lookalike.program.ts', import.meta.url));
const FIELDLESS = fileURLToPath(new URL('../fixtures/fieldless.program.ts', import.meta.url));
const STRAY = fileURLToPath(new URL('../fixtures/stray.program.ts', import.meta.url));
const CONTRARY = fileURLToPath(new URL('../fixtures/contrary.program.ts', import.meta.url));

// Each check reads the calls of the checks before it, so all run, in their order.
async function outcomesOf(t: TestContext, target: Parameters<typeof checksOf>[1]) {
  const outcomes = new Map<string, Outcome>();
  for (const check of await checksOf(t, target, {}))
    outcomes.set(check.name, await check.outcome());
  return outcomes;
}

async function linesOf(t: TestContext, file: string) {
  return ruleLines(await outcomesOf(t, ['node', file]));
}

test('a check that finds nothing to call, or a code no call raised, leaves its rule not probed', async t => {
  assert.deepEqual(
    (await linesOf(t, IDLE)).map(({ rule, status, reason }) => [rule, status, reason]),
    [
      ['Raw JSON input', 'met', undefined],
      ['Schema at run time', 'met', undefined],
      ['JSON when piped', 'met', undefined],
      ['Input hardening', 'not probed', 'no string field to probe'],
      ['Dry runs', 'not probed', 'no effect to dry-run'],
      ['Agent skill', 'none named', undefined],
      ['Checks in layers', 'not probed', 'no probe tells which layer refused a call'],
      ['Errors with a hint', 'not probed', 'no probe judges whether a hint says what to change'],
      ['All or nothing', 'not probed', 'no probe makes a write fail halfway'],
      ['Exit codes 0, 1, 2', 'met', undefined],
      ['Plan before the file', 'not probed', 'no probe compares a plan with the file it writes'],
      ['Hints that run', 'not probed', 'NEVER_RAISED was never raised'],
      ['Options that list', 'not probed', 'no option that lists values'],
      ['Next steps', 'met', undefined],
      ['Nothing passes silently', 'met', undefined],
      ['Context discipline', 'met', undefined],
    ],
  );
});

test("a refusal of the closed network without the kit's token is the program's own, and fails", async t => {
  const line = (await linesOf(t, LOOKALIKE)).find(({ rule }) => rule === 'Raw JSON input');
  assert.equal(line?.status, 'not met');
});

test('an answer outside the answer schema of its command is a finding of answer schema', async t => {
  const outcomes = await outcomesOf(t, ['node', STRAY]);
  assert.deepEqual(outcomes.get('answer schema')?.failed?.findings, [
    "stray show --input '{}' answered outside its answer schema, at result.extra: answer declares no field extra",
    "stray many --input '{}' answered outside its answer schema, at result.extra: answer declares no field extra; at result.more: answer declares no field more",
    "stray show --input '{}' --fields greeting answered outside its answer schema, at result.extra: answer declares no field extra",
    "stray many --input '{}' --fields greeting answered outside its answer schema, at result.extra: answer declares no field extra; at result.more: answer declares no field more",
  ]);
});

test('an exit code that does not follow the action is a finding of exit codes, whatever ok says, an exit 2 with an answer too', async t => {
  const outcomes = await outcomesOf(t, ['node', CONTRARY]);
  assert.deepEqual(outcomes.get('exit codes')?.failed?.findings, [
    "contrary show --input '{}' exited 0 for action fix",
    "contrary crash --input '{}' exited 2 for action fix",
  ]);
});

test('a read that answers a field beside the one it named is a finding of --fields', async t => {
  const outcomes = await outcomesOf(t, ['node', STRAY]);
  assert.deepEqual(outcomes.get('--fields')?.failed?.findings, [
    "stray show --input '{}' --fields greeting answered extra beside the field it named",
    "stray many --input '{}' --fields greeting answered extra, more beside the field it named",
  ]);
});

test('a read whose --fields alone answers no list of fields is a finding of --fields', async t => {
  const outcomes = await outcomesOf(t, ['node', FIELDLESS]);
  assert.deepEqual(outcomes.get('--fields')?.failed?.findings, [
    'fieldless show --fields lists no fields: UNKNOWN_OPTION show has no option --fields',
  ]);
});

test('a read whose output has no fields to cut is no finding of --fields', async t => {
  const word = read({
    description: 'says a word',
    example: {},
    output: z.string(),
    run: () => 'a',
  });
  const said = tool({ name: 'said', version: '0.1.0', description: 'x', commands: { word } });
  const outcomes = await outcomesOf(t, said);
  assert.deepEqual(outcomes.get('--fields'), {});
});

test('the keys beside a named field are read from each item, of a page or of an array', () => {
  assert.deepEqual(otherFieldsIn({ code: 'de', name: 'German' }, 'code', false), ['name']);
  assert.deepEqual(otherFieldsIn([{ code: 'de' }, { code: 'eo', name: 'x' }], 'code', false), [
    'name',
  ]);
  assert.deepEqual(otherFieldsIn({ items: [{ code: 'de' }], total: 1 }, 'code', true), []);
  assert.deepEqual(otherFieldsIn({ items: [{ code: 'de', name: 'x' }], total: 1 }, 'code', true), [
    'name',
  ]);
  assert.deepEqual(otherFieldsIn('hello', 'code', false), []);
  const success = { ok: true, code: 'OK', action: 'none', state: 'Nothing was changed.' } as const;
  const listed = { ...success, result: { option: 'fields', values: [] }, issues: [], next: [] };
  assert.deepEqual(fieldsIn(listed), []);
  const refusal = {
    ok: false,
    code: 'REFUSED',
    action: 'fix',
    state: 'Nothing was changed.',
  } as const;
  assert.equal(fieldsIn({ ...refusal, result: null, issues: [], next: [] }), undefined);
});

test('an answer schema the kit cannot read, or an answer that is no object, fails at the top', () => {
  assert.deepEqual(failuresIn({ type: 'nonsense' }, {}), [
    { below: [], message: 'its answer schema cannot be read: Unsupported type: nonsense' },
  ]);
  const Closed = { type: 'object', properties: {}, additionalProperties: false };
  assert.deepEqual(failuresIn(Closed, 'hi'), [
    { below: [], message: 'Invalid input: expected object, received string' },
  ]);
  // each key the schema does not declare is a failure of its own, at its place
  assert.deepEqual(failuresIn(Closed, { extra: 1, more: 2 }), [
    { below: ['extra'], message: 'answer declares no field extra' },
    { below: ['more'], message: 'answer declares no field more' },
  ]);
});

test('the kit finds nothing in either run of an effect whose loose output answers another key', async () => {
  const filed = effect({
    description: 'files a name',
    plan: {
      output: z.looseObject({ name: z.string() }),
      run: () => ({ name: 'Pay', extra: 1 }),
    },
  });
  const desk = tool({
    name: 'desk',
    version: '0.1.0',
    description: 'x',
    commands: { filed },
  });
  const Shown = z.object({ result: z.object({ answer: z.record(z.string(), z.unknown()) }) });
  const shown = Shown.parse(JSON.parse((await run(desk, ['schema', 'filed'])).stdout));
  for (const argv of [['filed', '--dry-run'], ['filed']]) {
    const answer: unknown = JSON.parse((await run(desk, argv)).stdout);
    assert.deepEqual(failuresIn(shown.result.answer, answer), [], argv.join(' '));
  }
});

// The kit names the calls it made in its findings; a call adx named with a character that does not
// show must stand there as adx wrote it, in $'...' with its bytes. The tool is made from adx's code,
// as checksOf is, so both share one adx.
const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => {
    if (name !== 'Ada') throw new TypeError('the greeting broke');
    return { greeting: `Hello, ${name}!` };
  },
});

const start = read({
  description: 'names a greeting',
  output: z.object({ named: z.boolean() }),
  run: () => ({ named: true }),
  next: () => [greet.step({ name: 'bidi\u202eevil' })],
});

const RAW = fileURLToPath(new URL('../fixtures/raw.program.ts', import.meta.url));

const hidden = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: { greet, start },
});

test("a named call that breaks stands in the finding as adx wrote it, in $'...'", async t => {
  const outcomes = await outcomesOf(t, hidden);
  const findings = outcomes.get('exit codes')?.failed?.findings ?? [];
  const named = findings.find(finding => finding.includes('greet --name'));
  assert.ok(named?.startsWith("hello greet --name $'bidi\\342\\200\\256evil' broke: "), named);
  // what the tool wrote to stderr stands quoted, its line breaks as bytes
  assert.match(named ?? '', / and said \$'.*\\012.*'$/);
  assert.ok(
    findings.every(finding => finding.includes('\u202e') === false),
    findings.join('\n'),
  );
});

test('what a tool wrote past adx stands quoted in the findings, its named line too', async t => {
  const findings: string[] = [];
  for (const check of await checksOf(t, ['node', RAW], {}))
    findings.push(...((await check.outcome()).failed?.findings ?? []));
  const has = (start: string) => findings.find(finding => finding.startsWith(start));
  assert.equal(
    has('raw junk'),
    "raw junk --input '{}' answered no JSON document and said $'ok\\342\\200\\256\\033[31m'",
  );
  assert.match(
    has('raw chat') ?? '',
    /^raw chat --input '\{\}' wrote \d+ bytes to stdout beside its answer and said \$'note\\342\\200\\256'$/,
  );
  assert.equal(
    has('raw show'),
    "raw show --input '{}' names 'raw x | cat', which is no plain call of one program",
  );
  assert.ok(
    findings.every(finding => /[\u202e\x1b]/.test(finding) === false),
    findings.join('\n'),
  );
});
