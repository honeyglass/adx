---
description: "Name what follows a success: steps built from a command handle and a partial input, a command that helps at an issue, and the first steps of the tool itself."
example: "proto/examples/next.ts"
task: "Build a tool hello that stores friends and greets them, and whose answer after a friend is added names greeting that friend as the next step."
---

# Next steps

Here a new friend leads to a greeting in their language, a refused formal greeting leads to the language, and the tool alone leads to a first friend. The whole tool is `proto/examples/next.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { code, effect, envDir, existing, id, read, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LANGUAGES = {
  de: { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  eo: { code: 'eo', name: 'Esperanto', hello: 'Saluton', formal: undefined },
} as const;
const Lang = z.enum(['de', 'eo']);

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: Lang.default('de').describe('the language code'),
    style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
  }),
  example: { name: 'Ada' },
  run: ({ name, lang, style }, { refuse }) => {
    const l = LANGUAGES[lang];
    if (style === 'formal' && l.formal === undefined)
      return refuse(
        noFormal
          .at('style', `${l.name} has no formal greeting`)
          .command(language.step({ lang: l.code })),
      );
    return { greeting: `${style === 'formal' ? l.formal : l.hello}, ${name}!` };
  },
});

const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: Lang.describe('the language code') }),
  example: { lang: 'de' },
  run: ({ lang }) => LANGUAGES[lang],
});

const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: Lang.describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  next: (_, friend) => [greet.step({ lang: friend.lang })],
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: { greet, language, friends: { add } },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});

if (import.meta.main) await hello.main();
```

```console
$ hello friends add --name ada --lang de
file      friends/ada.json
bytes     26
replaces  false
applied   true

Next:
  hello greet --lang de   greets one person; requires name
```

A success can name what follows. A step comes from a command handle and a partial input, so it can only name a real command, with fields that command has. `next` gets the result and the input:

```ts
next: (_, friend) => [greet.step({ lang: friend.lang })],
```

```console
$ hello friends add --name bob --lang de | jq -c '.next[0]'
{"description":"greets one person","command":"hello greet --lang de","requires":["name"]}
```

- adx derives `requires`: the required fields of `greet` that the step leaves open.
- You write `.requires('style')` only for an optional field the step still needs. It takes fields of the target command: `.requires('nmae')` does not compile.
- adx quotes every value for the shell. A step you write by hand, `{ description, command }`, must be one plain call of the tool, as the test kit reads one: no pipe, `;`, expansion or `~`, else a `DECLARATION` error when the answer writes it. A step by hand with a character that does not show goes out written again by adx, as the next list says.
- `next` runs only after a real run. A dry run answers the step that runs the same call for real.

Let the steps follow the facts of the answer, and return none when nothing follows. A step for the person, such as an upload by hand, is `step('upload the file in the web console')`: it has a `description` and no `command`.

An issue can carry a step too. `.command()` adds a command that helps. Here the issue of `greet` points at the language:

```ts
.command(language.step({ lang: l.code })),
```

```console
$ hello greet --name Ada --lang eo --style formal | jq -r '.issues[0].command'
hello language --lang eo
```

`language` is declared further down the file than `greet`. That is fine, since `run` only uses it when it runs.

The first steps of the tool itself come from `start`, a property of the tool. The commands stand above the tool, so `start` can name them, and it can read the data directory:

```ts
start: async () => {
  const friends = await friendNames();
  return friends.length === 0 ? [add.step()] : [greet.step()];
},
```

With ada and bob stored, the first step greets; with no friend stored yet, it is `friends add`:

```console
$ hello | jq -c '.next[0]'
{"description":"greets one person","command":"hello greet","requires":["name"]}
```

Without `start`, the start answer names the commands and the step to `schema`.
