// The kit names the calls it made in its findings; a call adx named with a character that does not
// show must stand there as adx wrote it, in $'...' with its bytes. The tool is made from src/, as
// checksOf is, so both share one adx.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { read, tool } from '../../src/index.ts';
import { checksOf } from '../../src/test/checks.ts';
import type { Outcome } from '../../src/test/rules.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => {
    if (name !== 'Ada') throw new TypeError('the greeting broke');
    return { greeting: `Hello, ${name}!` };
  },
});

const start = read({
  description: 'names a greeting',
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
  // each check reads the calls of the checks before it, so all run, in their order
  const outcomes = new Map<string, Outcome>();
  for (const check of await checksOf(t, hidden, {}))
    outcomes.set(check.name, await check.outcome());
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
