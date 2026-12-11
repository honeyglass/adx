---
description: "Declare an effect: plan stages its files, it takes --dry-run, and other content for a file that exists needs --replace, unless the tool builds the file again."
example: "proto/examples/effect.ts"
task: "Build a tool hello whose command friends add stores a friend as a file in its data directory, and whose dry run shows that file and changes nothing."
---

# A command that changes something

An `effect` takes a function `plan`. It runs every check, stages the files to write, and answers what will happen. adx writes the staged files after `plan` returns. On a dry run adx writes nothing.

Here `hello friends add` remembers a friend and their language in a file of its own. The whole tool is `proto/examples/effect.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { effect, envDir, existing, id, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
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
```

```console
$ hello friends add --name bob --lang en
file      friends/bob.json
bytes     26
replaces  false
applied   true
```

`hello` learns to remember friends and their language, one file per friend. The files lie in a root: a directory the tool may use. Declare it, and list it in the tool:

```ts
const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
```

```ts
roots: [home],
```

`envDir` derives the place from the tool's name: `~/.hello`. Two helpers name a friend's file and the friends that exist:

```ts
const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);
```

```ts
const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
});
```

The table lists the command in a group. A group is a table inside the table:

```ts
commands: {
  friends: { add },
},
```

- `files.write` stages one file and answers `{ file, bytes, replaces }`. That is also the answer of the command.
- `existing` is the source for a new name. A new name has no list of valid values, but a list of names that already exist. `existing` answers those when `--name` comes without a value. It refuses nothing.
- The group makes the call `hello friends add`, and `hello friends` alone lists its commands.

```console
$ hello friends add --name ada --lang de --dry-run | jq -c '.applied, .result'
false
{"file":"friends/ada.json","bytes":26,"replaces":false}
$ hello friends add --name ada --lang de --dry-run | jq -r '.next[0].command'
hello friends add --name ada --lang de
```

```console
$ hello friends add --name ada --lang de
file      friends/ada.json
bytes     26
replaces  false
applied   true
```

The dry run and the real run answer the same fields. Only `applied` differs. adx gives `--dry-run` to every `effect`, for every combination of arguments, and it cannot be switched off. Commands made with `read` and `list` refuse it like any unknown option.

The same call again writes nothing. The file already holds these bytes, so nothing can be lost, and the call needs no `--replace`. The answer says `unchanged: true`, on a dry run too. The real run still answers `applied: true`, because the file is in the wanted state afterwards:

```console
$ hello friends add --name ada --lang de | jq -c '.result'
{"file":"friends/ada.json","bytes":26,"replaces":false,"unchanged":true}
```

A call that writes other content to the same name is refused, because the file now exists. Whether a file is replaced is decided by the write alone. The refusal already comes in `plan`, so a dry run shows it too:

```console
$ hello friends add --name ada --lang en | jq -c '.issues[0] | {code, hint}'
{"code":"ALREADY_EXISTS","hint":"add --replace to replace friends/ada.json"}
$ hello friends add --name ada --lang en | jq -r '.issues[0].command'
hello friends add --name ada --lang en --replace --dry-run
```

The command is a dry run. It shows what the replacement changes, before anything is replaced:

```console
$ hello friends add --name ada --lang en --replace --dry-run
file      friends/ada.json
bytes     26
replaces  true
changes   {"added":[],"changed":["lang"],"removed":[],"more":0}
applied   false

Next:
  hello friends add --name ada --lang en --replace   remembers a friend
```

Without `--dry-run` the same call replaces the file. Whether an agent may replace the person's data is for its skill to say. Most skills ask the person first.

Every effect takes `--replace`. A call with `--replace` to a new name passes. A call with `--replace` whose plan stages no `files.write` is refused with `UNKNOWN_OPTION`. An effect that never replaces a file switches the option off with `replace: false`. `schema` then does not list it. If such a command still writes over an existing file, the hint is "pick another name", never "add --replace". A file the tool builds again from its data needs no `--replace` at all: see [A file the tool builds again](data-directory.md#a-file-the-tool-builds-again).

An effect that sends something, such as a request to a server, adds a second function, `apply`. On a dry run only `plan` runs. The [tracker](guides/remote-api.md) shows it.
