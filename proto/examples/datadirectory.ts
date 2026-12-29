// Guide, chapter "The data directory" and "Files" in the reference: update, changes, modes.
import { z } from '@honeyglass/adx/zod';
import { effect, envDir, existing, id, outFile, read, root, tool, Written } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LIMIT = 65_536; // no friend file of ours is larger than 64 KiB

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { label: 'friend' })).map(f => f.stem);

const friends = async () => (await friendNames()).map(name => ({ value: name }));

// Four commands read this schema, so it has a name.
const Friend = z.object({
  name: id().describe("the friend's short name"),
  lang: z.string().describe("the friend's language code"),
});

// Creates something new: files.write, and --replace for a taken name.
const add = effect({
  description: 'remembers a friend',
  input: Friend,
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});

// Exists to change: files.update, and no --replace.
const edit = effect({
  description: "changes a friend's language",
  input: Friend,
  example: { name: 'ada', lang: 'en' },
  values: { name: friends },
  replace: false,
  plan: {
    output: Written,
    run: ({ name, lang }, { files }) =>
      files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
  },
});

// Reading a file of the tool's own.
const show = read({
  description: 'shows one friend',
  input: z.object({ name: id().describe("the friend's short name") }),
  example: { name: 'ada' },
  values: { name: friends },
  output: Friend,
  run: ({ name }) => friendFile(name).json(LIMIT, Friend),
});

// A plan that returns its own changes, in the tool's words.
const change = effect({
  description: "changes a friend's language and says so",
  input: Friend,
  example: { name: 'ada', lang: 'en' },
  values: { name: friends },
  replace: false,
  plan: {
    output: Written,
    run: async ({ name, lang }, { files }) => {
      const written = await files.update(friendFile(name), LIMIT, old =>
        JSON.stringify({ ...JSON.parse(old), lang }),
      );
      const changes = { added: [], changed: ['language'], removed: [], more: 0 };
      return { ...written, changes };
    },
  },
});

// A file for others to read: its own mode. And a derived file: every export builds it again from
// the friends, so the command says replace: 'always', and its write replaces without --replace.
const exportNames = effect({
  description: 'writes the names of all friends for others to read',
  input: z.object({ file: outFile(home, { label: 'list' }).describe('where the list goes') }),
  example: { file: 'public/friends.txt' },
  replace: 'always',
  plan: {
    output: Written,
    run: async ({ file }, { files }) => {
      const names = (await friendNames()).join('\n');
      return files.write(file, names, { mode: 0o644 });
    },
  },
});

export const hello = tool({
  name: 'hello',
  version: '0.2.0',
  description: 'greets people',
  roots: [home],
  commands: {
    friends: { add, edit, show, switch: change, export: exportNames },
  },
});

export { Friend, friendFile }; // for datadirectory.types.ts
if (import.meta.main) await hello.main();
