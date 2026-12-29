// Guide, "Stored data that changes its format": a version for one kind of stored data.
import { z } from '@honeyglass/adx/zod';
import { effect, envDir, id, read, root, stored, tool, Written } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const FriendV1 = z.object({ name: id(), lang: z.string() });
const FriendV2 = z.object({ name: id(), langs: z.array(z.string()) });

const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));

const LIMIT = 65_536; // no friend file of ours is larger than 64 KiB
const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });
const friends = async () =>
  (await home.list('friends', '.json', { label: 'friend' })).map(f => ({
    value: f.stem,
  }));

const show = read({
  description: 'shows one friend',
  input: z.object({ name: id().describe("the friend's short name") }),
  example: { name: 'ada' },
  values: { name: friends },
  output: FriendV2,
  run: ({ name }) => friendFile(name).json(LIMIT, Friend),
  text: friend => `${friend.name}: ${friend.langs.join(', ')}`,
});

const learn = effect({
  description: 'adds a language to a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe('the language code to add'),
  }),
  example: { name: 'ada', lang: 'eo' },
  values: { name: friends },
  replace: false,
  plan: {
    output: Written,
    run: ({ name, lang }, { files }) =>
      files.update(friendFile(name), LIMIT, old => {
        const friend = Friend.parse(old);
        return Friend.stringify({ ...friend, langs: [...friend.langs, lang] });
      }),
  },
});

export const hello = tool({
  name: 'hello',
  version: '0.3.0',
  description: 'greets people',
  roots: [home],
  stored: [Friend],
  commands: {
    friends: { show, learn },
  },
});

// Three versions: name them from the newest down, each step answers the version after it.
const FriendV3 = z.object({ name: id(), langs: z.array(z.string()), nick: z.string() });
const Friend3 = stored('friend', 3, FriendV3)
  .migrate(2, FriendV2, old => ({ ...old, nick: old.name }))
  .migrate(1, FriendV1, old => ({ name: old.name, langs: [old.lang] }));

export { Friend3 };
export { Friend, FriendV1, FriendV2 }; // for stored.types.ts
if (import.meta.main) await hello.main();
