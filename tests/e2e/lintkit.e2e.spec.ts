// proto/lintkit.ts as a program over the Go module of tests/fixtures/gomod, with the answers of
// the guide's "A checker over a codebase".
import assert from 'node:assert/strict';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const LINTKIT = join(PROTO, 'lintkit.ts');
const GOMOD = fileURLToPath(new URL('../fixtures/gomod', import.meta.url));

// the id is f- and the first six hex digits of the SHA-256 of 'error-wrap:internal/billing/invoice.go:41'
const FIRST = { id: 'f-fa099b', rule: 'error-wrap', file: 'internal/billing/invoice.go', line: 41 };
const Items = z.object({ items: z.array(z.unknown()), total: z.number() });

const lintkit = (home: string, ...argv: string[]) => program(LINTKIT, argv, { home });

/** A scratch home that holds the Go module, so it is the working directory of every call. */
async function inModule(t: TestContext) {
  const home = await scratch(t);
  await cp(GOMOD, home, { recursive: true });
  return home;
}

test('checks one package in an outline, and shows one finding with its source', async t => {
  const home = await inModule(t);
  const ran = await lintkit(home, 'check', '--dir', './internal/billing');
  const checked = answerIn(ran.stdout, Items);
  assert.deepEqual([checked.result?.items[0], checked.result?.total], [FIRST, 47]);
  assert.deepEqual(checked.next, [
    {
      description: 'shows one finding in full',
      command: 'lintkit finding --dir internal/billing',
      requires: ['id'],
    },
    { description: 'fix the findings, then check again' },
  ]);
  const shown = await lintkit(home, 'finding', '--dir', 'internal/billing', '--id', FIRST.id);
  assert.equal(
    answerIn(shown.stdout, z.object({ source: z.string() })).result?.source,
    [
      '39\tif err != nil {',
      '40\t\tlog.Print(err)',
      '41\t\treturn fmt.Errorf("charge failed: %v", err)',
    ].join('\n'),
  );
});

test('checks only the rule a call names, and refuses --strict without one', async t => {
  const home = await inModule(t);
  const one = await lintkit(home, 'check', '--dir', '.', '--rule', 'ctx-first');
  assert.equal(answerIn(one.stdout, Items).result?.total, 16);
  const strict = await lintkit(home, 'check', '--dir', '.', '--strict');
  const issue = answerIn(strict.stdout, z.unknown()).issues?.[0];
  assert.deepEqual([strict.exitCode, issue?.code, issue?.path], [1, 'NO_RULE', 'rule']);
});

test('a call that wraps with %w is no finding, and a file of CRLF lines gives sources without CR', async t => {
  const home = await inModule(t);
  const go = [
    'package wrap',
    '',
    'import "fmt"',
    '',
    'func a(id string, err error) error { return fmt.Errorf("id %v: %w", id, err) }',
    'func b(err error) error { return fmt.Errorf("%w: %v", ErrB, err) }',
    'func c(err error) error {',
    '\treturn fmt.Errorf("c failed: %v", err)',
    '}',
    '',
    'func d() (n int) {',
    '\treturn',
    '}',
    '',
  ];
  await mkdir(join(home, 'internal', 'wrap'));
  await writeFile(join(home, 'internal', 'wrap', 'wrap.go'), go.join('\r\n'));
  const ran = await lintkit(
    home,
    'check',
    '--dir',
    'internal/wrap',
    '--fields',
    'rule,line,source',
  );
  const Found = z.object({ rule: z.string(), line: z.number(), source: z.string() });
  const found = answerIn(ran.stdout, z.object({ items: z.array(Found) })).result?.items;
  assert.deepEqual(
    found?.map(({ rule, line, source }) => ({ rule, line, source })),
    [
      {
        rule: 'error-wrap',
        line: 8,
        source: [
          '6\tfunc b(err error) error { return fmt.Errorf("%w: %v", ErrB, err) }',
          '7\tfunc c(err error) error {',
          '8\t\treturn fmt.Errorf("c failed: %v", err)',
        ].join('\n'),
      },
      {
        rule: 'no-naked-return',
        line: 12,
        source: ['10\t', '11\tfunc d() (n int) {', '12\t\treturn'].join('\n'),
      },
    ],
  );
});

test('refuses an unknown finding, a path outside the module, and every call from no module', async t => {
  const home = await inModule(t);
  const unknown = await lintkit(home, 'finding', '--dir', 'internal/billing', '--id', 'f-000000');
  assert.deepEqual(
    answerIn(unknown.stdout, z.unknown()).issues?.map(i => [i.code, i.path, i.command]),
    [['FINDING_NOT_FOUND', 'id', 'lintkit check --dir internal/billing']],
  );
  const outside = await lintkit(home, 'check', '--dir', '../secrets/key.go');
  assert.deepEqual(
    answerIn(outside.stdout, z.unknown()).issues?.map(i => [i.code, i.path]),
    [['PATH_OUTSIDE', 'dir']],
  );
  const bare = await lintkit(await scratch(t), 'check', '--dir', '.');
  const answer = answerIn(bare.stdout, z.unknown());
  assert.deepEqual([answer.action, answer.issues?.[0]?.code], ['ask', 'ROOT_NOT_FOUND']);
});
