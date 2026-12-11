---
description: "Declare a command that returns a long list: an outline by default, more fields with --fields, pages with --page, and a command that shows one item in full."
example: "proto/examples/list.ts"
task: "Build a tool hello with a command that lists many languages, an outline by default and one page at a time, and a command that shows one in full."
---

# A command that returns a long list

A list can grow without end, and every line an agent reads takes space it needs for the task. So a `list` answers an outline: the few fields each item shows by default. The caller names more fields with `--fields`, and long lists come in pages.

Here `hello` lists the languages it speaks, ten to a page, and shows one language in full. The whole tool is `proto/examples/list.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { code, detailOf, id, list, paged, read, tool } from '@honeyglass/adx';

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  { code: 'es', name: 'Spanish', hello: 'Hola', formal: 'Buenos días' },
  { code: 'fr', name: 'French', hello: 'Salut', formal: 'Bonjour' },
  { code: 'hi', name: 'Hindi', hello: 'Namaste' },
  { code: 'it', name: 'Italian', hello: 'Ciao', formal: 'Buongiorno' },
  { code: 'ja', name: 'Japanese', hello: 'Konnichiwa' },
  { code: 'nl', name: 'Dutch', hello: 'Hoi', formal: 'Goedendag' },
  { code: 'pt', name: 'Portuguese', hello: 'Olá', formal: 'Bom dia' },
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);

const Language = z.object({
  code: id().describe('the language code, such as de'),
  name: z.string().describe('the language in English'),
  hello: z.string().describe('the casual greeting'),
  formal: z.string().optional().describe('the formal greeting'),
});

const languages = list({
  description: 'lists the languages hello speaks',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 10,
  run: (_, { page }) => paged(LANGUAGES, page),
});

const noLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');

const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: id().describe('the language code') }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  run: ({ lang }, { refuse }) => byCode(lang) ?? refuse(noLanguage.at('lang')),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { languages, language },
});

if (import.meta.main) await hello.main();
```

```console
$ hello language --lang de
code    de
name    German
hello   Hallo
formal  Guten Tag
```

The schema of one language, and the list:

```ts
const Language = z.object({
  code: id().describe('the language code, such as de'),
  name: z.string().describe('the language in English'),
  hello: z.string().describe('the casual greeting'),
  formal: z.string().optional().describe('the formal greeting'),
});
```

```ts
const languages = list({
  description: 'lists the languages hello speaks',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 10,
  run: (_, { page }) => paged(LANGUAGES, page),
});
```

- `id()` is a name made of letters, digits, `-` and `_`. It is safe in a path and in a URL, and adx refuses anything else.
- `key` is the field that names an item. adx always puts it first in the outline.
- `fields` lists the further fields of the outline. Both name fields of `Language`: `fields: ['nmae']` does not compile.
- The `ctx` of a list holds `page`. `paged` cuts one page out of a whole array.
- A command without input, like `languages`, leaves out `input` and `example`.
- The constant of a list is named after what it lists, here `languages`, because `list` is already the function.

```console
$ hello languages | jq -c '.result.items[0], .result.total'
{"code":"ar","name":"Arabic"}
11
$ hello languages | jq -c '.next[]'
{"description":"the following page","command":"hello languages --page 10"}
{"description":"shows one language in full","command":"hello language","requires":["lang"]}
```

The second step comes from the command that shows one item. `detailOf(languages)` is a source: it says that the field `lang` takes a key of that list, and that this command shows one item in full.

```ts
const noLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');
```

```ts
const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: id().describe('the language code') }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  run: ({ lang }, { refuse }) => byCode(lang) ?? refuse(noLanguage.at('lang')),
});
```

Three facts adx checks at startup: a list whose outline hides a field needs exactly one such command, every `id()` field needs a source, and the list a `keyOf` or `detailOf` names stands in the tool's `commands`. So every name in your tool has a command that lists the real names.

Name the fields you want, and each comes back whole:

```console
$ hello languages --fields code,formal | jq -c '.result.items[0]'
{"code":"ar","formal":"As-salamu alaykum"}
$ hello languages --fields | jq -c '[.result.values[].value]'
["code","name","hello","formal"]
```

`--page` takes the cursor the previous answer named. A handler that pages on its own server reads `page.cursor` and `page.size` and returns `{ items, nextCursor, total }`. A missing `nextCursor` ends the list. The [tracker](guides/remote-api.md) does that.
