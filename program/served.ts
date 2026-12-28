import { trySync$ } from '@honeyglass/utils/ts';
import { kitOrigins, PROGRAM_ROUTE } from '#core';
import type { Incoming, Play, ProgramMock, Surroundings } from '#core';
import { declaredOf } from './declared.ts';
import { playOf } from './mock.ts';
import { lineOf } from './line.ts';
import { Asked, Head } from './served.schema.ts';
import { LINE_END, MOCK_BYTES, MOCK_MS } from './limits.ts';

export function servedBy(
  mocks: readonly ProgramMock[],
  hear: (run: string) => void,
  encode: (text: string) => Uint8Array,
) {
  return (method: string, path: string, body: string): Incoming | undefined => {
    if (method !== 'POST' || path.startsWith(PROGRAM_ROUTE) === false) return undefined;
    const name = path.slice(PROGRAM_ROUTE.length);
    const mock = mocks.find(made => declaredOf(made.program)?.name === name);
    if (mock === undefined) return answered(404, encode(`no mock of the program ${name}\n`));
    const json = trySync$((): unknown => JSON.parse(body));
    const asked = Asked.safeParse(json.data);
    const play = playOf(mock);
    if (json.error !== null || asked.success === false || play === undefined) {
      return answered(400, encode(`no run of the program ${name} the kit can answer\n`));
    }
    hear(lineOf([name, ...asked.data.args]));
    return answered(200, servedAnswer(play, encode));
  };
}

const answered = (status: number, bytes: Uint8Array): Incoming => ({
  status,
  headers: { 'content-type': 'application/octet-stream' },
  body: { bytes },
});

function servedAnswer(play: Play | 'missing', encode: (text: string) => Uint8Array) {
  const leaves = play !== 'missing' && 'leaves' in play ? play.leaves : [];
  const head = encode(`${JSON.stringify(headOf(play))}\n`);
  const length = leaves.reduce((sum, { bytes }) => sum + bytes.length, head.length);
  const answer = new Uint8Array(length);
  answer.set(head, 0);
  let at = head.length;
  for (const { bytes } of leaves) {
    answer.set(bytes, at);
    at += bytes.length;
  }
  return answer;
}

function headOf(play: Play | 'missing'): Head {
  if (play === 'missing') return { missing: true };
  if ('leaves' in play)
    return { leaves: play.leaves.map(({ path, bytes }) => [path, bytes.length]) };
  if ('exit' in play) return { exit: play.exit, said: play.said };
  return { late: true };
}

export async function servedPlay(
  around: Surroundings,
  name: string,
  args: readonly string[],
): Promise<Play | 'missing' | 'none' | { unread: string }> {
  const [origin] = kitOrigins(around.env);
  if (origin === undefined) return 'none';
  const answer = await around.network.send(
    {
      what: `POST ${PROGRAM_ROUTE}${name} of the test kit`,
      url: `${origin}${PROGRAM_ROUTE}${name}`,
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ args }),
      timeout: MOCK_MS,
      limit: MOCK_BYTES,
      public: false,
    },
    new AbortController().signal,
  );
  if ('status' in answer === false) return { unread: 'the test kit did not answer' };
  if (answer.status === 404) return 'none';
  if (answer.status !== 200 || 'bytes' in answer.body === false) {
    return { unread: `the test kit answered ${answer.status}` };
  }
  return readPlay(answer.body.bytes, around) ?? { unread: 'the test kit answered no mock' };
}

function readPlay(bytes: Uint8Array, around: Surroundings): Play | 'missing' | undefined {
  const end = bytes.indexOf(LINE_END);
  const text = end === -1 ? undefined : around.network.decode(bytes.subarray(0, end));
  const json = trySync$((): unknown => JSON.parse(text ?? ''));
  const head = Head.safeParse(json.data);
  if (json.error !== null || head.success === false) return undefined;
  if ('missing' in head.data) return 'missing';
  if ('leaves' in head.data === false) return head.data;
  const leaves: { path: string; bytes: Uint8Array }[] = [];
  let at = end + 1;
  for (const [path, length] of head.data.leaves) {
    leaves.push({ path, bytes: bytes.subarray(at, at + length) });
    at += length;
  }
  return at === bytes.length ? { leaves } : undefined;
}
