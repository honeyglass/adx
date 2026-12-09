// abortable() keeps the contract the network port had as an Observable: an unsubscribe before the
// answer aborts the request. No path of the public API unsubscribes before an answer, so the test
// does, from the server, once the request reached it.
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
    // a timeout of a minute, so only the abort ends the request within the test's time
    const outgoing = {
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
    // the send answers the abort, though nobody subscribes to it any more
    const [answer] = await Promise.all(answers);
    await Promise.all(closed);
    assert.deepEqual([values, closed.length], [[], 1]);
    assert.ok(answer !== undefined && 'unreached' in answer && answer.unreached instanceof Error);
    assert.equal(answer.unreached.name, 'AbortError');
  },
);
