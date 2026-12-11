---
description: "Declare a code with its action and hint, refuse a call at the field that is wrong, check rules across fields, and see the four actions with their exit codes."
example: "proto/examples/refuse.ts"
task: "Build a tool hello whose command greet refuses a blank name at its field, with a code of its own that carries an action and a hint."
---

# Refusing bad input with a hint

Here `greet` greets casually or formally, refuses a formal greeting in a language that has none, and refuses a blank name. The whole tool is `proto/examples/refuse.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { code, read, tool } from '@honeyglass/adx';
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

const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.string().default('en').describe('the language code'),
    style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
  }),
  example: { name: 'Ada' },
  values: { lang: languageValues },
  check: ({ name }) => (name.trim() === '' ? [blankName.at('name')] : []),
  run: ({ name, lang, style }, { refuse }) => {
    const l = byCode(lang);
    if (l === undefined)
      throw new RefusalError({
        kind: 'bug',
        step: 'greet',
        reason: `no language ${lang}, though adx checked it against its list`,
        next: 'report the bug to the maintainer of hello',
        state: 'Nothing was greeted.',
      });
    if (style === 'formal' && l.formal === undefined)
      return refuse(noFormal.at('style', `${l.name} has no formal greeting`));
    const word = style === 'formal' ? l.formal : l.hello;
    return { greeting: `${word}, ${name}!` };
  },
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
$ hello greet --name Ada --lang de --style formal
Guten Tag, Ada!
```

Some checks need your knowledge. Here `greet` gets a second option, and not every language has a formal greeting:

```ts
style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
```

Declare a code once, with its action and a hint, and refuse with it where it applies:

```ts
const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
```

The action tells the caller what to do next:

| Action  | Exit | Meaning                      |
| :------ | :--- | :--------------------------- |
| `fix`   | 1    | the caller fixes the input   |
| `ask`   | 1    | only the person can solve it |
| `retry` | 1    | a later call may succeed     |
| `bug`   | 2    | the tool broke               |

Every handler takes `(input, ctx)`. The input comes first, and `ctx` holds what this handler may use. Here that is `refuse`. `run` returns either its answer or a refusal, and `.at()` names the field:

```ts
run: ({ name, lang, style }, { refuse }) => {
  const l = byCode(lang);
  if (l === undefined)
    throw new RefusalError({
      kind: 'bug',
      step: 'greet',
      reason: `no language ${lang}, though adx checked it against its list`,
      next: 'report the bug to the maintainer of hello',
      state: 'Nothing was greeted.',
    });
  if (style === 'formal' && l.formal === undefined)
    return refuse(noFormal.at('style', `${l.name} has no formal greeting`));
  const word = style === 'formal' ? l.formal : l.hello;
  return { greeting: `${word}, ${name}!` };
},
```

```console
$ hello greet --name Ada --lang eo --style formal | jq -c '.action, .issues[0].message'
"fix"
"Esperanto has no formal greeting"
```

- The field is checked. A refusal at `'styl'` does not compile, and the compiler reports it on the line of the typo.
- The second argument of `.at()` is the message. Without it, the message repeats the hint of the code.
- adx refused an unknown `lang` before `run`, since `lang` has a source. The compiler cannot know that, so the code throws in the branch adx has ruled out. It throws a `RefusalError` of kind `bug` from `@honeyglass/utils/ts`, never a bare `Error`, so the answer says who acts next: exit 2, action `bug`.
- A refusal that concerns no field, such as an account that is switched off, uses `.issue(message)` in place of `.at()`. It has no `path`. The [tracker](guides/remote-api.md) shows one.
- A refusal of a directory that no field names, such as a data directory that holds no friend, stands at its root: `.at(home, 'The data directory holds no friend')`. Its `path` is the name of the root, `home`. A handler gets no path of a root, so adx ends the message with the directory of the call: "The data directory holds no friend, in /Users/ada/.hello".
- A field that holds a list or an object can be refused at one part of it. `.at()` then takes a list that starts with the field. [Input that has parts](guides/parts.md) shows it.
- A pure function that knows no field, such as the check of a stored file, raises its issue with `.issue()`, or at a place inside the file. The handler places it once it knows the field: `atField(issue, ['profile', ...(issue.path ?? [])])` answers the issue at `profile.blocks.nobody`, as `.at()` would have made it. Any path the issue had is replaced, and an issue at a root then stands at the field alone.
- `issueAnswer(issue)` answers an issue as the answer writes it, `{ code, path, message, hint, command }`, for a tool that shows issues inside a successful answer, such as the findings of a linter.

When a code is raised at a field that has a source, adx fills in `command` for you: the call that lists the field's values. It does so for an issue at the field itself, and at one item of a field that holds a list, since the list says what each item may be. An issue at a deeper part gets none: the list does not help with it. [Commands adx names](reference.md) says what such a command carries.

For a rule the schema cannot say, or one across several fields, give the command a `check`. It returns every issue at once. All three kinds of command take it:

```ts
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
```

```ts
check: ({ name }) => (name.trim() === '' ? [blankName.at('name')] : []),
```

adx checks in layers: the arguments, then the schema, then each value against its list, then your `check`, then your handler. Each layer collects all its issues, and a later layer runs only when the earlier ones passed.

Network and file system errors need no code of yours, and no `try`. adx sorts them into actions (see [Errors you did not map](reference.md)).
