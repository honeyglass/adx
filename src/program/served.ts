/**
 * The fake of a program, as it crosses from the test kit to a tool that runs as a program
 * (decision 106).
 *
 * servedBy: what the kit answers on its own route, for the fakes of programs it serves.
 * servedPlay: what a tool reads there for a program of its own.
 *
 * The kit answers the route PROGRAM_ROUTE and the name of the program on an origin of its own,
 * which it names first in ADX_FAKE_ORIGINS and which answers nothing else, so the route never
 * meets a route of a remote's fake. The tool asks the first origin of ADX_FAKE_ORIGINS that has
 * the kit's form, KIT_ORIGIN, the allow-list every request under the kit passes. The tool posts
 * the arguments of the run, which is how the kit hears each run. The answer is one line of JSON,
 * the head, then the bytes of each file the fake leaves, in the order and of the lengths the
 * head names; the head is text from outside the process, so it is read by a schema. A name
 * without a fake answers 404.
 *
 * @example const play = await servedPlay(around, 'soffice', ['--headless']);
 */
import { lastValueFrom } from 'rxjs';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import { kitOrigins, PROGRAM_ROUTE } from '../core/index.ts';
import type { Incoming, Play, ProgramFake, Surroundings } from '../core/index.ts';
import { declaredOf } from './declared.ts';
import { playOf } from './fake.ts';
import { lineOf } from './line.ts';
import { EXIT_MAX, FAKE_BYTES, FAKE_MS } from './limits.ts';

/** The head of an answer: what the fake plays, the files by their place and their length. */
const Head = z.union([
  z.strictObject({ leaves: z.array(z.tuple([z.string(), z.number().int().nonnegative()])) }),
  z.strictObject({ exit: z.number().int().min(0).max(EXIT_MAX), said: z.string() }),
  z.strictObject({ missing: z.literal(true) }),
  z.strictObject({ late: z.literal(true) }),
]);

type Head = z.output<typeof Head>;

/** The byte that ends the head: a line feed, which JSON.stringify never writes. */
const LINE_END = 10;

/** What a tool posts to the route: the arguments of the run, each place by its name. */
const Asked = z.strictObject({ args: z.array(z.string()) });

/**
 * @param fakes - the fakes of programs the kit serves
 * @param hear - gets each run a fake answers, as one command line
 * @param encode - the UTF-8 bytes of a text
 * @returns what answers a request of the kit's own route: 404 for a name without a fake, 400
 * for a body that names no arguments or a fake that stands for nothing a fake may; and
 * undefined for any other request, which is none of the kit's own
 */
export function servedBy(
  fakes: readonly ProgramFake[],
  hear: (run: string) => void,
  encode: (text: string) => Uint8Array,
) {
  return (method: string, path: string, body: string): Incoming | undefined => {
    if (method !== 'POST' || path.startsWith(PROGRAM_ROUTE) === false) return undefined;
    const name = path.slice(PROGRAM_ROUTE.length);
    const fake = fakes.find(made => declaredOf(made.program)?.name === name);
    if (fake === undefined) return answered(404, encode(`no fake of the program ${name}\n`));
    const json = trySync$((): unknown => JSON.parse(body));
    const asked = Asked.safeParse(json.data);
    const play = playOf(fake);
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

// The head, and the bytes of the files after it.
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
  if ('leaves' in play) return { leaves: play.leaves.map(({ rel, bytes }) => [rel, bytes.length]) };
  if ('exit' in play) return { exit: play.exit, said: play.said };
  return { late: true };
}

/**
 * @param around - the variables and the network of the call
 * @param name - the name of the program
 * @param args - the arguments of the run, each place by its name, which the kit records
 * @returns what the fake plays; `missing`; `none` when the kit serves no origin or has no fake
 * of that name; or a text that says why the answer of the kit could not be read
 */
export async function servedPlay(
  around: Surroundings,
  name: string,
  args: readonly string[],
): Promise<Play | 'missing' | 'none' | { unread: string }> {
  const [origin] = kitOrigins(around.env);
  if (origin === undefined) return 'none';
  const answer = await lastValueFrom(
    around.network.send({
      url: `${origin}${PROGRAM_ROUTE}${name}`,
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ args }),
      timeout: FAKE_MS,
      limit: FAKE_BYTES,
      public: false,
    }),
  );
  if ('status' in answer === false) return { unread: 'the test kit did not answer' };
  if (answer.status === 404) return 'none';
  if (answer.status !== 200 || 'bytes' in answer.body === false) {
    return { unread: `the test kit answered ${answer.status}` };
  }
  return readPlay(answer.body.bytes, around) ?? { unread: 'the test kit answered no fake' };
}

// The head up to the first line feed, then each file in the length the head names; an answer
// whose bytes do not add up is none.
function readPlay(bytes: Uint8Array, around: Surroundings): Play | 'missing' | undefined {
  const end = bytes.indexOf(LINE_END);
  const text = end === -1 ? undefined : around.network.decode(bytes.subarray(0, end));
  const json = trySync$((): unknown => JSON.parse(text ?? ''));
  const head = Head.safeParse(json.data);
  if (json.error !== null || head.success === false) return undefined;
  if ('missing' in head.data) return 'missing';
  if ('leaves' in head.data === false) return head.data;
  const leaves: { rel: string; bytes: Uint8Array }[] = [];
  let at = end + 1;
  for (const [rel, length] of head.data.leaves) {
    leaves.push({ rel, bytes: bytes.subarray(at, at + length) });
    at += length;
  }
  return at === bytes.length ? { leaves } : undefined;
}
