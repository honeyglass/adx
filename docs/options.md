---
description: "Tell adx where an option's values come from, a fixed list or a source, so the option without a value lists them and a value outside the list is refused."
example: "proto/examples/values.ts"
task: "Build a tool hello whose command greet takes a language whose values a function gives, so the option alone lists them and another value is refused."
---

# Options and their values

Tell adx where an option's values come from, and three things follow. The option given without a value lists them. A value outside the list is refused. The refusal names the command that lists them.

Here `greet` takes its languages from a table in the code, and `lang` takes its values from a function, a source. The whole tool is `proto/examples/values.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';
import { RefusalError } from '@honeyglass/utils/ts';

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  // ...and 38 more
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);

const languageValues = () => LANGUAGES.map(l => ({ value: l.code, description: l.name }));

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.string().default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  values: { lang: languageValues },
  run: ({ name, lang }) => {
    const l = byCode(lang);
    if (l === undefined)
      throw new RefusalError({
        kind: 'bug',
        step: 'greet',
        reason: `no language ${lang}, though adx checked it against its list`,
        next: 'report the bug to the maintainer of hello',
        state: 'Nothing was greeted.',
      });
    return { greeting: `${l.hello}, ${name}!` };
  },
  text: result => result.greeting,
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet },
});

if (import.meta.main) await hello.main();
```

```console
$ hello greet --lang
option  lang
values  ar, de, en, eo
```

A fixed list is a `z.enum`, as `lang` of `proto/examples/read.ts` on [A command that reads](reading.md). There is nothing else to write; with that file as `hello.ts`, the calls answer:

```console
$ hello greet --lang
option  lang
values  en, de, eo
$ hello greet --name Ada --lang xx | jq -c '.issues[0] | {code, command}'
{"code":"NOT_IN_LIST","command":"hello greet --name Ada --lang"}
```

A list that is computed when needed is a function. Say `hello` grows to 42 languages, kept in a table in the code:

```ts
const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  // ...and 38 more
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);
```

A source is a function that answers the possible values. Each has a `value` and may have a `description`:

```ts
const languageValues = () => LANGUAGES.map(l => ({ value: l.code, description: l.name }));
```

`lang` becomes a plain string in the schema, and `values` of the command names its source:

```ts
lang: z.string().default('en').describe('the language code'),
```

```ts
values: { lang: languageValues },
```

The keys of `values` are fields of the input. `values: { lnag: languageValues }` does not compile. A source gets the input of the call, as far as it is known, so a list can depend on another field. The [tracker](guides/remote-api.md) shows that.

A source may refuse the call with the issues that keep it from listing. It gets `refuse` as its second argument, as a handler does, and returns `refuse(...issues)`. adx answers that refusal as the refusal of the call, for the option given alone and for a value it checks, with the action of its first issue. The teams of `tracker`, in `proto/tracker/tickets/schedule.ts`, belong to the project a call names, and their source refuses with what keeps that project from listing them, such as `PROJECT_ARCHIVED`:

```ts
const all = await api.get(['projects', project, 'teams'], Named, { on: { 410: undefined } });
if (all === undefined) return refuse(archived.at('project', `${project} is archived`));
```

Such an issue at the field whose source refused names no call that lists that field, since that call would refuse again.
