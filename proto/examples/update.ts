// Guide, "The data directory": add stores a friend, and edit changes it with files.update.
import { z } from 'zod';
import { effect, envDir, existing, id, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LIMIT = 65_536; // no friend file of ours is larger than 64 KiB

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const friends = async () => (await friendNames()).map(name => ({ value: name }));

const Friend = z.object({
  name: id().describe("the friend's short name"),
  lang: z.string().describe("the friend's language code"),
});

const add = effect({
  description: 'remembers a friend',
  input: Friend,
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
});

const edit = effect({
  description: "changes a friend's language",
  input: Friend,
  example: { name: 'ada', lang: 'en' },
  values: { name: friends },
  replace: false,
  plan: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
});

export const hello = tool({
  name: 'hello',
  version: '0.2.0',
  description: 'greets people',
  roots: [home],
  commands: { friends: { add, edit } },
});

if (import.meta.main) await hello.main();
