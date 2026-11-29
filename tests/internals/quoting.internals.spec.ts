// The kit names the calls it made in its findings; a call adx named with a character that does
// not show must stand there as adx wrote it, in $'...' with its bytes (decision 100). The tool
// is made from src/, as checksOf is, so both share one adx.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { read, tool } from '../../src/index.ts';
import { checksOf } from '../../src/test/checks.ts';
import type { Outcome } from '../../src/test/rules.ts';

const greet = read({
  does: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => {
    if (name !== 'Ada') throw new TypeError('the greeting broke');
    return { greeting: `Hello, ${name}!` };
  },
});

const start = read({
  does: 'names a greeting',
  run: () => ({ named: true }),
  next: () => [greet.step({ name: 'bidi\u202eevil' })],
});

const hidden = tool({ name: 'hello', version: '0.1.0', does: 'x', commands: { greet, start } });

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
