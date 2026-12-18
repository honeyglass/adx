// Guide, "Input that has parts": a part only the handler can check, a registered schema it names
// with as, and a step to schema; "Refusing bad input with a hint": an after for a code whose step
// carries a field of the refused call.
import { z } from 'zod';
import {
  after,
  check,
  code,
  effect,
  envDir,
  existing,
  id,
  read,
  requires,
  root,
  schema,
  tool,
  Written,
} from '@honeyglass/adx';
import type { Source } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LIMIT = 65_536; // no friend file of ours is larger than 64 KiB

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const friends = async () => (await friendNames()).map(name => ({ value: name }));

// What a caller says about a friend, by the kind of friend. No command takes one whole.
const Colleague = z.object({ team: z.string().describe('the team you share') });
const Relative = z.object({ relation: z.string().describe('such as aunt or cousin') });
const ABOUT = { colleague: Colleague, relative: Relative };

const Friend = z.object({
  name: id().describe("the friend's short name"),
  kind: z.enum(['colleague', 'relative']).describe('how you know the friend'),
});

// The friends of one kind, so a call that names the kind lists only those.
const friendValues: Source<{ kind: z.output<typeof Friend>['kind'] }> = async ({ kind }) => {
  if (kind === undefined) return requires('kind');
  const all = await Promise.all(
    (await friendNames()).map(name => friendFile(name).json(LIMIT, Friend)),
  );
  return all.filter(f => f.kind === kind).map(f => ({ value: f.name }));
};

// What a card to a friend says, by the kind of friend: a colleague gets a short one.
const CARD_BY_KIND = {
  colleague: z.object({ text: z.string().max(80).describe('what the card says') }),
  relative: z.object({ text: z.string().max(400).describe('what the card says') }),
};
// The card the tool lists: it shows every kind, up to the longest text.
const Card = z.object({
  text: z.string().max(400).describe('what the card says, at most 80 characters to a colleague'),
});

const describe = effect({
  description: 'says more about a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    about: z.unknown().describe('a colleague or a relative, as the kind of the friend says'),
  }),
  example: { name: 'ada', about: { team: 'billing' } },
  values: { name: friends },
  replace: false,
  plan: {
    output: Written,
    run: async ({ name, about }, { files, refuse }) => {
      const friend = await friendFile(name).json(LIMIT, Friend);
      // The stored kind picks the schema, so the schema of the input cannot check this part.
      const said = check(ABOUT[friend.kind], about, ['about']);
      if (said.issues !== null) return refuse(...said.issues);
      const described = JSON.stringify({ ...friend, about: said.data });
      return files.update(friendFile(name), LIMIT, () => described);
    },
  },
});

const card = effect({
  description: 'writes a card to a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    card: z.unknown().describe('the card, as long as the kind of the friend allows'),
  }),
  example: { name: 'ada', card: { text: 'Happy birthday!' } },
  values: { name: friends },
  plan: {
    output: Written,
    run: async ({ name, card }, { files, refuse }) => {
      const friend = await friendFile(name).json(LIMIT, Friend);
      const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
      if (said.issues !== null) return refuse(...said.issues);
      const cardFile = home.file(`cards/${name}.txt`, { at: 'name', label: 'card' });
      return files.write(cardFile, `${said.data.text}\n`);
    },
  },
});

const show = read({
  description: 'shows one friend of a kind',
  input: z.object({
    kind: Friend.shape.kind,
    name: id().describe("the friend's short name"),
  }),
  example: { kind: 'colleague', name: 'ada' },
  values: { name: friendValues },
  output: Friend,
  run: ({ name }) => friendFile(name).json(LIMIT, Friend),
});

const wrongKind = code('WRONG_KIND', 'fix', 'Greet a friend of the kind you name');

const greet = read({
  description: 'greets a friend as a colleague or as a relative',
  input: z.object({
    kind: Friend.shape.kind,
    name: id().describe("the friend's short name"),
  }),
  example: { kind: 'colleague', name: 'ada' },
  values: { name: friends },
  output: z.object({ greeting: z.string() }),
  run: async ({ kind, name }, { refuse }) => {
    const friend = await friendFile(name).json(LIMIT, Friend);
    if (friend.kind !== kind) return refuse(wrongKind.at('name', `${name} is a ${friend.kind}`));
    return { greeting: kind === 'colleague' ? `Hi ${name}!` : `Dear ${name}!` };
  },
});

const add = effect({
  description: 'remembers a friend',
  input: Friend,
  example: { name: 'ada', kind: 'colleague' },
  values: { name: existing(friendNames) },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
  next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  schemas: { colleague: Colleague, relative: Relative, card: Card },
  commands: { friends: { add, card, describe, greet, show } },
  next: [
    // the friends of the kind the refused call named
    after(wrongKind, () => [show.step().carry('kind').lists('name')]),
  ],
});

export { Colleague, show, wrongKind }; // for check.types.ts
if (import.meta.main) await hello.main();
