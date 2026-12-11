---
description: "Give one kind of stored data a version: declare each older version with its step to the next, and see how adx refuses a newer file or one that fails its schema."
example: "proto/examples/stored.ts"
task: "Build a tool hello that keeps friends in its root home with a version, changes the friend ada stored in the first version, and refuses a newer file."
---

# Stored data that changes its format

A tool changes, and with it the fields it stores. `hello` 0.2 stored one language per friend. `hello` 0.3 stores several. The person's directory then holds files of both versions of the data.

Here `hello` 0.3 reads a friend of either version, and `friends learn` adds a language and writes the friend in the newer one. The whole tool is `proto/examples/stored.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { effect, envDir, id, read, root, stored, tool } from '@honeyglass/adx';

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
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => ({
    value: f.stem,
  }));

const show = read({
  description: 'shows one friend',
  input: z.object({ name: id().describe("the friend's short name") }),
  example: { name: 'ada' },
  values: { name: friends },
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
  plan: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => {
      const friend = Friend.parse(old);
      return Friend.stringify({ ...friend, langs: [...friend.langs, lang] });
    }),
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
```

```console
$ hello schema | jq -c '.result.stored'
[{"name":"friend","version":2}]
```

`stored` gives one kind of stored data a version. `.migrate` declares an older version and the step to the next one:

```ts
const FriendV1 = z.object({ name: id(), lang: z.string() });
const FriendV2 = z.object({ name: id(), langs: z.array(z.string()) });

const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));
```

List every kind in the tool. `hello schema` then shows the number each kind is written in, and the test kit checks it. adx cannot see at startup which kinds a handler reads or writes, so a kind that is left out is refused at the call, as a `DECLARATION` bug, when `file.json`, `parse` or `stringify` meets it. A stringify in `plan` is refused before anything is written; one in `apply` comes after the plan's files are written, and the state of the refusal names them.

```ts
stored: [Friend],
```

Then read and write through the kind. `friends show` reads, and `friends learn` adds a language to a friend:

```ts
run: ({ name }) => friendFile(name).json(LIMIT, Friend),
```

```ts
plan: ({ name, lang }, { files }) =>
  files.update(friendFile(name), LIMIT, old => {
    const friend = Friend.parse(old);
    return Friend.stringify({ ...friend, langs: [...friend.langs, lang] });
  }),
```

- `Friend.stringify` writes `"version": 2` into the text. `Friend.parse` and `file.json` read it back. A file without the field is version 1.
- A read converts an older file in memory only. The next real write stores the new version.
- A file of a newer version is refused with `NEWER_VERSION`, action `ask`. So an old tool never writes a file back without the fields it does not know.
- A file that fails its schema is refused with `STORED_INVALID`, action `ask`. adx never guesses.

```console
$ cat ~/.hello/friends/ada.json
{"name":"ada","lang":"de"}
$ hello friends show --name ada | jq -c '.result'
{"name":"ada","langs":["de"]}
$ hello friends learn --name ada --lang eo | jq -c '.applied'
true
$ cat ~/.hello/friends/ada.json
{"version":2,"name":"ada","langs":["de","eo"]}
```

The number counts the version of one kind of data, not the release of the tool:

- You raise it by hand, and only when the stored fields change.
- It never goes down and is never given twice. A beta that changes the fields takes the next number too.
- Each kind has its own number. A change to a `template` kind leaves the `friend` files untouched.

With several older versions, name them from the newest down. Each step answers the version after it:

```ts
const Friend3 = stored('friend', 3, FriendV3)
  .migrate(2, FriendV2, old => ({ ...old, nick: old.name }))
  .migrate(1, FriendV1, old => ({ name: old.name, langs: [old.lang] }));
```

The test kit guards the number. On its first run it writes a fingerprint of every stored schema, per version, into a file next to `package.json`. Check that file in. After that the kit only compares. When a schema changes and its number does not, the test fails:

```text
✖ hello keeps the agent rules > stored data
  friend: the schema changed, but its version is still 2.
  Raise it to 3 and add .migrate(2, ...) for the old files.
```
