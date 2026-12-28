import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { abortable } from '../../remote/exchange.rxjs.ts';
import { network } from '../../node/network.ts';
import { listen } from '../../mocks/server.mock.ts';

test(
  'an unsubscribe before the answer aborts the send: no value comes, and the request ends',
  {
    timeout: 10_000,
  },
  async t => {
    const closed: Promise<unknown>[] = [];
    const url = await listen(t, request => {
      closed.push(once(request.socket, 'close'));
      subscription.unsubscribe();
    });
    const outgoing = {
      what: 'a request of the test',
      url,
      method: 'GET',
      headers: {},
      timeout: 60_000,
      limit: 100,
      public: false,
    };
    const answers: ReturnType<typeof network.send>[] = [];
    const values: unknown[] = [];
    const subscription = abortable(signal => {
      const answer = network.send(outgoing, signal);
      answers.push(answer);
      return answer;
    }).subscribe(value => values.push(value));
    const [answer] = await Promise.all(answers);
    await Promise.all(closed);
    assert.deepEqual([values, closed.length], [[], 1]);
    assert.ok(answer !== undefined && 'unreached' in answer && answer.unreached instanceof Error);
    assert.equal(answer.unreached.name, 'AbortError');
  },
);
