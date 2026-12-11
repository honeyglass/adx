// proto/examples/remote.ts as a program against a local server, with the answers of "Wrapping a
// remote API".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';
import type { Call } from '../utils/program.ts';
import { serve } from '../../mocks/server.mock.ts';
import type { Routes } from '../../mocks/server.mock.ts';

const REMOTE = join(PROTO, 'examples', 'remote.ts');

const ticket = {
  id: 'CW-131',
  title: 'Coupon field accepts expired codes',
  state: 'open',
  labels: ['bug'],
  body: '',
};
const SHOW = ['ticket', 'show', '--project', 'checkout-web', '--id'];

// A call against a server of the routes. remote.ts lists no host of its own beside its fallback,
// so the call runs as the test kit runs a program, with the server as the one mock it serves.
async function callWith(t: TestContext, routes: Routes): Promise<Call> {
  const url = await serve(t, routes);
  const kit = { ADX_MOCKS_ONLY: 'e2e', ADX_MOCK_ORIGINS: url };
  return { home: await scratch(t), env: { TRACKER_URL: url, TRACKER_TOKEN: 'test-token', ...kit } };
}

const tracker = (call: Call, ...argv: string[]) => program(REMOTE, argv, call);

// The ticket of proto/tracker/tests/tracker.test.ts, the one the opening of the page shows.
const opening = {
  id: 'CW-112',
  title: 'Totals round twice',
  state: 'open',
  labels: ['bug'],
  body: '',
};

test('shows one ticket the server answers, whole and cut to the fields a call names', async t => {
  const call = await callWith(t, {
    'GET /projects/checkout-web/tickets/CW-112': opening,
    'GET /projects/checkout-web/tickets/CW-131': ticket,
  });
  const piped = await tracker(call, ...SHOW, 'CW-112');
  const answer =
    '{"ok":true,"result":{"id":"CW-112","title":"Totals round twice","state":"open","labels":["bug"],"body":""}}\n';
  assert.deepEqual([piped.exitCode, piped.stdout], [0, answer]);
  const cut = await tracker(call, ...SHOW, 'CW-131', '--fields', 'title,state');
  assert.deepEqual(answerIn(cut.stdout, z.unknown()).result, {
    title: 'Coupon field accepts expired codes',
    state: 'open',
  });
});

test('refuses a ticket the server does not know, and a response that fails the schema', async t => {
  const archived = { ...ticket, state: 'archived' };
  const call = await callWith(t, { 'GET /projects/checkout-web/tickets/CW-131': archived });
  const missing = await tracker(call, ...SHOW, 'CW-999');
  const issue = answerIn(missing.stdout, z.unknown()).issues?.[0];
  assert.deepEqual(
    [missing.exitCode, issue?.code, issue?.path, issue?.message],
    [1, 'TICKET_NOT_FOUND', 'id', 'checkout-web has no ticket CW-999'],
  );
  const refused = answerIn((await tracker(call, ...SHOW, 'CW-131')).stdout, z.unknown());
  assert.deepEqual([refused.action, refused.issues?.[0]?.code], ['ask', 'SERVER_REFUSED']);
});
