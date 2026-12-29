// Guide, "A command that changes something": the first friends add.
import { z } from '@honeyglass/adx/zod';
import { effect, envDir, existing, id, root, tool, Written } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { label: 'friend' })).map(f => f.stem);

const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: {
    friends: { add },
  },
});

export { add };
if (import.meta.main) await hello.main();
