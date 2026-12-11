---
description: "Declare a command that only reads, set its terminal form, pass input as options or as JSON, and print the JSON Schema of what it accepts."
example: "proto/examples/read.ts"
task: "Build a tool hello whose command greet only reads: it takes a name and one of three languages, and answers the greeting in that language."
---

# A command that reads

The pages of Build a tool grow `hello` one feature at a time. Each page opens with a small whole tool that shows its idea, then its new parts one by one. Every name of adx in the code, such as `id` or `root`, is an import from `@honeyglass/adx`.

Here `greet` learns three languages and greets in the one `--lang` names. The whole tool is `proto/examples/read.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const hellos = { en: 'Hello', de: 'Hallo', eo: 'Saluton' };

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  run: ({ name, lang }) => ({ greeting: `${hellos[lang]}, ${name}!` }),
  text: result => result.greeting,
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet },
});

export { greet };
if (import.meta.main) await hello.main();
```

```console
$ hello greet --name Ada --lang eo
Saluton, Ada!
```

`read` takes a function from input to output. The command moves out of the table into a constant, so that later pages can name it:

```ts
const hellos = { en: 'Hello', de: 'Hallo', eo: 'Saluton' };

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  run: ({ name, lang }) => ({ greeting: `${hellos[lang]}, ${name}!` }),
  text: result => result.greeting,
});
```

The tool lists the constant under the word that calls it. `{ greet }` is short for `{ greet: greet }`:

```ts
commands: { greet },
```

- `read` returns the command. The constant is its handle: later pages name the command through it, in next steps and in tests.
- The schema stands in the command, where you read it. A schema that several commands read gets a name of its own.
- `lang` has a default, so `run` always sees one of the three codes, while `example` may leave it out. adx types `example` by what a caller writes, and `run` by what the schema answers.
- `text` sets the terminal form. Without it, adx prints each field on a line.

```console
$ hello greet --name Ada --lang de
Hallo, Ada!
$ hello greet --input '{"name":"Ada","lang":"de"}' | cat
{"ok":true,"result":{"greeting":"Hallo, Ada!"}}
```

Options and `--input` work in one call. Both fill the same object, so an agent can append JSON to a command the tool proposed, without rewriting it. A field given by both is refused:

```console
$ hello greet --name Ada --input '{"lang":"de"}' | cat
{"ok":true,"result":{"greeting":"Hallo, Ada!"}}
$ hello greet --name Ada --input '{"name":"Bob"}' | jq -r '.issues[0].code'
REPEATED_OPTION
```

Any program can ask what the command accepts:

```console
$ hello schema greet | jq -c '.result.input.required'
["name"]
$ hello schema greet | jq -c '.result.input.properties.lang.enum'
["en","de","eo"]
```

adx prints the JSON Schema of the same Zod object it parses with, so the two never differ. An unknown field is refused, never dropped. A `z.string()` takes one visible line. For text with line breaks, use adx's `multiline()` schema.
