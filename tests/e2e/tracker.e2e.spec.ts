// proto/tracker as the program bin/tracker.ts against a local server, with the answers of the
// guide's "Wrapping a remote API".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';
import { serve } from '../../mocks/server.mock.ts';

const TRACKER = join(PROTO, 'tracker', 'bin', 'tracker.ts');

const ticket = {
  id: 'CW-131',
  title: 'Coupon field accepts expired codes',
  state: 'open',
  labels: ['bug'],
  body: '',
};

test('a page of tickets names the next page by the cursor of the server, as the guide shows', async t => {
  const home = await scratch(t);
  const url = await serve(t, {
    'GET /projects': [{ name: 'checkout-web' }],
    'GET /projects/checkout-web/tickets': { items: [ticket], nextCursor: 'eyJvIjo1MH0', total: 73 },
  });
  // tracker lists no host of its own beside its fallback, so the call runs as the test kit runs
  // a program, with the server as the one mock it serves
  const kit = { ADX_MOCKS_ONLY: 'e2e', ADX_MOCK_ORIGINS: url };
  const env = { TRACKER_URL: url, TRACKER_TOKEN: 'test-token', ...kit };
  const argv = ['ticket', 'list', '--project', 'checkout-web'];
  const { exitCode, stdout } = await program(TRACKER, argv, { home, env });
  const Page = z.object({ items: z.array(z.unknown()), total: z.number() });
  const answer = answerIn(stdout, Page);
  assert.equal(exitCode, 0);
  assert.deepEqual(
    [answer.result?.items[0], answer.result?.total],
    [{ id: 'CW-131', title: 'Coupon field accepts expired codes', state: 'open' }, 73],
  );
  assert.deepEqual(
    answer.next.map(step => step.command),
    [
      'tracker ticket list --project checkout-web --cursor eyJvIjo1MH0',
      'tracker ticket show --project checkout-web',
    ],
  );
});
