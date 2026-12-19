# adx

Build command-line tools that AI agents and people can both use well. In TypeScript.

## 1. What adx is

adx is a TypeScript toolkit for command-line tools. You describe each command with a Zod schema for its input, one for its answer, and a function that does the work. adx reads the arguments, checks them, writes the answer and sets the exit code.

The name is short for Agent DX: how easy a tool is for an AI agent to use. An agent is a program, often a language model, that runs your tool to do a task. It cannot ask a colleague what an option means. It reads what the tool answers.

The idea: the agent judges, and the tool checks. An agent can be wrong without noticing. So every call passes checks that refuse what does not fit and say how to fix it. A rule that stands only in the agent's prompt can be skipped. A rule in the tool cannot.

What a tool built on adx does, without code from you:

- **JSON when piped, text at a terminal.** `hello greet --name Ada | jq` gets one JSON document. The same call at a terminal prints the same keys as text, the head first, and leaves out a block that holds nothing.
- **Every mistake at once, each with its fix.** All mistakes of a call come back in one answer. Each names its field, its fix and, where one helps, a command to run.
- **Nothing passes silently.** An unknown command, option, word or input field is refused. adx never guesses.
- **Options that list their values.** `--lang` given without a value answers the languages the tool knows.
- **A schema at run time.** `hello schema greet` prints the exact input the command accepts and the form of its answer. `hello schema` prints every code and what each action of a refusal asks for.
- **Dry runs.** Every command that changes something takes `--dry-run`. It runs the same checks, answers what would happen and changes nothing.
- **Files written whole.** A command writes all of its files or none. A file that exists is replaced only with `--replace`, unless the tool builds it again from its data, and a dry run shows what the replacement changes.
- **Next steps.** The tool alone says where to start. A success names the commands that can follow, ready to run.
- **Short answers by default.** A long list answers an outline. The caller names the fields it wants, or asks for the next page.
- **One answer shape.** Every adx tool answers the same JSON, with the same four actions of a refusal and the exit codes 0, 1 and 2. An agent learns it once.
- **The person decides.** A token comes from the person's environment, never from a call. A refusal with action `ask` stops the agent until the person answers.
- **Typos that do not compile.** Every place you name a field, such as `values: { lang: ... }`, is checked by the TypeScript compiler. `values: { lnag: ... }` is an error in your editor.
- **A test kit.** One call in `node --test` probes every command for all of the above.

These points are 15 of the 16 Agent DX rules. The sixteenth is a manual for agents, the agent skill. It is yours to write: adx only checks that a skill file you name is one.

The list holds as long as your files go through `files` and your requests through a remote, the two ways adx gives you. A handler that calls `node:fs` or `fetch` itself is outside it. The test kit runs every dry run in a scratch directory against a mock server, and fails when either was touched.

Usual CLI frameworks, such as commander, yargs, oclif or cobra, parse arguments for a person who reads an error and tries again. What an agent needs on top is left to you, in every tool. oriko, a CV tool, has it written by hand: about 1,450 lines (about 950 without blank and comment lines), and about 600 lines of tests for them.

Here is one call with two mistakes. A usual framework stops at the first, as prose on stderr:

```console
$ hello greet --nmae Ada again
error: unknown option '--nmae'
```

The agent learns one mistake of two, and no fix. adx answers both in one refusal with action `fix`, and says what the call left. Each issue names its place, its fix and a command that helps:

```json
{
  "code": "UNKNOWN_OPTION",
  "path": "nmae",
  "message": "greet has no option --nmae (its value was Ada)",
  "hint": "Use an option the command lists",
  "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
}
```

## 2. Quickstart

### Install

adx needs Node 24.2 or later, which runs `.ts` files directly.

```console
$ mkdir hello && cd hello
$ pnpm init && pnpm pkg set type=module
$ printf 'autoInstallPeers: false\nstrictPeerDependencies: true\n' >> pnpm-workspace.yaml
$ pnpm add github:honeyglass/adx#<sha> github:honeyglass/utils#<sha> zod
$ pnpm add -D typescript @types/node
```

adx is in development and comes from GitHub until it is published to npm. Name it and `@honeyglass/utils` each by the full sha of a commit. adx needs utils and `zod` beside it. The two settings make the install stop with "missing peer @honeyglass/utils" when utils is left out, instead of fetching it from GitHub on its own.

Node strips the types and runs the file. It does not check them. The compiler does that, and it needs a `tsconfig.json`. One line is enough, because adx ships the base:

```json
{ "extends": "@honeyglass/adx/tsconfig.json" }
```

A tool imports from `@honeyglass/adx` and, in its tests, from `@honeyglass/adx/test`. The package also exports `@honeyglass/adx/node`, adx's internal adapter to Node, which its own tests use. It is not part of the API and can change without notice.

### One tool, one file

The two blocks below are one file, `hello.ts`. First the tool. Its one command stands in `commands`, the table of the tool's commands:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    greet: read({
      description: 'greets one person',
      input: z.object({ name: z.string().describe('who to greet') }),
      example: { name: 'Ada' },
      output: z.object({ greeting: z.string() }),
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
    }),
  },
});
```

And the line that runs a call:

```ts
if (import.meta.main) await hello.main();
```

Beside `package.json`, these two files are the whole tool: `hello.ts` and `tsconfig.json`.

### Run it

At a terminal:

```console
$ node hello.ts greet --name Ada
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  greeting  Hello, Ada!
```

Piped into another program, the same call answers JSON:

```console
$ node hello.ts greet --name Ada | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}
```

The call with two mistakes is refused with both. This is the refusal as a person sees it:

```console
$ node hello.ts greet --nmae Ada again
ok      false
code    REFUSED
action  fix
state   Nothing was changed.

issues:
  code     UNKNOWN_OPTION
  path     nmae
  message  greet has no option --nmae (its value was Ada)
  hint     Use an option the command lists
  next:
    description  shows what greet takes
    command      hello schema greet

  code     UNEXPECTED_ARGUMENT
  path     again
  message  greet takes no argument after its options
  hint     Remove the argument, or pass it as the value of an option
  next:
    description  shows what greet takes
    command      hello schema greet
$ echo $?
1
```

The tool alone tells a newcomer where to start:

```console
$ node hello.ts
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  hello 0.1.0: greets people

  Commands:
    hello greet   greets one person

next:
  description  shows every command and its input
  command      hello schema
```

The rest of this guide writes `hello` for `node hello.ts`. [How is a tool shipped and run?](#7-faq) shows how to put it on the path.

### What just happened

1. `read` made a command that only reads, and the key `greet` in `commands` is the word that calls it. Its input is a Zod schema. `.describe()` gives each field the text that `schema` and `--help` print.
2. `run` receives the parsed input. Its type, `{ name: string }`, comes from the schema. You never write it. Write `({ nmae })` and the compiler refuses it.
3. adx made the option `--name` from the field `name`. A field without `.optional()` or `.default()` is required. The same input also goes in whole as `--input '{"name":"Ada"}'`.
4. `output` is the schema of the answer. Your function returned a value, and adx checked it against `output` and wrote it: at a terminal as text with the same keys as the JSON, the head first, without a block that holds nothing; one JSON document when piped. Your code never writes to stdout itself.
5. The bad call never reached your function. adx read every argument, collected every mistake, and answered them together with exit code 1.
6. `example` is a valid input, typed by the same schema. adx checks it at startup, prints it in `hello schema greet`, and the test kit uses it as a call that must succeed.
7. `import.meta.main` is true only when Node starts this file, so a test can import `hello` without running it.

## 3. Basics

This chapter grows `hello` one feature at a time. Each section shows only the new part. Every name of adx in the code, such as `id` or `root`, is an import from `@honeyglass/adx`.

### A command that reads

`read` takes a function from input to output. Here `greet` learns three languages. The command moves out of the table into a constant, so that later sections can name it:

```ts
const hellos = { en: 'Hello', de: 'Hallo', eo: 'Saluton' };

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
  }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang }) => ({ greeting: `${hellos[lang]}, ${name}!` }),
  text: result => result.greeting,
});
```

The tool lists the constant under the word that calls it. `{ greet }` is short for `{ greet: greet }`:

```ts
commands: { greet },
```

- `read` returns the command. The constant is its handle: later sections name the command through it, in next steps and in tests.
- The schema stands in the command, where you read it. A schema that several commands read gets a name of its own.
- `lang` has a default, so `run` always sees one of the three codes, while `example` may leave it out. adx types `example` by what a caller writes, and `run` by what the schema answers.
- `example` is required as soon as the input has a required field, here `name`, since the test kit probes the command with it. Without it the command does not compile: the compiler says `Property 'example' is missing`.
- `text` sets the text of the result at a terminal, below the head. Without it, adx prints each field on a line.

```console
$ hello greet --name Ada --lang de
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  Hallo, Ada!
$ hello greet --input '{"name":"Ada","lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
```

Options and `--input` work in one call. Both fill the same object, so an agent can append JSON to a command the tool proposed, without rewriting it. A field given by both is refused:

```console
$ hello greet --name Ada --input '{"lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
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

### Options and their values

Tell adx where an option's values come from, and three things follow. The option given without a value lists them. A value outside the list is refused. The refusal names the command that lists them.

A fixed list is a `z.enum`, as `lang` above. There is nothing else to write:

```console
$ hello greet --lang
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  option  lang
  values  en, de, eo
$ hello greet --name Ada --lang xx | jq -c '.issues[0] | {code, command: .next[0].command}'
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

The keys of `values` are fields of the input. `values: { lnag: languageValues }` does not compile. A source gets the input of the call, as far as it is known, so a list can depend on another field. The [tracker](#wrapping-a-remote-api) shows that.

A source may refuse the call with the issues that keep it from listing. It gets `refuse` as its second argument, as a handler does, and returns `refuse(...issues)`. adx answers that refusal as the refusal of the call, for the option given alone and for a value it checks, with the action of its first issue. The teams of `tracker` belong to the project a call names, and their source refuses with what keeps that project from listing them, such as `PROJECT_ARCHIVED`:

```ts
const all = await api.get(['projects', project, 'teams'], Named, { on: { 410: undefined } });
if (all === undefined) return refuse(archived.at('project', `${project} is archived`));
```

Such an issue at the field whose source refused names no call that lists that field, since that call would refuse again.

### Refusing bad input with a hint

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

```ts
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
```

The action tells the caller what to do next:

| Action  | Exit | Meaning                                  |
| :------ | :--- | :--------------------------------------- |
| `none`  | 0    | the call succeeded: read result and next |
| `fix`   | 1    | the caller fixes the input               |
| `ask`   | 1    | only the person can solve it             |
| `retry` | 1    | a later call may succeed                 |
| `bug`   | 2    | the tool broke                           |

Every handler takes `(input, ctx)`. The input comes first, and `ctx` holds what this handler may use. Here that is `refuse`. `run` returns either its answer or a refusal, and `.at()` names the field:

```ts
run: ({ name, lang, style }, { refuse }) => {
  if (name.trim() === '') return refuse(blankName.at('name', 'The name holds no letter'));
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
- The second argument of `.at()` is the message: it says what is wrong in this call, and the hint of the code says what to do. A refusal without a message does not compile, and from a tool without types it answers a `DECLARATION` bug in place of the issue. A place that is no field, path or root does not compile either, and from a tool without types it answers a `DECLARATION` bug too.
- adx refused an unknown `lang` before `run`, since `lang` has a source. The compiler cannot know that, so the code throws in the branch adx has ruled out. It throws a `RefusalError` of kind `bug` from `@honeyglass/utils/ts`, never a bare `Error`, so the answer says who acts next: exit 2, action `bug`.
- A refusal that concerns no field, such as an account that is switched off, uses `.issue(message)` in place of `.at()`. It has no `path`. The [tracker](#wrapping-a-remote-api) shows one.
- A refusal of a directory that no field names, such as a data directory that holds no friend, stands at its root: `.at(home, 'The data directory holds no friend')`. Its `path` is the name of the root, `home`. A handler gets no path of a root, so adx ends the message with the directory of the call: "The data directory holds no friend, in /Users/ada/.hello".
- A field that holds a list or an object can be refused at one part of it. `.at()` then takes a list that starts with the field. [Input that has parts](#input-that-has-parts) shows it.
- A pure function that knows no field, such as the check of a stored file, raises its issue with `.issue(message)`, or at a place inside the file. The handler places it once it knows the field, with `.at`, the word a code has: `issue.at(['profile', ...(issue.path ?? [])])` answers the issue at `profile.blocks.nobody`, as the code's `.at()` would have made it. `issue.at` takes the places the code's `.at()` takes, a field, a path or a root, and no message, since the issue has one. Any path the issue had is replaced, and an issue at a root then stands at the field alone.
- `issueAnswer(issue)` answers an issue as the answer writes it, `{ code, path, message, hint, next }`, for a tool that shows issues inside a successful answer, such as the findings of a linter.

> [!WARNING]
> `issueAnswer(issue)` writes a step for the person as it stands. An issue whose step names a command, such as `language.step()`, or `schema`, is refused as a `DECLARATION` bug: only a call of the tool writes that line.

When a code is raised at a field that has a source, adx gives the issue a step in its `next` for you: the call that lists the field's values. It does so for an issue at the field itself, and at one item of a field that holds a list, since the list says what each item may be. An issue at a deeper part gets none: the list does not help with it. [Commands adx names](#6-what-every-tool-gets) says what such a command carries.

A rule the schema cannot say, or one across several fields, stands in the handler too, before its work: the first line of `run` refuses a name with no letter. One `refuse` takes every issue at once, so a rule that finds several mistakes answers them all in one answer.

adx checks in layers: the arguments, then the schema, then each value against its list, then your handler. Each layer collects all its issues, and a later layer runs only when the earlier ones passed.

Network and file system errors need no code of yours, and no `try`. adx sorts them into actions (see [Errors you did not map](#6-what-every-tool-gets)).

### A command that returns a long list

A list can grow without end, and every line an agent reads takes space it needs for the task. So a `list` answers an outline: the few fields each item shows by default. The caller names more fields with `--fields`, and long lists come in pages.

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
42
$ hello languages | jq -c '.next[]'
{"description":"the following page","command":"hello languages --cursor 10"}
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
  output: Language,
  run: ({ lang }, { refuse }) =>
    byCode(lang) ?? refuse(noLanguage.at('lang', `hello speaks no language ${lang}`)),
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

`--cursor` takes the `nextCursor` of the previous answer. Its value is no page number: the list or its server chose it, so an agent passes it on as it came. A handler that pages on its own server reads `page.cursor` and `page.size` and returns `{ items, nextCursor, total }`. A missing `nextCursor` ends the list. The [tracker](#wrapping-a-remote-api) does that.

### A command that changes something

An `effect` takes a group `plan`: `output` declares what the dry run answers, and the function `run` computes it. `run` runs every check, stages the files to write, and answers what will happen. adx writes the staged files after `run` returns. On a dry run adx writes nothing.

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
  (await home.list('friends', '.json', { label: 'friend' })).map(f => f.stem);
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
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
});
```

The table lists the command in a group. A group is a table inside the table:

```ts
commands: {
  friends: { add },
},
```

- `files.write` stages one file and answers `{ file, bytes, replaces }`. That is also the answer of the command, so its `plan.output` is `Written`, the schema adx exports for that answer.
- `existing` is the source for a new name. A new name has no list of valid values, but a list of names that already exist. `existing` answers those when `--name` comes without a value. It refuses nothing.
- The group makes the call `hello friends add`, and `hello friends` alone lists its commands.

```console
$ hello friends add --name ada --lang de --dry-run | jq -c '.code, .result'
"PLANNED"
{"file":"friends/ada.json","bytes":26,"replaces":false}
$ hello friends add --name ada --lang de --dry-run | jq -r '.next[0].command'
hello friends add --name ada --lang de
```

```console
$ hello friends add --name ada --lang de
ok      true
code    APPLIED
action  none
state   Written: friends/ada.json.

result:
  file      friends/ada.json
  bytes     26
  replaces  false
```

The dry run and the real run answer the same fields in `result`. They differ in `code`, `state` and `next`: the dry run answers `PLANNED`, `Nothing was changed.` and the step that runs the same call for real; the real run answers `APPLIED`, `Written: friends/ada.json.` and no step. adx gives `--dry-run` to every `effect`, for every combination of arguments, and it cannot be switched off. Commands made with `read` and `list` refuse it like any unknown option.

The same call again writes nothing. The file already holds these bytes, so nothing can be lost, and the call needs no `--replace`. The answer says `unchanged: true`, on a dry run too. The real run still answers `code: APPLIED` and `state: Nothing was changed.`, because the file is in the wanted state afterwards:

```console
$ hello friends add --name ada --lang de | jq -c '.result'
{"file":"friends/ada.json","bytes":26,"replaces":false,"unchanged":true}
```

A call that writes other content to the same name is refused, because the file now exists. Whether a file is replaced is decided by the write alone. The refusal already comes in `plan`, so a dry run shows it too:

```console
$ hello friends add --name ada --lang en | jq -c '.issues[0] | {code, hint}'
{"code":"ALREADY_EXISTS","hint":"add --replace to replace friends/ada.json"}
$ hello friends add --name ada --lang en | jq -r '.issues[0].next[0].command'
hello friends add --name ada --lang en --replace --dry-run
```

The command is a dry run. It shows what the replacement changes, before anything is replaced:

```console
$ hello friends add --name ada --lang en --replace --dry-run
ok      true
code    PLANNED
action  none
state   Nothing was changed.

result:
  file      friends/ada.json
  bytes     26
  replaces  true
  changes   {"added":[],"changed":["lang"],"removed":[],"more":0}

next:
  description  the same call for real
  command      hello friends add --name ada --lang en --replace
```

Without `--dry-run` the same call replaces the file. Whether an agent may replace the person's data is for its skill to say. Most skills ask the person first.

Every effect takes `--replace`. A call with `--replace` to a new name passes. A call with `--replace` whose plan stages no `files.write` is refused with `UNKNOWN_OPTION`. An effect that never replaces a file switches the option off with `replace: false`. `schema` then does not list it. If such a command still writes over an existing file, the hint is "pick another name", never "add --replace". A file the tool builds again from its data needs no `--replace` at all: see [A file the tool builds again](#a-file-the-tool-builds-again).

An effect that sends something, such as a request to a server, adds a second group, `apply`: `output` declares what the send adds, the function `run` sends, and `verify` names the call that shows whether the send took effect. On a dry run only `plan` runs. The [tracker](#wrapping-a-remote-api) shows it.

### Next steps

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
- adx quotes every value for the shell. A step is made by `command.step(input)`, `schema.step(name)` or `step(text)`, so the command exists and its options fit its fields; whether the call succeeds is decided when it runs. A step written by hand, given where the types do not look, is a `DECLARATION` error.
- `next` runs only after a real run. A dry run answers the step that runs the same call for real.

Let the steps follow the facts of the answer, and return none when nothing follows. A step for the person, such as an upload by hand, is `step('upload the file in the web console')`: it has a `description` and no `command`.

An issue can carry a step too, in its `next`. `.next()` gives the issue a step that helps; each call adds one behind the others. Here the issue of `greet` points at the language:

```ts
.next(language.step({ lang: l.code })),
```

```console
$ hello greet --name Ada --lang eo --style formal | jq -r '.issues[0].next[0].command'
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

With no friend stored yet, the first step creates one:

```console
$ hello | jq -c '.next[0]'
{"description":"remembers a friend","command":"hello friends add","requires":["name","lang"]}
```

Without `start`, the start answer names the commands and the step to `schema`.

### The tool explains itself

A tool built on adx holds no guide text and no free help text. An agent learns it from four answers, all made from your declarations:

- The tool alone names its commands and the first steps (`start`).
- `hello schema` names the tool as the start answer does, with its name, version, description and skill, then every command, every code with its action and hint, and what each action asks the caller to do.
- Every success names its next steps.
- Every refusal names the fix, and a command that helps.

```console
$ hello schema | jq -c '.result.actions.ask, .result.codes[0]'
{"exitCode":1,"description":"only the person can solve it: stop and ask"}
{"code":"UNKNOWN_COMMAND","action":"fix","hint":"Use a command the tool lists"}
```

`hello schema greet` shows what one command takes. Its `options` list what a call can give: an entry with `field` is a field of the input, `global` marks a global field, and `lists` one whose option alone lists its values. A field only `--input` takes has `field` and no `option`. `fields` names only fields of the output: the ones `--fields` takes, and `listing.fields`, the outline of a list. `hello greet --help` answers the same JSON as `hello schema greet`; at a terminal it prints a text for people instead: the command with its description, the options with what each takes, and the example.

What is no step belongs in an agent skill: when to use the tool, the flow of a typical task, when to stop and ask the person. A skill is a Markdown manual for agents. It is the one Agent DX rule adx does not build in: the skill is yours, and the tool never opens, embeds or prints it.

A tool can name its skill with `skill`, the name of the skill: lowercase letters, digits and hyphens, from a letter or digit on, at most 64 characters, as Claude Code names skills. Any other form is a `DECLARATION` error at startup. So is every other name of the tool without its form, since the names end up in paths and command lines: the tool's name has the form of a skill name, a root and a stored kind are letters, digits and `-`, a code is capital letters, digits and `_`, and a variable letters, digits and `_`, no digit first. The version is a token of RFC 9110, such as `0.1.0` or `2.1.0-rc.1`: letters, digits and ``!#$%&'*+-.^_`|~``, no space, since every request names it in `user-agent`. No root is named like an option of adx, such as `input`, which it would hide. The skill lies where Claude Code looks for it, `~/.claude/skills/<name>/SKILL.md`, and the tool's own install puts it there. This is the tool of this chapter in full. `count` is one more command of the group `friends`: it counts the friends.

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  roots: [home],
  commands: {
    greet,
    languages,
    language,
    friends: { add, count },
  },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});
```

```console
$ hello | jq -c '.result | {name, skill}'
{"name":"hello","skill":"hello"}
```

Without `skill`, the start answer and `schema` show `"skill": null`, and nothing is checked. With it, the test names the repository's `SKILL.md` in `samples.skillFile`, relative to the test's working directory; a test that names none fails the check. The test kit copies the file into a scratch home at `.claude/skills/<name>/SKILL.md`, finds it there by its name, reads its start and checks two facts: the file exists, and it is a skill, which means it starts with a frontmatter that has `name` and `description`:

```markdown
---
name: hello
description: Greets people in their language. Use it when the user wants a greeting.
---
```

The kit does not read the commands, options or codes in the file. If you want a test that checks the manual against the tool, write it yourself.

## 4. The data directory

A tool stores data so that a later call finds it again. That can be the next command, a new session or the person. For an agent the data directory is often the only thing that lasts from one session to the next: it holds saved queries, templates or profiles.

Many tools need no data directory. A linter reads code and answers. A tool that only asks a server keeps its data on the server. Leave the data directory out when your tool stores nothing for later.

### Where the directory lies

The directory is a root from `envDir`, declared once and listed in `roots`:

```ts
const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
```

- adx derives the place from the tool's name: `hello` keeps its data in `~/.hello`. `~` is the home directory on every system, so on Windows the directory is `C:\Users\<name>\.hello`.
- A second argument sets a location of its own, such as `envDir('NOTES_HOME', '~/notes')`.
- adx does not split settings from data on its own, and it reads no `XDG_*` variable and no `%APPDATA%`.
- The default directory may be missing. It then counts as empty. A read and a dry run create nothing. The first real write creates the directory.
- A root must stand in `roots`. `schema` then lists it, and the test kit can point it at a scratch directory.
- `description` says what the directory holds, as a command's `description` says what it does. It is required: a root without it does not compile, and is a `DECLARATION` error at startup. `schema` shows it beside the root, with the location the root lies at by default: `~/.hello`, a location of its own, the nearest directory that holds the marker, or the working directory.
- A field may not have the name of a root, since an issue can stand at a root by its name. Such a field is a `DECLARATION` error at startup.

### Moving the directory

The directory can be moved in two ways: by the variable the root names, here `HELLO_HOME`, and by an option named after the root, here `--home`. Every command of the tool takes the option, and it cannot be switched off. If both are given, the option wins.

The tool called alone takes the option too, since its first steps read the directory. A group called alone, `schema` and `--version` answer the same in every directory, so the option changes nothing there. They refuse it with one issue, `UNKNOWN_OPTION`, whose message says to leave it out:

```console
$ hello --home /tmp/h | jq -r '.next[0].command'
hello greet --home /tmp/h
$ hello friends --home /tmp/h | jq -c '.issues[0] | {code, command: .next[0].command}'
{"code":"UNKNOWN_OPTION","command":"hello friends"}
```

When the directory is not the default one, adx carries it into every command it names, in a next step and in an issue, the tool called alone included. A command to a group called alone names none, since the group refuses the option. adx carries the directory whether the variable or the option set it:

```console
$ HELLO_HOME=/tmp/h hello friends add --name eve --lang de | jq -r '.next[0].command'
hello greet --lang de --home /tmp/h
```

The reason: many agents run each command in a new shell, and a variable does not survive from one shell call to the next. Without the option, a named command followed word for word would land in the real data.

A directory named by the variable or the option must exist, as an absolute path or with `~`. An empty value, a relative path, a file and a missing directory are refused with `ROOT_NOT_FOUND`, action `ask`, a directory the system refuses, such as one below a directory without the right to enter, with `SYSTEM_REFUSED`, action `ask`. Both stand at the root, so their `path` is `home`. adx never falls back to `~/.hello`.

```console
$ HELLO_HOME= hello friends add --name | jq -r '.issues[0].code'
ROOT_NOT_FOUND
$ hello friends add --name --home /tmp/nope | jq -r '.issues[0].code'
ROOT_NOT_FOUND
```

### Changing a file with `files.update`

Some commands exist to change a file: an edit, an update, an append. They use `files.update`. It takes the file, a size limit for the read, and a function from the old text to the new one:

```ts
const friends = async () => (await friendNames()).map(name => ({ value: name }));
```

`friends edit` takes the same input as `friends add`. Four commands of this chapter read that schema, so it now has a name:

```ts
const Friend = z.object({
  name: id().describe("the friend's short name"),
  lang: z.string().describe("the friend's language code"),
});
```

```ts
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
```

- adx reads the file itself and calls your function with its text. `LIMIT` is your own number, such as 65,536: the read stops at that size.
- `files.update` takes no `--replace`, so the command says `replace: false`.
- It never creates a file. If the file is missing, adx refuses with `FILE_NOT_FOUND`, action `fix`. A link, a directory or a special file at its place is `NOT_A_FILE`, and nothing changes: `files.update` takes no `--replace` and reads the file first.
- A change that answers the text the file already holds writes nothing. The answer then says `replaces: false` and `unchanged: true`, as for a `write` of the same bytes.
- As with `write`, the refusal comes in `plan`, the answer shows what changes, and a dry run writes nothing.

```console
$ hello friends edit --name ada --lang en --dry-run | jq -c '.result.changes.changed'
["lang"]
```

Which of the two a command uses follows from its purpose:

| The command             | Use            |
| :---------------------- | :------------- |
| adds, creates, saves    | `files.write`  |
| edits, updates, appends | `files.update` |

Known CLIs make the same split: `docker context create` and `docker context update`, `gh alias set` with `--clobber`, `git config` with `--append` and `--replace-all`.

### A file the tool builds again

Some files are derived: the tool builds them again from what it stores, such as an export or a built document. Every call writes such a file anew. A `--replace` that every call needs is added without a thought, and then it guards nothing.

`friends export` writes the names of all friends into a file for others to read. The command says `replace: 'always'`:

```ts
replace: 'always',
plan: {
  output: Written,
  run: async ({ file }, { files }) => {
    const names = (await friendNames()).join('\n');
    return files.write(file, names, { mode: 0o644 });
  },
},
```

- Every `files.write` of the command replaces an existing file without `--replace`. The answer says so, as for every replace: `replaces: true`, and `changes`. A dry run answers the same, before the file is touched.
- The command is the only place that says it. `files.write` takes no option for it, and `schema` reads the same line.
- The command takes no `--replace`, as with `replace: false`.
- It covers every file the command writes. A command that writes a derived file and a kept file in one call cannot use it: cut it into two commands, or leave it behind `--replace`.
- It is for derived files only. Data that someone keeps, such as a friend, stays behind `--replace`.

```console
$ hello friends export --file public/friends.txt | jq -c '.result | {file, replaces}'
{"file":"public/friends.txt","replaces":true}
$ hello schema friends export | jq -c '.result.replace'
"always"
```

`mode` is explained under [Files](#6-what-every-tool-gets).

### Reading a file

`home.file(...)` answers a `File`. It has `path`, `typed`, `exists`, `text(limit)`, `bytes(limit)` and `json(limit, schema)`. `typed` is the path as the caller typed it for a path field, so an answer can name it that way; as your code wrote it for `home.file(...)`; and relative to the root, as `path`, for an entry a list or a walk found. adx expands no `~`: a shell does, so `--from ~/q3.md` arrives as an absolute path, and `--from '~/q3.md'` names a directory `~`. Every read takes a limit and stops there, and `json` checks the content against the schema:

```ts
run: ({ name }) => friendFile(name).json(LIMIT, Friend),
```

`home.file(path, { at, label })` takes two words beside the path: `at`, the field of the call the file belongs to, and `label`, the word for the file in a sentence. `friendFile` says `{ at: 'name', label: 'friend' }`. Every refusal of the file stands at that field, and its message names the label: a file that holds no JSON is `STORED_INVALID` at `name`, "The friend friends/ada.json holds no JSON". So does a missing file, a system error and a file that exists. `label` is required: a file without it does not compile, and is a `DECLARATION` error at the call. Without `at`, the file stands at its own root, as `{ at: home }` says. adx checks `at` before every use of the file, whether the use fails or not: it must be a top field of the command that runs, or the file's own root. A typo, another root or a root of no tool is a `DECLARATION` error.

A path stays inside its root, and a read follows no link: reading a link, a directory or a special file, such as a pipe, is refused with `NOT_A_FILE`. `exists` is true for anything that stands at the path, so a read after it meets such an entry with that refusal, never as a missing file. [Files](#6-what-every-tool-gets) in the reference has the rules for links.

### No secrets

adx stores no secrets. A tool reads a token from an environment variable it declares, such as `bearer('TRACKER_TOKEN')`. `schema` names the variable, never its value. A missing variable is a refusal with action `ask`: only the person can supply a token. A token goes only over `https`, or over `http` to the machine itself (`localhost`, `127.0.0.1`, `[::1]`). Any other `http` URL of a remote with a token is refused with `URL_NOT_ALLOWED` before a request leaves; one fixed in the tool is a `DECLARATION` error at startup. The URL a variable names, such as `TRACKER_URL`, must lie on the host of the fallback or on a host the tool lists as the third argument of `envUrl`, such as `envUrl('TRACKER_URL', 'https://tracker.example.com/api', ['staging.tracker.example.com'])`, with its port when it is not the default one. Any other host is refused with `URL_NOT_ALLOWED` before a request leaves, with a token or without, since an agent can set the variable per call. Under the test kit (`ADX_MOCKS_ONLY`) a request goes only to a mock on `127.0.0.1`, and carries the token `adx-kit-token`, never the one of the variable: a program cannot tell the kit from a caller who sets the same variables, so a secret never reaches a mock or anything posing as one. adx's requests never go through a proxy the environment names, such as `HTTP_PROXY` with `NODE_USE_ENV_PROXY`, so the token reaches only the host of the URL. adx has no keychain and no `login` command.

### What is not covered yet

adx cannot delete a stored file yet, and it does not coordinate two calls that write the same file at the same moment. [Known limits](#8-known-limits) says what that means for a tool.

[Files](#6-what-every-tool-gets) in the reference has the details: file modes and the list of changes. [Stored data that changes its format](#stored-data-that-changes-its-format) shows how a newer tool reads older files.

## 5. Advanced

Each use case below is a whole tool, shown piece by piece.

### Wrapping a remote API

`tracker` reads and files tickets in a ticket tracker over its JSON API. Most calls work on one project, here `checkout-web`.

Four new parts appear:

- **A remote**: `remote()` binds the tool to one host. Your code reads through it with `get`, and each response passes a Zod schema before your code sees it. A request that changes something is built with `post` and sent only by `act.send` in `apply`, so a dry run cannot send it. A remote for the open web reads a URL the call names; [Reading the open web](#wrapping-a-remote-api) below shows it.
- **A global input**: `global()` declares input that every command shares, such as the project. adx carries it into every command it names.
- **A long list as a source**: `detailOf` and `keyOf` point a field at `ticket list`, since ticket keys are too many to print.
- **Directories**: `tracker` has seven commands, too many to read in one file. It is cut by feature, and one file holds the tool.

**The layout.** adx reads no directory name, no file name and no order of imports. A command is a value, and the table of the tool takes it from wherever it lies. So the cut is yours. This one keeps a simple rule: a feature directory imports only from `core/` and from itself, and only `cli/` puts features together.

```text
tracker/
├── bin/tracker.ts          the program: runs the tool
├── cli/tracker.ts          the tool and the table of its commands
├── tickets/                one feature
│   ├── ticket.schema.ts    the schema five commands read
│   ├── list.ts             ticket list
│   ├── show.ts             ticket show
│   ├── create.ts           ticket create
│   ├── schedule.ts         ticket schedule
│   ├── close.ts            ticket close
│   └── stats.ts            stats
├── user/whoami.ts          a second feature: whoami
├── core/tracker.ts         what features share: the server and the project
└── tests/tracker.test.ts   the tests
```

**What the features share** lies in `core/tracker.ts`. First the remote, with its label, the words a message names it by, the variable for its URL and the variable for its token:

```ts
export const api = remote('tracker', {
  label: 'the tracker',
  url: envUrl('TRACKER_URL', 'https://tracker.example.com/api'),
  auth: bearer('TRACKER_TOKEN'),
});
```

Then the global input. `global()` declares it once and answers the three kinds of command, with the project typed into every handler. The features take `read`, `list` and `effect` from here, not from adx:

```ts
export const project = global({
  input: z.object({
    project: id().describe('the project key, such as checkout-web'),
  }),
  example: { project: 'checkout-web' },
  values: { project: projects },
});

// read, list and effect, with the project typed into every handler
export const { read, list, effect } = project;
```

`projects` is the source of the project's values. It asks the server and answers the possible values:

```ts
export const Named = z.array(z.object({ name: z.string(), description: z.string().default('') }));

const projects = async () =>
  (await api.get(['projects'], Named)).map(p => ({
    value: p.name,
    description: p.description,
  }));
```

A global field takes every source but `keyOf` and `detailOf`, which do not compile there: a list is made before the global input, so no tool with one could list it.

The `example` of `global()` holds the values of the global fields for every command. A command needs an `example` of its own only for a required field of its own, so one whose only required field is `project` names none.

**The server's response** for a ticket is a schema that five commands read. So it has a name and a file of its own in the feature, `tickets/ticket.schema.ts`:

```ts
export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});
```

**The list**, in `tickets/list.ts`. The server pages, and the handler passes its cursor through. `project` stands in the input beside the command's own fields. Only this command reads the schema of a page, so it stands in this file:

```ts
const TicketListing = z.object({
  items: z.array(Ticket),
  nextCursor: z.string().optional(),
  total: z.number(),
});
```

```ts
export const tickets = list({
  description: 'lists the tickets of a project',
  input: z.object({
    state: z.enum(['open', 'closed']).default('open').describe('open or closed'),
  }),
  item: Ticket,
  key: 'id',
  fields: ['title', 'state'],
  run: ({ project, state }, { page }) => {
    const query = { state, cursor: page.cursor, limit: page.size };
    return api.get(['projects', project, 'tickets'], TicketListing, { query });
  },
});
```

The constant is `tickets`, after what the command lists. The table of the tool gives the command its word, `list`.

**The command that shows one ticket**, in `tickets/show.ts`:

```ts
const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use a key the list command answers');
```

```ts
export const show = read({
  description: 'shows one ticket in full',
  input: z.object({ id: id().describe('the ticket id') }),
  example: { id: 'CW-112' },
  values: { id: detailOf(tickets) },
  output: Ticket,
  run: async ({ project, id }, { refuse }) => {
    const path = ['projects', project, 'tickets', id];
    const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
    return ticket ?? refuse(noTicket.at('id', `${project} has no ticket ${id}`));
  },
});
```

- A path is an array of segments, and adx encodes each one. A value can never add a `/` or a `?` to the URL.
- `on` maps a status to the value `get` answers for it. With `{ 404: undefined }` the answer is a ticket or `undefined`. Any other status can stand there too, such as a 409. Without `on`, a 404 is a failure like any other.
- `output` is the schema of the answer, and every `read` declares one: the caller can cut the answer with `--fields`, and `schema` shows it. `run` answers what `output` declares; adx parses each answer with it before it answers, so a key it does not declare is a `DECLARATION` bug, and a default or a transform of it applies.

**The command that files a ticket**, in `tickets/create.ts`. It sends, so it has `apply` beside `plan`:

```ts
export const create = effect({
  description: 'files a new ticket',
  input: z.object({
    title: z.string().describe('the one-line title'),
    body: multiline().default('').describe('the description, Markdown'),
    label: z.array(z.string()).default([]).describe('a label; may repeat'),
  }),
  example: { title: 'Pay button overlaps the footer', label: ['bug'] },
  values: {
    label: requires(['project'], async ({ project }) => {
      const all = await api.get(['projects', project, 'labels'], Named);
      return all.map(l => ({ value: l.name, description: l.description }));
    }),
  },
  replace: false,
  plan: {
    output: z.object({ project: z.string(), title: z.string(), labels: z.array(z.string()) }),
    run: ({ project, title, label }) => ({ project, title, labels: label }),
  },
  apply: {
    output: z.object({ ticket: Ticket }),
    run: async ({ project, title, body, label }, { act }) => {
      const data = { title, body, labels: label };
      const request = api.post(['projects', project, 'tickets'], data);
      return { ticket: await act.send('the new ticket', request, Ticket) };
    },
    verify: () => tickets.step(),
  },
  next: ({ ticket }) => [show.step({ id: ticket.id })],
});
```

- The labels belong to a project, so their source always needs the project first and names it once, in `requires(['project'], source)`. When adx asks the source for the labels while the project is missing, it answers `MISSING_VALUE` at `project`; it calls the source only with the project, so `project` is a string there. The source stands in `values`, and adx types its input from the command: `requires(['projekt'], ...)` does not compile.
- `plan.run` answers what will be sent. That is the answer of the dry run. `plan.output` is its schema, every `effect` declares one, and `plan.run` must answer what it declares.
- `apply.run` returns only what the real run adds. The real run answers what `plan.run` returned and what `apply.run` returned, joined: everything the dry run answered, plus `ticket`. So an agent that read the dry run can read the real answer with the same code. `apply.output` declares the second part, and `apply.run` must answer what it declares. A field stands in `plan.output` or in `apply.output`, never in both, and `apply.output` names every field `apply.run` adds: a field it does not name could replace a checked field of `plan.output`. `schema` shows the answer of either run, with the keys of `apply.output` optional.
- `act` exists only in the `ctx` of `apply.run`, and adx never calls `apply.run` on a dry run. `act` only sends. Files are staged in `plan`, so no refusal for a file can come after a send.
- `next` gets the merged result, so `ticket` is there without a check.
- `apply.verify` is the step adx names when it cannot know what a failed call left. An `apply` without `verify` does not compile.
- `replace: false`: this command writes no file, so it takes no `--replace`.

**The tool**, in `cli/tracker.ts`, is the only file that sees every feature:

```ts
export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads and files tickets',
  remotes: [api],
  commands: {
    ticket: { list: tickets, show, create, schedule, close },
    whoami,
    stats,
  },
  next: [after(whoami, () => [tickets.step()])],
  start: () => [tickets.step()],
});
```

- The tool names no global input: it takes the one its commands were made for, here `project`, which gives every command the option `--project`. A command made without it, or for another global input, does not compile in this table.
- `--help` and `schema` list the global fields before a command's own, and adx checks their values first, so a source of an own field gets their checked values.
- A key of `commands` is one word of the call, and a table inside the table is a group: `tracker ticket list`, `tracker ticket show`, `tracker whoami`. No command and no group at the top of the command table may be named `schema`: adx's own `schema` would hide it. A nested one, such as `tool profile schema`, stays allowed. That is a `DECLARATION` error at startup.
- A directory and a word are independent. `stats.ts` lies in `tickets/`, and its call is `tracker stats`.
- `next` and `after` are shown at the end of this section, under "A step across directories".

And `bin/tracker.ts` is the whole program:

```ts
import { tracker } from '../cli/tracker.ts';

await tracker.main();
```

The token comes from `TRACKER_TOKEN`. The person sets it, and `tracker schema` names the variable, never its value. A test points `TRACKER_URL` at a mock server.

**Listing tickets.** The outline holds the key and the two fields the list named:

```console
$ tracker ticket list --project checkout-web | jq -c '.result.items[0], .result.total'
{"id":"CW-131","title":"Coupon field accepts expired codes","state":"open"}
73
$ tracker ticket list --project checkout-web | jq -r '.next[].command'
tracker ticket list --project checkout-web --cursor eyJvIjo1MH0
tracker ticket show --project checkout-web
```

The second step still needs the key: its `requires` is `["id"]`.

**One ticket, cut to two fields.** `ticket show` has an `output`, so it takes `--fields`:

```console
$ tracker ticket show --project checkout-web --id CW-131 --fields title,state | jq -c '.result'
{"title":"Coupon field accepts expired codes","state":"open"}
```

**A key that does not exist.** Your code only refused with `TICKET_NOT_FOUND` at `id`. Because `id` has a source, adx adds the list command, with the project of the call:

```console
$ tracker ticket show --project checkout-web --id CW-999 | jq -c '.issues[0] | {code, command: .next[0].command}'
{"code":"TICKET_NOT_FOUND","command":"tracker ticket list --project checkout-web"}
```

`tracker ticket show --project checkout-web --id`, with the key left empty, answers the same `command` with the code `MISSING_VALUE`. 73 keys are too many to print, so adx points at the list.

**Labels need the project first.** The label source stands in `requires(['project'], ...)`, and the call gives no project. adx refuses with one issue `MISSING_VALUE` at the missing field, and the step in its `next` lists the values:

```console
$ tracker ticket create --label | jq -c '.issues[] | {code, path, command: .next[0].command}'
{"code":"MISSING_VALUE","path":"project","command":"tracker ticket create --project"}
$ tracker ticket create --project checkout-web --label | jq -c '[.result.values[].value]'
["bug","checkout","design","payments"]
```

**Creating a ticket.** The dry run checks the labels against the server, and sends nothing. The real run answers the same fields and adds the ticket:

```console
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug --dry-run | jq -c '.code, .result'
"PLANNED"
{"project":"checkout-web","title":"Totals round twice","labels":["bug"]}
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug | jq -c '.result | keys'
["labels","project","ticket","title"]
```

The step of the dry run is the same call without `--dry-run`, with the title in quotes. The step of the real run is `tracker ticket show --project checkout-web --id CW-132`.

**A busy server.** You mapped no status. adx tries a read again up to 3 times, with a growing pause, on a network error, a 429 or a 503. If the server stays busy:

```console
$ tracker ticket list --project checkout-web | jq -c '{action, state, code: .issues[0].code}'
{"action":"retry","state":"Nothing was changed.","code":"SERVER_BUSY"}
```

**A send is never tried again by adx.** The connection drops after `ticket create` sent its request. adx cannot know whether the ticket exists, says so, and names the `verify` step:

```console
$ tracker ticket create --project checkout-web --title 'Totals round twice' | jq -r '.action, .state'
retry
Sent without a response, may have taken effect: the new ticket.
$ tracker ticket create --project checkout-web --title 'Totals round twice' | jq -r '.issues[0].next[0].command'
tracker ticket list --project checkout-web
```

The label you gave `act.send`, "the new ticket", is how `state` names the request. A command that sends several requests gets each one listed as responded, refused, or sent without a response.

**A server that answers something else.** If the server drops a field, or sends `"state": "archived"`, the response fails the `Ticket` schema. adx refuses with `SERVER_REFUSED`, action `ask`, and the schema's issues in the message. Your code never sees the bad value.

**No token.** Without `TRACKER_TOKEN`, every call that reaches the server is refused with `ENV_MISSING`, action `ask`.

**What a message names.** The first argument of `remote()` is its key: `schema` lists it, and so does a message to you, the author, such as a remote no mock answers in a test. `label` is required and names the remote in a message to the caller: "GET /tickets/CW-112 of the tracker: the server responded 503 after 1.4 seconds".

**Limits.** Every remote takes `timeout`, the longest one try of a request may take with its response, in milliseconds, and `bytes`, the largest response adx reads, counted as it comes off the network and once decoded. Each is a whole number up to adx's own, 30,000 milliseconds and 16 MiB, which holds when you leave it out. Off the network adx reads at most `bytes` and the 16 KiB a head may take, the head, a 1xx response, the chunk framing and the trailers included, however the server frames the response. You can only lower a limit: a higher one, or one that is no whole number from 1, is a `DECLARATION` error at the start.

**What a request sends and reads.** Every request of every remote sends `user-agent: <name>/<version>` of your tool, such as `user-agent: tracker/1.2.0`, since many servers refuse a request without one. adx reads a response with no encoding, `identity`, gzip, deflate or br, the name in any case. Any other encoding, a list of several too, is `SERVER_REFUSED` before adx reads the body: the bytes would not be the response.

**Reading the open web.** Some tools read a page the person names, such as a job posting at any URL. A remote with `public: true` in place of `url` stands for the open web. `notes clip` stores such a page as a note, and loads it through one:

```ts
const web = remote('web', {
  label: 'the web',
  public: true,
  redirects: 3,
  timeout: 20_000,
  bytes: LIMIT,
});
```

```ts
plan: {
  output: Written,
  run: async ({ url, file }, { files }) =>
    files.write(file, await web.get(url, 'text', { at: 'url' })),
},
```

- `get` takes the whole URL a field of the call named, and `'bytes'` or `'text'`. The text must be UTF-8, else the read is refused with `SERVER_REFUSED`.
- `at` is the field that named the URL. Every refusal of the read stands there, so the agent knows which value to change. It must be a top field of the command that runs, as for a file; adx checks it once at the call, before anything is read, and any other name is a `DECLARATION` error. Its message names that URL; a URL a redirect led on to is the server's text, so it follows quoted: "GET https://jobs.example.com/1 of the web: the server responded 404 after 0.4 seconds, led on to 'https://jobs.example.com/2'".
- adx reads only `https` on port 443, with no user and at a public address. It checks the URL again at every redirect, and follows at most `redirects` of them, up to adx's own five. Any other URL is `URL_NOT_ALLOWED`; one redirect too many is `SERVER_REFUSED`. A host name is resolved where the request connects, so a name that leads to the machine itself or to a private network is refused before anything is sent.
- `timeout` holds for one try with all its redirects, and a redirect after the timeout ran out is not followed. A busy server is tried again, as for any read.
- A public remote has `get` alone. It takes no `auth`, and `post`, `put`, `patch` and `delete` do not compile on it: a call cannot send to a URL an agent picked. On `Remote` alone, the type a tool lists its remotes as, nothing compiles, so neither form passes for the other.

**A list that needs two fields.** The milestones of `tracker` belong to a team of a project. Their source stands in `tickets/schedule.ts`. It always needs both fields, so it names them once, in `requires`. adx answers one issue for each of them that is missing, and calls the source only with both:

```ts
const milestones = requires(['project', 'team'], async ({ project, team }) => {
  const path = ['projects', project, 'teams', team, 'milestones'];
  return (await api.get(path, Named)).map(m => ({ value: m.name }));
});
```

`ticket schedule` puts a ticket into a milestone. Its input has the fields `id`, `team` and `milestone`. `keyOf(tickets)` says that `id` takes a key of the list. Unlike `detailOf`, it does not make this the command that shows one item. `team` has a named source too, `teams`:

```ts
values: { id: keyOf(tickets), team: teams, milestone: milestones },
```

It sends like `ticket create`. Its `verify` is a function of the input, so it can name the item: after a dropped connection, the step is `tracker ticket show` with the key of the call.

```ts
verify: ({ id }) => show.step({ id }),
```

adx answers all missing fields at once, one issue per field. The agent saves one call per field:

```console
$ tracker ticket schedule --milestone | jq -c '.issues[] | {path, command: .next[0].command}'
{"path":"project","command":"tracker ticket schedule --project"}
{"path":"team","command":null}
$ tracker ticket schedule --milestone | jq -r '.issues[1].hint'
Give --project first: the values of --team depend on it
```

adx asks the source of each missing field what that source needs in turn. The teams need the project, which is missing too. So the step of the second issue has no `command`: adx names a command only when it runs as it stands. Once the project is given, the issue for `team` names `tracker ticket schedule --project checkout-web --team`.

`requires(fields, source)` is for a source that always needs the same fields; a source whose need depends on a value returns `requires(...)` where it finds out. In `requires(fields, source)` the source reads its fields as text; a field that is no text names its type once, as in `requires<'kind', Kind>(['kind'], source)`. Name only what is surely missing. Whether a second field is needed can depend on the value of the first: if only some projects had teams, the source would return `requires('project')` first. `requires` takes fields the source reads: `requires('tema')` does not compile, and the compiler reports it at the source. From a tool without types, a name that is no field of the command answers a `DECLARATION` bug, in either form.

**A command without the project.** `global` holds for every command, and one command can deviate. `whoami`, in `user/whoami.ts`, takes no global field. It has no input at all, so its refusal concerns no field and uses `.issue(message)`:

```ts
const inactive = code('USER_INACTIVE', 'ask', 'Ask an admin to activate the account');
```

```ts
const User = z.object({ login: z.string(), active: z.boolean() });

export const whoami = read({
  description: 'names the signed-in user',
  global: false,
  output: User,
  run: async (_, { refuse }) => {
    const user = await api.get(['user'], User);
    return user.active ? user : refuse(inactive.issue(`${user.login} is deactivated`));
  },
});
```

```console
$ tracker whoami | jq -c '.result'
{"login":"ada","active":true}
$ tracker whoami --project checkout-web | jq -r '.issues[0].code'
UNKNOWN_OPTION
```

Reading `project` in that `run` does not compile. Such a command may have a field of its own named `project`: its step and `invoke` take that field, and adx carries its value into a global field only through `.carry`, which checks it against that field. A command can also make a global field optional, as `stats` does, which counts the tickets of one project or of all. `run` then sees `string | undefined`:

```ts
global: { project: 'optional' },
```

`tracker schema <command>` shows whether a command takes the option, and adx carries the value only from a call of a command that takes it into steps to commands that take it.

**A step across directories.** A good step after `whoami` is the list of tickets. But `whoami` lies in `user/`, the list lies in `tickets/`, and by the rule of this layout one feature does not import another. So the step stands where the features meet: at the tool, with `after`.

```ts
next: [after(whoami, () => [tickets.step()])],
```

```console
$ tracker whoami | jq -c '.next[0]'
{"description":"lists the tickets of a project","command":"tracker ticket list","requires":["project"]}
```

- A `next` whose steps stay in the command's own directory stands at the command, as in `ticket create`. A `next` to a command of another directory stands at the tool.
- `after` takes a command and a function like `next`. The function gets the result of the real run and the input, both typed by the command.
- `after` also takes a list of commands in place of one: `after([create, close], next)` gives the same steps to both. The function must fit every command of the list, so it reads only what all of them answer and take. An empty list does not compile.
- Its steps follow the steps of the command's own `next`.
- An `after` for a command the tool does not list is a `DECLARATION` error at startup.
- An `after` does nothing until the tool lists it in `next`. adx refuses a tool that makes an `after` and does not list it: every call answers a `DECLARATION` error.
- In a larger tool the list of `next` gets a file of its own in `cli/`.

**A step across directories after a code.** The steps of an issue, in its `next`, have the same limit. `.next(step)` stands in the handler, so it names a command of the handler's own directory. `tracker` needs no more than that. A larger tool does. Say a tool that releases apps refuses a frozen environment with one code, `ENV_FROZEN`, from two features. The code lies in `core/`, and the command that helps, the list of environments, lies in the feature `env/`. Neither `core/` nor the other feature may import it. So the step stands at the tool, with `after`, which takes the code in place of a command, in the same list `next`:

```ts
// core/ to env/: the list of environments shows which are frozen
after(frozen, () => [envs.step()]),
```

- `after` gives the steps that cross directories, after a command and after a code alike, and all of them stand in `next` of the tool. An issue's own `.next(step)` names a step inside its directory.
- `after` takes a code, or a list of codes, and a function that answers the steps. adx adds them to every issue of the code, behind the steps the issue names itself.
- Several `after` for one code follow in the order of `next`, as for a command. A list mixes no code with a command: `after([frozen, set], next)` does not compile.
- An issue that names no step and has no `after` for its code gets the command adx derives, such as from the source of the field.
- The function gets nothing, so adx calls it at startup. A step to a command the tool does not list, or to a name `schema` does not know, is a `DECLARATION` error, and so is a step from `step()`: the issues of the code need a command.

The command that helps often needs to know what the refused call worked on. `hello friends greet` greets a friend as a colleague or as a relative, and refuses a friend of the other kind with `WRONG_KIND`. The command that helps lists the friends of the kind that call named. The step takes the kind from the refused call, with `.carry`, and names `--name` without a value, with `.lists`:

```ts
after(wrongKind, () => [show.step().carry('kind').lists('name')]),
```

- `.carry` takes fields of the target command: `.carry('kinds')` does not compile.
- adx takes the value of the field of the same name from the refused call only when the target command would accept it in a real call. When adx cannot check that, the value stays out.
- The value must pass the schema of the target command. A call with `--kind colleague` answers `hello friends show --kind colleague --name`.
- Where the field has a source in the target command, the value must also stand in its list.
- Where that source is `existing`, a name that already exists stays out, since the target command would refuse it without `--replace`. A free name is taken over.
- adx checks the values it carries together, as one call of the target command, in the order of its fields. A value that waits for another field is checked once that field is taken, beside every value taken by then. A value that moves another out of its list stays out, and so does one with which the source of the field the step lists refuses a call it takes without the value. A listing that refuses also without the value, such as one whose source reads a remote, keeps no value out.
- A source that answers `requires(...)` cannot list its values yet, so the value stays out, unless a value taken after it gives the field it needs.
- adx blocks every remote while it answers a refusal. A source that calls one sends no request, and the value stays out. So a refusal never sends a request.
- Otherwise the field stays out of the command.
- `.lists` names the option of one field without a value, so the call lists the values the field takes. It compiles only for a field that has a source in the `values` of the target command, as `name` has in `friends show`.
- A field the step lists does not stand in its `requires`: the step lists the values, and the agent picks one. A step that gives the field a value cannot also list it, so `show.step({ name: 'ada' }).lists('name')` does not compile. Neither does a step that names one field in `.requires` and in `.lists`, in either order.
- A global field cannot be listed with `.lists`: its source stands in `global`, not in the `values` of the command.

### A checker over a codebase

`lintkit` checks the Go files of a directory against house rules. It only reads, and its answer grows with the code: 47 findings in one package is normal. Two new parts:

- **A root from a marker**: `marker('go.mod')` is the nearest directory at or above the working directory that holds a `go.mod`. It follows the working directory, so it has no variable and no option.
- **Path schemas**: `dir(root, { label })` is a Zod schema for a directory inside a root. The caller writes a path, and `run` gets a `Dir`. `label` is the word for the directory in a message, as for `inFile`. `walk` names every entry below it whose name ends in the suffix, in sorted order: it enters each directory and names everything else, a link or a special file too, and enters no link. Reading an entry that is no regular file is refused with `NOT_A_FILE` at the field of the directory, its message naming the entry by its path, and a system error of a directory below stands there too, and `text` stops at the limit you give.

```ts
const gomod = root('module', marker('go.mod'), { description: 'holds the Go module to check' });
```

`Finding` is the Zod schema of one finding. Its fields are `id`, `rule`, `file`, `line`, `message` and `source`, the lines around the finding. One function reads the files and collects the findings:

```ts
const SOURCE_BYTES = 1_048_576; // no Go file of ours is larger than 1 MiB

async function findAll(directory: Dir, only: readonly string[]) {
  const all: z.output<typeof Finding>[] = [];
  for await (const file of directory.walk('.go')) {
    const text = await file.text(SOURCE_BYTES);
    all.push(...lint(file.path, text, only));
  }
  return all;
}
```

`lint` and `RULES` come from `rules.ts`, your own module. `RULES` is the list of rule names, `as const`, and `lint` builds each finding, with an id hashed from rule, file and line. A file that is too large, or an entry that is no regular file, such as a link, makes `file.text` throw adx's own refusal, which already names the file. A `--dir` that leaves the module, or that is no directory reached through directories, is refused before `run`. You do not catch either.

The list, with a rule across two fields in `run` and a step of its own in `next`:

```ts
const noRule = code('NO_RULE', 'fix', 'Name a rule, or leave --strict out');
const noFinding = code('FINDING_NOT_FOUND', 'fix', 'Run the check again and use an id it lists');
```

```ts
const findings = list({
  description: 'checks the Go files of a directory',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }).describe('the directory to check'),
    rule: z.array(z.enum(RULES)).default([]).describe('a rule; may repeat'),
    strict: z.boolean().default(false).describe('refuse a check of all rules'),
  }),
  example: { dir: '.' },
  item: Finding,
  key: 'id',
  fields: ['rule', 'file', 'line'],
  run: async ({ dir, rule, strict }, { page, refuse }) => {
    if (strict && rule.length === 0)
      return refuse(noRule.at('rule', 'A strict check names no rule'));
    return paged(await findAll(dir, rule), page);
  },
  next: result => (result.items.length > 0 ? [step('fix the findings, then check again')] : []),
});
```

A list's own steps come after the ones adx derives: the following page and the detail command. With no finding, nothing follows, so the list names no step of its own.

The command `finding` shows one finding in full, as `language` does in `hello`. Its `id` takes a key of the check:

```ts
values: { id: detailOf(findings) },
```

The tool lists both. The constant of the list is `findings`, and its word is `check`:

```ts
export const lintkit = tool({
  name: 'lintkit',
  version: '0.4.0',
  description: 'checks Go files against house rules',
  roots: [gomod],
  commands: { check: findings, finding },
});
```

**Checking one package.** The outline keeps 47 findings to a few fields each:

```console
$ cd ~/src/shop
$ lintkit check --dir ./internal/billing | jq -c '.result.items[0], .result.total'
{"id":"f-7c2e91","rule":"error-wrap","file":"internal/billing/invoice.go","line":41}
47
$ lintkit check --dir ./internal/billing | jq -r '.next[] | .command // .description'
lintkit finding --dir internal/billing
fix the findings, then check again
```

All 47 fit the default page of 50, so there is no step to a following page. The step to the detail command still needs the id, and it carries `--dir`, because `finding` has a field of the same name. The directory comes back as `internal/billing`: adx cleans every path and shows it relative to the root, so `./internal/billing` and `internal/billing` are the same value everywhere.

**One finding in full**, with its source lines:

```console
$ lintkit finding --dir internal/billing --id f-7c2e91 | jq -r '.result.source'
39	if err != nil {
40		log.Print(err)
41		return fmt.Errorf("charge failed: %v", err)
```

**Paths outside the module** are refused before your code runs:

```console
$ lintkit check --dir ../secrets/key.go | jq -c '.issues[0] | {code, path}'
{"code":"PATH_OUTSIDE","path":"dir"}
```

From a directory with no `go.mod` above it, every call is refused with `ROOT_NOT_FOUND`, action `ask`.

### Files the call names

`notes` keeps Markdown notes in a directory. Its root has a location of its own, `~/notes`. Here the caller names the file, so two more path schemas appear: `outFile(root, { label })` for a file to write, and `inFile(root, { label })` for a file to read, which must exist. `label` is the word for the file in a message, as for `home.file`; adx knows the field, so `at` is not asked. A path field without `label` does not compile, and is a `DECLARATION` error at startup.

```ts
const home = root('home', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });
```

```ts
const NoteIn = z.object({
  file: outFile(home, { label: 'note' }).describe('where the note goes, such as ideas/q3.md'),
  title: z.string().describe("the note's title"),
  text: multiline().describe('the note itself, Markdown'),
});
const example = {
  file: 'ideas/q3.md',
  title: 'Q3 roadmap',
  text: '- ship saved carts',
};
```

```ts
const add = effect({
  description: 'stores one note',
  input: NoteIn,
  example,
  plan: {
    output: Written,
    run: (note, { files }) => files.write(note.file, render(note)),
  },
});
```

`render` is your own function: it answers the Markdown text of a note. Before your plan runs, adx checks the target: the path stays inside the root, and no directory stands where the file goes. Missing parent directories are created with the file.

A second `notes add` to the same file is refused with `ALREADY_EXISTS`, as in `hello`. The issue stands at the field that named the file, so its `path` is `file`, and its message names the label: "The note ideas/q3.md exists and holds other bytes". A read of the file inside the handler stands there too. A path that leaves the directory, such as `--file ../.ssh/config`, is refused with `PATH_OUTSIDE`. An absolute path is taken when it leads into the directory, such as `--file ~/notes/ideas/q3.md`, and adx names it relative to the directory, `ideas/q3.md`, as every other path: in the `path` of the file, in every message and in the answer. The way into the directory is followed link by link, at most 32 links, as macOS follows (`SYMLOOP_MAX` of POSIX), so a link that leads out is outside too; once the way is inside the directory, no link is followed, as for a relative path. A write follows no link at its end, wherever the link stands: a path whose last part is a link outside the directory would write at that link, so it is `PATH_OUTSIDE`, with `--replace` too. A link already standing at the target counts as a file that exists, wherever it leads: `ALREADY_EXISTS` without `--replace`, and with it the write replaces the link itself. adx never writes through a link.

`notes append` exists to change a file, so it uses `files.update`:

```ts
const append = effect({
  description: 'adds text to the end of a note',
  input: z.object({
    file: inFile(home, { label: 'note' }).describe('the note to add to'),
    text: multiline().describe('the text to add, Markdown'),
  }),
  example: { file: 'ideas/q3.md', text: '- ship gift cards' },
  replace: false,
  plan: {
    output: Written,
    run: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
  },
});
```

```console
$ notes append --file ideas/q3.md --text='- ship gift cards' --dry-run | jq -c '.result.changes.added'
["- ship gift cards"]
```

`outFile`, `inFile` and `home.file(...)` answer one type, `File`. So any file handle can be read with a limit, and staged.

**A file the person names anywhere.** `notes take` stores a Markdown file the person names, wherever it lies below the home directory. A second root holds such files, and `readOnly: true` says that notes only reads them. A third, `here`, is the working directory, so one field takes a path from there as the shell reads it:

```ts
const here = root('here', cwd, {
  description: 'holds the files the person names from the working directory',
  readOnly: true,
});
const named = root('files', envDir('NOTES_FILES', '~'), {
  description: 'holds the files the person names, which notes only reads',
  readOnly: true,
});
```

```ts
const take = effect({
  description: 'stores a Markdown file or a page the person names as a note',
  input: z.object({
    from: inFile([here, named], { label: 'file', remote: web }).describe(
      'the file to take, such as ~/Downloads/q3.md, or a page, such as https://jobs.example.com/1',
    ),
    file: outFile(home, { label: 'note' }).describe('where the note goes'),
  }),
  example: { from: 'Downloads/q3.md', file: 'ideas/q3.md' },
  plan: {
    output: Written,
    run: async ({ from, file }, { files }) => files.write(file, await from.text(LIMIT)),
  },
});
```

A relative path counts from the first root, `here`: `notes take --from q3.md` in `~/Downloads` takes that file, and the handler gets it as `q3.md`, relative to `here`. The shell turns `~/Downloads/q3.md` into an absolute path, which belongs to the first root its way leads into: `here` in `~/Downloads`, `files` anywhere else, where the handler gets it as `Downloads/q3.md`. A `..` that leads out of the working directory is `PATH_OUTSIDE` unless it leads into `files`. A path in neither root, such as `/etc/hosts`, is `PATH_OUTSIDE`, named as typed; the person moves `files` with `--files` or `NOTES_FILES`. A step names such a file from `/`, so it holds in any directory. In the test kit `here` is the working directory the kit makes, so a seed of `here` lands there and the example passes `conformance` and `adxcheck`:

```console
$ notes take --from ~/Downloads/q3.md --file ideas/q3.md | jq -c '.result | {file, replaces}'
{"file":"ideas/q3.md","replaces":false}
$ notes take --from /etc/hosts --file ideas/hosts.md | jq -c '.issues[0] | {code, path}'
{"code":"PATH_OUTSIDE","path":"from"}
```

adx stages no write into a root that only reads, by any way: a `files.write` or `files.update` of one of its files is a `DECLARATION` bug of the tool, and an `outFile` of it is a `DECLARATION` error at startup. A path the caller chose that the system refuses, for a missing right, a missing directory or a read-only place, is `PATH_REFUSED`, action `fix`: another path can help. Its message names the path relative to its root, such as "open of Downloads/q3.md failed with EACCES".

**A file or an address.** `remote: web` lets `from` take a page too, through the public remote `web` of [Reading the open web](#wrapping-a-remote-api). A value that starts with a scheme and `//`, such as `https://`, is an address; any other value is a file under the roots, as without `remote`, a name with a colon such as `a:b.md` too. The handler gets a `File` or a `RemoteFile`, and reads both alike, with `text(limit)` and `bytes(limit)`. A `RemoteFile` has `url`, the URL as adx reads it, without its fragment, and `typed`, as the caller typed it, and no `path` or `exists`: whether anything stands at a URL takes a request. `'path' in from` tells a `File`.

Before the handler runs, adx checks each address by its text, beside the paths of the files: a refused file and a refused address of one call stand in one answer, each at its place, such as `notes.1` for the second value of a list. A read sends through `web`, with its limits and redirects, every refusal at the same place, and each read sends again. A response past the limit of the read is `INPUT_TOO_LARGE`, as for a file; past the `bytes` of the remote, `SERVER_REFUSED`. Only a public remote compiles as `remote`, an object in a variable too; one that is not public, given where the types do not look, or one the tool does not list, is a `DECLARATION` error at startup. A step names an address as the caller typed it. Only the input of the call places a remote file at its field: one your handler parses itself is not read, a `DECLARATION` error. No message repeats a user or a password of a URL.

```console
$ notes take --from http://jobs.example.com/1 --file jobs/1.md | jq -c '.issues[0] | {code, path}'
{"code":"URL_NOT_ALLOWED","path":"from"}
```

**A directory the tool ships.** A root can lie at a fixed absolute path, such as the templates a package ships beside its code. A file URL names it from the file that declares the root, with no import of Node, and adx turns the URL into the path:

```ts
const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the templates the tool ships',
  readOnly: true,
});
```

Such a root only reads: without `readOnly: true` it does not compile. An absolute path as text works too; a path that is not absolute, or a URL that names no path, such as an `https` URL, is a `DECLARATION` error at startup. No call moves it, so it takes no option, and `schema` shows its `description` and no location, since its directory is wherever the tool is installed. A directory that is not there is `ROOT_NOT_FOUND` at the root, at its first use. Its files are the tool's own, so a refusal of one the tool names, by `assets.file` or `assets.list`, and of the directory itself, is action `bug`: the install is broken, and no call can fix it. A missing directory there is refused, never an empty list. A path field over such a root keeps its actions, since the caller typed the path. The test kit reads the real directory; a seed of it is refused with `INVALID_INPUT`, since the kit writes into no real directory.

**Several files.** Every file staged in one `plan` is written with the others, all or none. The command `add-indexed` stores the note and keeps an index, a file of the tool's own. No field names the index, so it leaves `at` out, `{ label: 'index' }`, and stands at its root: a refusal of it stands at `home`, as an issue at a root does, with the directory at the end of its message. The index is created by the first note and updated by the later ones, because `update` never creates a file. `indexWith` is your own function: it answers the index text with the line of the note.

```ts
plan: {
  output: z.object({ note: Written, index: Written }),
  run: async (note, { files }) => {
    const index = home.file('index.md', { label: 'index' });
    return {
      note: files.write(note.file, render(note)),
      index: index.exists
        ? await files.update(index, LIMIT, old => indexWith(old, note))
        : files.write(index, indexWith('', note)),
    };
  },
},
```

The table of `notes` lists both commands. `add` is a command, so it cannot be a group as well: the second command is one word, `add-indexed`. A key with a dash stands in quotes:

```ts
commands: { add, 'add-indexed': addIndexed, append, clip, show, take },
```

adx writes every file whole beside its place, then renames them one after another. A crash or a full disk never leaves half a note. Two renames are not one atomic step, so if a later rename fails, `state` names the files already moved:

```console
$ notes add-indexed --file ideas/q4.md --title Q4 --text='- tbd' | jq -r '.state'
Moved in: ideas/q4.md. Not moved: index.md. The temporary file was removed.
```

**A full disk.** The answer says what is left:

```console
$ notes add --file ideas/q5.md --title Q5 --text='- tbd' | jq -c '.action, .state, .issues[0].code'
"ask"
"Nothing was changed. The temporary file was removed."
"SYSTEM_REFUSED"
```

The action is `ask`: a full disk is for the person to fix, not for the agent to retry. A missing right on the file the caller named is `PATH_REFUSED`, action `fix`, as above.

### Running a program

Some work is another program's: a PDF is set by LibreOffice, not by your tool. A tool that starts a program itself needs a temporary directory, a timeout, a cleanup and a way to test without the program. adx takes all four. You declare the program once, as you declare a remote, and run it where you need its file.

The example is `docs`, a tool with one command that writes the PDF of a Word file. First the program, beside a root for the fonts the tool ships:

```ts
export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: LIMIT,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});
```

Every part is required.

- `'soffice'` is the key: `schema` and a message to you name the program by it. `label` is the word in a sentence to the caller, such as "LibreOffice ended with exit code 1".
- `paths` are the places adx looks at, in order. Each is absolute. The first that is a file the system can run is the program. adx looks nowhere else, not in `PATH`, so a file named `soffice` in a directory the caller controls is never run.
- `timeout` is the longest run, in milliseconds. After it adx stops the program with every child in its process group, and the run ends then, whatever a child does. `bytes` is the largest file adx reads back.
- `codes` holds `missing`, `failed` and `timeout`, three codes of yours, made with `code()`. adx raises `missing` when the program lies at none of its paths, `failed` when it ends with an error, leaves no file or leaves a larger one than `bytes`, and `timeout` when adx stops it. You write the action and the hint; adx writes the message.

```ts
const notInstalled = code(
  'NOT_INSTALLED',
  'ask',
  'Ask the person to install LibreOffice, then call again',
);
```

The tool lists the program, as it lists its roots:

```ts
export const docs = tool({
  name: 'docs',
  version: '0.1.0',
  description: 'converts documents',
  roots: [here, assets],
  programs: [soffice],
  commands: { pdf },
});
```

A run of a program the tool does not list is a `DECLARATION` bug. `docs schema` shows each program with its paths and its limits.

**The run.** `run` answers the bytes of one file the program left:

```ts
const converted = await soffice.run({
  at: 'docx',
  args: [
    '--headless',
    '--convert-to',
    'pdf',
    'cv.docx',
    ['-env:UserInstallation=file://', runDir('profile')],
  ],
  inputs: {
    'cv.docx': await docx.bytes(LIMIT),
    'fonts.conf': new TextEncoder().encode(FONTS),
    fonts: assets.dir('fonts'),
    office: soffice.dir('../Resources/fonts'),
  },
  target: 'cv.pdf',
  env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
});
return files.write(out, converted);
```

adx makes a fresh directory, writes `inputs` into it, starts the program there, reads `target` back and removes the directory. Every part is required, so a run without files reads `inputs: {}` and a closed environment `env: {}`.

- `at` is the field of the call the run belongs to. Every refusal of the run stands there. It is a top field of the command, else `DECLARATION`.
- `inputs` holds what the program finds in its directory, by its place there. Bytes are written. A directory is linked in, not copied: `assets.dir('fonts')` is a directory of a root, `soffice.dir('../Resources/fonts')` a directory beside the program, relative to the directory its file really lies in.
- `target` is the one file adx reads back, up to `bytes`. It must be a regular file inside the directory. A link there counts as no file.
- `env` holds the only variables the program gets. It sees no variable of the person, not even `PATH`: a program that needs one gets it here, as fixed text.
- `args` are the arguments. Each is a text, or a list of parts that adx joins.

**The directory of a run.** A handler gets no path, as everywhere in adx. Most programs need none: they run in the directory, and `cv.docx` is a relative name. LibreOffice is the exception: it takes the directory of its profile only as an absolute address. So adx writes the directory into the argument itself. `runDir('profile')` stands for the place `profile` inside the directory of the run, and `runDir()` for the directory. The value holds nothing you can read: it is an empty frozen object, and adx builds the path only when it starts the program. The path reads the same as plain text, inside a URL and inside an XML text, since adx makes the directory only at a path of letters, digits, `.`, `_`, `~`, `-` and `/`. So `'file://'` in front of it is a valid address, with nothing to escape. A temp directory with any other character in its path refuses the run with `SYSTEM_REFUSED`, action `ask`, and names `TMPDIR`.

A value of `env` takes the same parts. Pass a place as a part, never as text: `FONTCONFIG_PATH: [runDir()]`, not `FONTCONFIG_PATH: '.'`. adx strikes every text of `env` out of a message, as it strikes a token, and a text as short as `.` would strike every dot of what the program said.

A place is a relative path of names. `target`, each key of `inputs` and each `runDir(...)` pass the same check: no `.` or `..`, no empty part, not absolute, no NUL. A literal that fails it does not compile. A text built at run time is refused where adx builds its path, as a `DECLARATION` bug. No key of `inputs` lies below another, such as `a` and `a/b`: adx checks the keys together before it writes one, so the order changes nothing.

```ts
// @ts-expect-error a place inside the directory of a run has no way up
runDir('../profile');
```

**What a run may link in.** A directory of a root that only reads, or a directory beside the program. A directory of a root that takes writes does not compile in `inputs`, so a run cannot change your tool's data past adx:

```ts
// @ts-expect-error a run links in no directory of a root that takes writes
void soffice.run({ at: 'docx', args: [], inputs: { f: home.dir('x') }, target: 'cv.pdf', env: {} });
```

This is no lock. adx cannot shut a program in: a program can write through a link, and anywhere else the user may write. `run` is for a program that leaves nothing behind outside its directory. That is why it starts on a dry run too, here in `plan`, so the dry run answers the bytes the real run writes.

**When a run fails.** adx builds the message from fixed parts, then quotes what the program wrote: its stderr first, its last 20 lines, at most 2,000 characters. A path of the directory of the run reads as its file name there.

```console
$ docs pdf --docx cv.docx --out cv.pdf | jq '.action, .issues[0]'
"ask"
{
  "code": "CONVERSION_FAILED",
  "path": "docx",
  "message": "LibreOffice ended with exit code 1 after 0.4 seconds and said 'Error: source file could not be loaded'",
  "hint": "Tell the person what LibreOffice answered"
}
```

| What happened | Code | The message |
| --- | --- | --- |
| The program lies at none of its paths | `missing` | `LibreOffice is not installed: no program lies at /Applications/…/soffice, /usr/bin/soffice` |
| It ended with an error | `failed` | `LibreOffice ended with exit code 1 after 0.4 seconds and said '…'` |
| A signal ended it | `failed` | `LibreOffice was ended by SIGSEGV after 0.4 seconds and said '…'` |
| It left no file `target` | `failed` | `LibreOffice ended with exit code 0 after 3.2 seconds and left no file cv.pdf and said nothing` |
| It left a larger file than `bytes` | `failed` | `… and left a file cv.pdf of more than 20000000 bytes and said nothing` |
| The system did not start it | `failed` | `LibreOffice did not start: spawn failed with EACCES` |
| It ran longer than `timeout` | `timeout` | `LibreOffice did not end within 120000 milliseconds and was stopped and said '…'` |

A step of adx that the system refuses, such as a file of `inputs` on a full disk, is `SYSTEM_REFUSED` at the field. The program is looked for at each run, not when the tool starts. A tool whose program is missing still runs every other command.

**The directory goes on every way out.** adx removes it after the run, after a failed run, after a timeout and after an error in between, whatever modes the program gave the directories in it. While a run is live, adx listens for an interrupt (SIGINT, SIGTERM, SIGHUP): it ends the program and removes the directory. adx's listener runs before every listener of your tool, also one your tool adds or puts first during a run. A tool with no listener of its own for that signal gets the signal again, so it ends as it would without adx. A tool that listens for it hears it once and goes on, and its next run is watched like the first. [Known limits](#8-known-limits) names what a hard kill leaves.

### Input that has parts

`hello greet-all` greets several people in one call. Its input is a list of objects, so it goes in through `--input`. Two new parts:

- **A path below a field**: `.at()` takes a list in place of a field. The first part is the field, and each further part is a key or an index. So an issue names the one part that is wrong.
- **A registered schema**: a schema that a caller writes and no command takes whole. The tool registers it under a name, and `schema` prints it.

One person is such a schema. The command takes a list of them:

```ts
const Person = z.object({
  name: z.string().describe('who to greet'),
  lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
});

const twice = code('NAME_TWICE', 'fix', 'Name each person once');

const greetAll = read({
  description: 'greets several people',
  input: z.object({ people: z.array(Person).describe('the people to greet') }),
  example: { people: [{ name: 'Ada', lang: 'de' }] },
  output: z.object({ greetings: z.array(z.string()) }),
  run: ({ people }, { refuse }) => {
    const [first, ...rest] = people.flatMap((person, i) =>
      people.findIndex(p => p.name === person.name) < i
        ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
        : [],
    );
    if (first !== undefined) return refuse(first, ...rest);
    return { greetings: people.map(person => `${hellos[person.lang]}, ${person.name}!`) };
  },
});
```

The tool lists the schema in `schemas`, under the word that names it:

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  schemas: { person: Person },
  commands: { 'greet-all': greetAll },
});
```

**A name given twice.** The schema cannot say that rule, so the handler does, and it points at the second place the name stands:

```console
$ hello greet-all --input '{"people":[{"name":"Ada"},{"name":"Bob"},{"name":"Ada"}]}' | jq -c '.issues[0] | {code, path}'
{"code":"NAME_TWICE","path":"people.2.name"}
```

- The answer writes the path with dots. An index is a number in the list and in the path.
- The first part is checked like a flat path: `.at(['persons', 2, 'name'], message)` does not compile.
- The flat form stays. `.at('people', message)` is the issue at the field itself.
- When the field has a source, an issue at one item of a field that holds a list, such as `labels.1`, gets the command that lists the values, since the list says what each item may be. An issue at a deeper part gets no command from that source: the list does not help with it. An `after` for its code, or a `.next()` at the issue, still names one.

**A registered schema in `schema`.** `hello schema` lists the registered schemas beside the commands, and `hello schema person` prints one as JSON Schema:

```console
$ hello schema | jq -c '.result.schemas'
[{"name":"person"}]
$ hello schema person | jq -c '.result.schema.required'
["name"]
```

**A part that fails its schema.** adx refuses it with `INVALID_INPUT`, at the same kind of path. The part lies inside a registered schema, so the step of the issue, in its `next`, shows that schema, not the whole input of the command:

```console
$ hello greet-all --input '{"people":[{"name":"Ada","lang":"xx"}]}' | jq -c '.issues[0] | {code, path, command: .next[0].command}'
{"code":"INVALID_INPUT","path":"people.0.lang","command":"hello schema person"}
```

- adx knows the part by the schema value: the same `Person` stands in `schemas` and in the input.
- The whole input of a command needs no registered schema. `hello schema greet-all` prints it already.
- A registered schema is also the place for a file that someone edits by hand, so that `schema` shows what the file may hold.
- A key of `schemas` is one word, and a registered schema and a command cannot share a word. That is a `DECLARATION` error at startup.
- The start answer does not list registered schemas and holds no data of the tool: it names the commands and the first steps. Data comes from a command.

**A part only the handler can check.** Some parts have a schema that depends on stored data. Say a friend is a colleague or a relative, and what a caller says about a friend depends on that kind:

```ts
// What a caller says about a friend, by the kind of friend. No command takes one whole.
const Colleague = z.object({ team: z.string().describe('the team you share') });
const Relative = z.object({ relation: z.string().describe('such as aunt or cousin') });
const ABOUT = { colleague: Colleague, relative: Relative };
```

The schema of the input cannot know the kind, so it says `z.unknown()` for `about`. The handler checks the part with `check`, once it has read the friend:

```ts
plan: {
  output: Written,
  run: async ({ name, about }, { files, refuse }) => {
    const friend = await friendFile(name).json(LIMIT, Friend);
    // The stored kind picks the schema, so the schema of the input cannot check this part.
    const said = check(ABOUT[friend.kind], about, ['about']);
    if (said.issues !== null) return refuse(...said.issues);
    const described = JSON.stringify({ ...friend, about: said.data });
    return files.update(friendFile(name), LIMIT, () => described);
  },
},
```

```console
$ hello friends describe --name ada --input '{"about":{"team":7}}' | jq -c '.issues[0] | {code, path, command: .next[0].command}'
{"code":"INVALID_INPUT","path":"about.team","command":"hello schema colleague"}
```

- `check(schema, value, path)` answers `{ data, issues }`: the checked value with `issues: null`, or `data: null` with at least one issue.
- Every issue has the code `INVALID_INPUT`, as the issues of adx's own check have. It stands at the path you give, plus the place inside the part.
- The path is a list that starts with a field of the command, as for `.at()`.
- The tool lists `colleague` and `relative` in `schemas`, so the step of the issue, in its `next`, shows that schema. For a schema the tool does not list, the step shows the input of the command that ran.
- `check` refuses nothing. The handler returns `refuse(...)`, and one `refuse` takes the issues of several checks.

A checked schema the tool does not list can name a listed one, with a fourth argument. `friends card` checks a card against the schema the kind of the friend takes: a colleague gets 80 characters, a relative 400. The tool lists no card per kind, but it lists `card`, which shows both:

```ts
const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
```

- `as` takes a schema the tool lists in `schemas`, the value itself and not its name.
- The step of every issue, in its `next`, then shows that schema: here `hello schema card`.
- `as` changes the command only. The value is still checked against the first argument.

**A step to `schema`.** A step comes from a command, and `schema` is adx's own command. `schema.step(name)` is the step to it. `friends add` first names the schema the next call takes, and then that call:

```ts
next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
```

```console
$ hello friends add --name ada --kind colleague | jq -r '.next[].command'
hello schema colleague
hello friends describe --name ada
```

- The name is a registered schema or a command, as a caller writes it after `schema`.
- A name `schema` does not know is a `DECLARATION` error. adx checks the steps of an `after` for a code at startup. A step that a function makes while a call runs, in `start`, `next`, `after` or at an issue, it checks when the call writes the step.

### Stored data that changes its format

A tool changes, and with it the fields it stores. `hello` 0.2 stored one language per friend. `hello` 0.3 stores several. The person's directory then holds files of both versions of the data.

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
plan: {
  output: Written,
  run: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => {
      const friend = Friend.parse(old);
      return Friend.stringify({ ...friend, langs: [...friend.langs, lang] });
    }),
},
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
$ hello friends learn --name ada --lang eo | jq -c '.code'
"APPLIED"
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

```console
✖ hello keeps the agent rules > stored data
  friend: the schema changed, but its version is still 2.
  Raise it to 3 and add .migrate(2, ...) for the old files.
```

### Testing your tool

The test kit, `@honeyglass/adx/test`, probes every command of your tool for the behavior this guide describes: several mistakes in one call, each option left empty, unknown fields, a value outside each list, dry runs that change nothing, steps that run, hints that run, answers that fit the schema `schema` shows. You give it what only you know: seed files, mock servers and variables. It runs on `node:test`, so nothing else needs installing.

Here is the test file for `tracker`, `tests/tracker.test.ts`. It imports the tool from `cli/`, and single commands from their feature:

```ts
import { tracker } from '../cli/tracker.ts';
import { api } from '../core/tracker.ts';
import { create } from '../tickets/create.ts';
import { tickets } from '../tickets/list.ts';
```

First the mock server, a table of routes:

```ts
const ticket = {
  id: 'CW-112',
  title: 'Totals round twice',
  state: 'open',
  labels: ['bug'],
  body: '',
};
const projectPath = '/projects/checkout-web';
```

```ts
const routes = {
  'GET /user': { login: 'ada', active: true },
  'GET /stats': { open: 73, closed: 412 },
  [`GET ${projectPath}/stats`]: { open: 73, closed: 412 },
  'GET /projects': [{ name: 'checkout-web' }],
  [`GET ${projectPath}/labels`]: [{ name: 'bug' }, { name: 'payments' }],
  [`GET ${projectPath}/teams`]: [{ name: 'web' }],
  [`GET ${projectPath}/teams/web/milestones`]: [{ name: 'q3' }],
  [`GET ${projectPath}/tickets`]: { items: [ticket], total: 1 },
  [`GET ${projectPath}/tickets/CW-112`]: ticket,
  [`POST ${projectPath}/tickets`]: { ...ticket, id: 'CW-132' },
  [`PATCH ${projectPath}/tickets/CW-112`]: { ...ticket, state: 'closed' },
};
```

Then the samples and the tests. `conformance`, `mock` and `reply` are imports from `@honeyglass/adx/test`:

```ts
const samples = {
  env: { TRACKER_TOKEN: 'test-token' },
  mocks: [mock(api, routes)],
};

test('tracker keeps the agent rules', t => conformance(t, tracker, samples));

test('the program keeps them too', t => conformance(t, ['node', 'bin/tracker.ts'], samples));
```

```ts
test('a busy server is a retry', async () => {
  const busy = mock(api, {
    'GET /projects': [{ name: 'checkout-web' }],
    [`GET ${projectPath}/tickets`]: reply(503),
  });
  const answer = await tickets.invoke({ project: 'checkout-web' }, { ...samples, mocks: [busy] });
  assert.equal(answer.action, 'retry');
  assert.equal(answer.issues[0]?.code, 'SERVER_BUSY');
  assert.equal(answer.state, 'Nothing was changed.');
});
```

A mock of a public remote names the whole URL in each route, such as `'GET https://jobs.example.com/1'`: a text answers as itself, bytes as bytes. `reply` takes the headers of its response as a third argument, so a mock can lead on: `reply(302, undefined, { location: '/2' })`. It writes each name in lower case, as the network does, so `Location` leads on too. adx checks the URL of every hop by its text; a host name is resolved only on the real network.

**A program has a mock too.** `mock(soffice, { 'cv.pdf': PDF })` names the files the program leaves, as bytes by their place in the directory of the run. adx plays the program: it makes the directory, writes `inputs`, lays the files in place of the start and reads `target` back. So a wrong `inputs`, or a mock that lacks `target`, fails in the test as it would for real. A file a mock leaves is a place like a key of `inputs`: a literal that names none does not compile, and none lies below another or below a key of `inputs`. A directory of `soffice.dir(...)` is an empty directory under a mock, since the mock stands for the whole program, which need not be installed where the test runs. The three ways a run fails are data as well: `exit(1, 'no such file')`, an import beside `reply`, plays a run that ended with that code, a whole number from 0 to 255, and wrote that to stderr; `'missing'` a program at none of its paths; `'timeout'` a run adx stopped, without waiting.

```ts
const PDF = new TextEncoder().encode('%PDF-1.7');
const samples = {
  seed: { here: 'tests/seed' }, // the seed holds cv.docx
  mocks: [mock(soffice, { 'cv.pdf': PDF })],
};
```

```ts
test('a run that fails says what the program said', async () => {
  const broken = mock(soffice, exit(1, 'Error: source file could not be loaded'));
  const answer = await pdf.invoke(
    { docx: 'cv.docx', out: 'cv.pdf' },
    { ...samples, mocks: [broken] },
  );
  assert.equal(answer.issues[0]?.code, 'CONVERSION_FAILED');
  assert.equal(answer.issues[0]?.path, 'docx');
});
```

Under the kit a program is closed as the network is: only its mock runs. A run of a program without one is refused as a `DECLARATION` bug that names the missing mock, and a probe that meets it counts as "not probed". A mock reaches a tool the kit runs as a program too, with nothing to set up: the kit answers for it on the local port it serves its mocks at. One test may let the real program run, for a check against it: `programs` in the options of `run` names the programs that start for real.

```ts
test('the real program sets the page', async () => {
  const argv = ['pdf', '--docx', 'cv.docx', '--out', 'cv.pdf'];
  const { exitCode } = await run(docs, argv, { seed: samples.seed, programs: [soffice] });
  assert.equal(exitCode, 0);
});
```

The valid calls come from the examples of your commands, so the mock must answer them: `CW-112`, the label `bug`, the team `web` and the milestone `q3` appear in both places.

```console
$ node --test
▶ tracker keeps the agent rules
  ✔ start answer
  ✔ schema at run time
  ✔ raw JSON input
  ✔ dry runs
  ✔ nothing passes silently
  ...
✔ tracker keeps the agent rules (412ms)
✔ the program keeps them too (2.9s)
✔ a busy server is a retry (14ms)
```

**`conformance` with a tool** runs every probe in-process, each in a fresh scratch directory. It compares the directory before and after each call, so a dry run that wrote a file fails. The mock sits behind a recorder, so the kit sees that a dry run of `ticket create` sent no `POST`. The kit also watches stdout. A forgotten debug line fails the test:

```console
✖ JSON when piped
  tracker ticket create --project checkout-web --label wrote 33 bytes to stdout beside its answer:
  labels [ { name: 'bug', description: '' }, ... ]
```

**`conformance` with a command line** runs the same probes against the real program, started as a process in a fresh scratch directory for home, temp and working directory. It reads `tracker schema` and derives every call from it. So it also catches what only the process does, such as a write to the file descriptor of stdout, which adx does not see. It serves the mocks on a local port and points `TRACKER_URL` there. No build step comes first: Node runs `bin/tracker.ts` as it is.

**Named commands.** The kit splits every command the tool names, in a `next` step or in an issue, into shell words with `unbash`. It then checks that adx knows each call: the command, every option and every value. A step without `requires` must run as it stands.

**`invoke`** runs one command without argv or stdout, and answers the same object the tool prints. It is a method of the command handle, so its input is typed: `tickets.invoke({ projekt: 'checkout-web' })` does not compile. A command runs as part of its tool, so the test file imports the tool as well. Use it for the cases that only you know, such as a busy server. Its second argument takes the samples it reads: `env`, `mocks` and `seed`. An option of adx is a field of the input, as on every way without a command line: `dryRun` for an `effect`, `replace` for an `effect` that takes `--replace`, `fields` for a `read` and a `list`, `cursor` for a `list`; the field of an option its kind lacks does not compile. Like every call, `invoke` checks the setup of the tool first, so a mistake in it answers `DECLARATION`. A command does not know the roots of its tool as a type, so a name in its `seed` that is no root compiles; the answer refuses it.

**A tool with a data directory** names a `seed`: one directory per root, by the root's name, with the files the tool should find there, such as `{ home: 'tests/seed/home', files: 'tests/seed/files' }`. The kit copies each into the directory of its root in the scratch directory of every probe; the seed of a marker or `cwd` root goes into the working directory the kit makes. A root without a seed starts empty. A name that is no root of the tool does not compile in the samples of a tool, except where [Known limits](#8-known-limits) says, and is refused before a probe runs, for a command line too. A call that moves a root the kit seeded, by its variable or its option, refuses the seed as `INVALID_INPUT` at `seed.<root>`: the kit fills no directory the test names. This tool also names a `skill`, so the samples name its `SKILL.md` as `skillFile`:

```ts
const samples = { seed: { home: 'tests/seed' }, skillFile: 'SKILL.md' }; // the seed holds the friend ada

test('hello keeps the agent rules', t => conformance(t, hello, samples));

test('a taken name needs --replace', async () => {
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, samples);
  assert.equal(refused.issues[0]?.code, 'ALREADY_EXISTS');
  const replaced = await add.invoke({ ...friend, replace: true }, samples);
  assert.equal(replaced.result?.replaces, true);
});
```

**`run`** runs one whole call in the process of the test, from the arguments to the exit code. It is one more import from `@honeyglass/adx/test`. Use it for what only a whole call shows: the text a person reads, input through stdin, a group called alone, the exit code. It answers `exitCode`, `stdout` and `stderr`, the exit code and what the call wrote to stdout and to stderr:

```ts
test('a person at a terminal reads text', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], {
    ...samples,
    tty: true,
  });
  assert.equal(exitCode, 0);
  assert.equal(
    stdout,
    'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n\nresult:\n  Hello, Ada!\n',
  );
});

test('the input can come through stdin', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const { stdout } = await run(hello, ['greet', '--input', '-'], { ...samples, stdin });
  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');
});
```

- Its options take the samples and the three things a call gets from its surroundings.
- `tty` says whether stdout is a terminal. `true` answers text. The default is `false`, so JSON.
- `stdin` is the text the call reads. The default is `null`: nothing is piped in.
- `cwd` is the working directory. The default is a fresh scratch directory.
- `programs` names the declared programs that really run. Any other runs only as its mock.
- The data directory is a scratch directory with the seed of its root copied in, as in every probe.
- `run` starts no program, so many calls cost little. It does not show what only the process does. `conformance` with a command line stays the test of the real program.

Four more checks run when the tool has their subject:

- **The skill.** If the tool names a `skill`, the `SKILL.md` that `samples.skillFile` names must exist and start with a frontmatter that has `name` and `description`.
- **Stored data.** Each schema of a `stored` kind must match the fingerprint checked in for its version.
- **`--replace`.** An effect that lists `--replace` and stages no `files.write` in any probe fails, with the fix: add `replace: false`.
- **`--fields`.** A `read` or a `list` that answers a field beside the one `--fields` names, or whose `--fields` alone lists no fields, fails. The kit calls each with its example and the first field `--fields` lists.

The same engine runs as a command, for CI or for a tool built by someone else on adx:

```console
$ pnpm exec adxcheck report --env TRACKER_TOKEN=test-token -- node bin/tracker.ts
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  Raw JSON input           not probed   7 calls reached "tracker", which no mock stands for
  Schema at run time       met
  JSON when piped          met
  Input hardening          met
  Dry runs                 not probed   no recorder for "tracker": pass a mock to probe sends; 3 calls reached "tracker", which no mock stands for
  Agent skill              none named
  Checks in layers         not probed   no probe tells which layer refused a call
  Errors with a hint       not probed   no probe judges whether a hint says what to change
  All or nothing           not probed   no probe makes a write fail halfway
  Exit codes 0, 1, 2       not probed   35 calls reached "tracker", which no mock stands for, so their exit codes show nothing
  Plan before the file     not probed   no probe compares a plan with the file it writes
  Hints that run           not probed   12 calls reached "tracker", which no mock stands for; TICKET_NOT_FOUND, STILL_OPEN, PROJECT_ARCHIVED, USER_INACTIVE were never raised; 3 calls reached "tracker", which no mock stands for
  Options that list        not probed   6 calls reached "tracker", which no mock stands for
  Next steps               met
  Nothing passes silently  met
  Context discipline       not probed   4 calls reached "tracker", which no mock stands for
```

It answers one line per Agent DX rule, in the order of the README: text at a terminal, as above, and JSON when piped, as a tool of adx answers. `report` only reports and exits 0. `adxcheck run` refuses instead: any rule that is not met is a refusal with exit 1, `RULE_NOT_MET`, one issue per rule not met, its message beginning with the call that showed it. The step of the issue, in its `next`, runs `adxcheck run` again, never the call itself, which would run the real tool. With every probed rule met, `run` answers the same lines and exits 0. `adxcheck` alone, or with `--help`, says what it takes. The kit exports the same command as `adxcheck(args, options)`: one call in the process of the test, which answers `exitCode`, `stdout` and `stderr` and takes `tty` as the kit's `run()` does. The default is `false`, so JSON.

- `--env NAME=value`, once per variable: the variables of the program. It sees no other variable of yours.
- `--seed ROOT=directory`, once per root: the files the directory of that root holds in every probe, as `seed` in the samples. A root the program does not have is refused before a probe runs.
- `--skill-file <path>`: the repository's `SKILL.md`, as `skillFile` in the samples. Without it, the line of a tool that names a skill reads "not probed", with "pass --skill-file". adxcheck never reads your own home.
- `--output text` or `--output json`: forces the form, as on every tool.
- `--` comes before the command line of the tool.

A variable the kit sets itself, such as `HOME`, `TMPDIR` or `ADX_MOCKS_ONLY`, cannot come through `--env`, and a seed must be a directory; both are refused before a probe runs.

A mock is a value of a test, so a command line has none. A request through an adx remote then reaches no server, and a call that makes one leaves its rule "not probed" instead of "not met".

> [!WARNING]
> The test kit closes only the requests that go through an adx remote, and the programs a tool declares. Under the kit (`run`, `invoke`, `conformance`, `adxcheck`) such a request goes only to a mock the kit started itself; every other URL is refused, the machine itself included, since a tunnel to production lies there too. A handler that calls `fetch` itself, or a program not built on adx, reaches the network with whatever token you pass it, and a handler that starts a program itself, with `node:child_process`, starts the real one.

"Not probed" is honest: the black box without a mock server cannot see whether a dry run sends, and a code no probe raised cannot prove its hint runs. Raise such codes in a test of your own, and give the tracker its mocks there. Four rules are "not probed" in every tool: no probe can tell which layer refused a call, judge the words of a hint, make a write fail halfway or hold a plan against its file. "None named" is honest too: the agent skill is yours, and adx does not count a tool without one as having met that rule.

## 6. What every tool gets

**Calls**

- `tool`: name, version, what the tool does (`description`), the name of the skill or `null`, the commands, and the first steps.
- `tool <group>`: the commands of the group.
- `tool schema`: every command, the registered schemas, the options adx gives each kind of command, the four actions, every code with its action and hint, adx's own and then the tool's, the roots with what each holds, its default location, its variable and option, the remotes by name, the variables, the programs with their paths and limits, the stored kinds with their version, the limits a call meets, such as the size of the input from stdin and of a page, and the timeout of one try of a request, the tries and the pause between them.
- `tool schema <command>`: the input schema, the options the command takes, the fields of the input first among them, each marked `global` or `lists` where that holds, the `listing` of a list with its key, the fields of its outline and its page size, `replace: 'always'` of an effect that replaces a derived file, the example, the schema of its whole answer as `answer`, a result that `--fields` or the outline of a list may cut as an `anyOf` of two forms, the whole object, whose `required` names the fields it always has, and the cut object, in which every field is optional; it describes the answer of the command, not the answers of an option alone or of `--help`.
- `tool schema <name>`: one registered schema as JSON Schema.
- `tool <command> --help`: the same JSON as `tool schema <command>`, and at a terminal a text for people.
- `tool --version`: the version, as the field `version` of the result (`{ "version": "0.1.0" }`).

Routing and help come from adx's own command table, which the `commands` of your tool fill. There is no help text to write.

**Options**

- `--input '{...}'`, on every command: input as one object. `--input -` reads it from stdin.
- `--output text` or `--output json`, on every command: forces the form. Otherwise text at a terminal, JSON when piped.
- `--dry-run`, on every `effect`: runs `plan` only and answers `"code": "PLANNED"`.
- `--replace`, on an `effect` without `replace: false` or `replace: 'always'`: allows `files.write` to replace an existing file.
- `--fields a,b`, on a `list` and on a `read`: the named fields, each whole. Alone, it lists the fields. An `output` that may change the whole value, such as one that ends in `.transform()`, has no fields to cut; one that ends in a `.pipe()` into an object is cut by the fields of that object, and a transform on one field does not stop the cut.
- `--cursor <cursor>`, on a `list`: the `nextCursor` of the previous answer.
- `--home <directory>`, on every command of a tool with such a root, and on the tool called alone: moves the root. The option has the name of the root. A group called alone, `schema` and `--version` refuse it with `UNKNOWN_OPTION`, since it changes nothing there.
- `--<option>` alone, for a field with a list: lists its values, or names the command that does.

**How adx reads a call**

adx uses no CLI framework. It reads the arguments with Node's `util.parseArgs` in its lenient mode and checks every token itself:

- Command words come first, options after: `tracker ticket list --project checkout-web`.
- A field becomes an option of the same name, in kebab case: the field `dueDate` is `--due-date`.
- A boolean field is an option of type `boolean`: `--strict` sets it, and it takes no value. A number is parsed from its text.
- `--name=value` works like `--name value`. It is the way to give a value that starts with a dash.
- An option followed by another option counts as given without a value.
- An unknown option is collected, and reading goes on. All mistakes of a call come back in one answer.
- An option may come again only for an array field, such as `--label bug --label payments`.
- Options and `--input` fill one object. A field given by both is refused with `REPEATED_OPTION`.
- Objects and arrays of objects go in through `--input` only.
- A field must not take the name of an option adx gives its command. `input`, `output` and `help` are taken on every command, `cursor` on a `list`, and `fields` on a `list` and on a `read`. So an `effect` may name a field `cursor`. `dry-run` and `replace` are options of an `effect` only, but their names are taken on every command too. `version` is free on every command, since `--version` belongs to the tool called alone. A clash does not compile: the compiler reports it at the command's `input`. A global field reaches every kind of command, so it takes none of these names.
- A field must not take the name of a root either, such as `home`. That is a `DECLARATION` error at startup. Rename the field, or the root.

**Commands adx names**

Every command in a step or in an issue is complete, so an agent can run it word for word:

- A step you write carries the fields you gave it. As a step of an issue, in its `next`, it also carries the fields it takes from the refused call with `.carry`. With `.lists` it names the option of one field without a value.
- A command adx derives carries the fields of the call that the named command has under the same name, a global field of it only when the call takes that global field too. Derived commands are the list of a field's values, the following page and the detail command of a list.
- Every named command carries the global fields that the call and the target both take, and the data directory when it is not the default one.
- Every value is quoted for the shell. A character shows as itself only when it is a letter, a combining mark, a number, a mark of punctuation, a symbol or the plain space, by its Unicode category, and no character Unicode marks as one to ignore, such as the Hangul fillers, which show as nothing. So a decomposed ü, the vowel signs of Devanagari and `½` stand as they are: `--file 'Jürgen.png'` (u and U+0308, as macOS writes it). A value with any other character, such as a line break, ESC, a zero-width space or U+202E, which turns the rest of a line around, stands in `$'...'` with that character's bytes: `--name $'bidi\342\200\256evil'`. The same holds for the data directory. bash, zsh and ksh read `$'...'`; not every shell does, dash among them.

**The answer**

```json
{
  "ok": true,
  "code": "APPLIED",
  "action": "none",
  "state": "Written: friends/ada.json.",
  "result": {},
  "issues": [],
  "next": [{ "description": "...", "command": "...", "requires": ["..."] }]
}
```

```json
{
  "ok": false,
  "code": "REFUSED",
  "action": "fix",
  "state": "Nothing was changed.",
  "result": null,
  "issues": [{ "code": "...", "path": "...", "message": "...", "hint": "...", "next": [{ "description": "...", "command": "..." }] }],
  "next": []
}
```

Every answer has these seven keys. `code` is `OK` for a command that reads, `PLANNED` for a dry run, `APPLIED` for a real run and `REFUSED` for a refusal. `action` says who acts next, and is `none` after a success. `state` says in one sentence what the call changed: the files it wrote and the requests it sent, or `Nothing was changed.`; after a real run whose `apply` ran with no file written and no request sent, it says that what it changed beside files and requests is not known. A refusal has `result: null` and its problems in `issues`; a success has `issues: []`. The real run of an effect answers everything its dry run answered, plus what `apply` returned. The `path` of an issue is a field, or a place below it written with dots, such as `people.2.name`, or the name of a root. An issue from `.issue(message)` has no `path`, and the `next` of an issue is `[]` where no step helps. Exit codes: 0 success, 1 a refusal with action `fix`, `ask` or `retry`, 2 action `bug`. adx checks the result of every handler against its schema before it answers; a result outside it is a `DECLARATION` bug, exit code 2.

**Files**

- A new file gets mode `0600`, and a directory adx creates gets `0700`. A replaced or updated file keeps the mode it had, so a person who opened a file to a group keeps that choice. On Windows the modes are not applied.
- A file that others must read names its own mode, which then holds on a replace too:

```ts
return files.write(file, names, { mode: 0o644 });
```

- A `files.write` whose bytes equal the existing file writes nothing and answers `replaces: false` and `unchanged: true`. So does a `files.update` whose function answers the text the file holds.
- A write that writes nothing sets no mode either, also when its `mode` differs from the mode of the file.
- adx follows no link below the directory of a root. Each part of a path is taken as it stands: a directory on the way must be a directory, and a link, a file or a special file there is `NOT_A_DIRECTORY`, also a link that leads to a directory inside the root or nowhere. A link at the target of a `files.write` counts as a file that exists, also one that leads nowhere or out of the root: without `--replace` it is `ALREADY_EXISTS`, and with it the write replaces the link itself, never the file it leads to. A read and `files.update` refuse a link, a directory or a special file (a pipe, a socket, a device) with `NOT_A_FILE`. The directory of the root itself is found by its real place, so the root may be a link.
- `root.list(dir, suffix, { at, label })` names every entry of the directory whose name ends in the suffix, whatever it is: a file, a directory, a link, a special file. The read of one that is no regular file is refused with `NOT_A_FILE`, so a broken entry is never left out without a word. `at` and `label` are those of `root.file` for every entry: a list a field asks for, such as the profiles of `--profile`, says `{ at: 'profile', label: 'profile' }`, a list no field asks for leaves `at` out, `{ label: 'friend' }`, and its entries stand at the root. A missing directory is an empty list, except in a root at a fixed path, where it is refused, action `bug`; a file, a link or a special file at the place of the directory, or on its way, is `NOT_A_DIRECTORY` at the root, since no field names the directory of a list, and so is a system error of that directory. A refusal of the root itself stands at the root too, whatever used it, a file, a list or a path field, and at the start of a call: a directory of the root that is no directory, `NOT_A_DIRECTORY`, a directory the call cannot find, such as a marker found nowhere, `ROOT_NOT_FOUND` without a directory in its message, and a system error of the directory of the root or of the way to it, `SYSTEM_REFUSED`. Another value of a field cannot help there, so no list of a field attaches.
- A real run in which every file is unchanged still answers `code: APPLIED` and `state: Nothing was changed.`, because the files are in the wanted state afterwards. `unchanged` stands per file, and `code` for the whole call.
- `files.write` and `files.update` answer `{ file, bytes, replaces }`. When the file replaces one, adx adds `changes`:

```console
$ hello friends edit --name ada --lang en --dry-run | jq -c '.result.changes'
{"added":[],"changed":["lang"],"removed":[],"more":0}
```

- When the old and the new content are both JSON, the lists hold JSON paths, such as `langs.0`. For other content, they hold the lines added and removed.
- A link that a write replaces holds no text adx reads, so it changes as a whole: its name stands in `changed`.
- Each list holds at most 20 entries. `more` counts what that cap left out.
- A plan that can say it in the tool's own words returns its own `changes`, and adx keeps that one:

```ts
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
```

**adx's own codes**

`tool schema` prints this list in every tool, each code with its action and hint, and after it every code the tool makes with `code()`, raised or not.

- `fix`: `UNKNOWN_COMMAND`, `OPTION_BEFORE_COMMAND`, `UNKNOWN_OPTION`, `UNEXPECTED_ARGUMENT`, `UNEXPECTED_VALUE`, `REPEATED_OPTION`, `MISSING_VALUE`, `MISSING_INPUT`, `INVALID_JSON`, `INPUT_TOO_LARGE`, `INVALID_INPUT`, `NOT_IN_LIST`, `PATH_OUTSIDE`, `FILE_NOT_FOUND`, `NOT_A_FILE`, `NOT_A_DIRECTORY`, `ALREADY_EXISTS`, `PATH_REFUSED`, `URL_NOT_ALLOWED`
- `ask`: `ROOT_NOT_FOUND`, `ENV_MISSING`, `SYSTEM_REFUSED`, `ACCESS_REFUSED`, `SERVER_REFUSED`, `NEWER_VERSION`, `STORED_INVALID`
- `retry`: `NETWORK_FAILED`, `SERVER_BUSY`
- `bug`: `DECLARATION`, `INTERNAL_ERROR`

`adxcheck` adds one code of its own: `RULE_NOT_MET`, action `fix`, for a rule that is not met.

`INVALID_INPUT` covers every problem with the shape of the input. Its `path` tells them apart. A handler raises it with `check`. `MISSING_VALUE` stands at a field whose option came without a value and has no list to print, and at every field a list needs first. `DECLARATION` means the tool's own setup is wrong in a way the compiler cannot see, such as an `id()` field without a source, an example that fails a `.regex()`, or a step to a command that no tool lists. adx checks the setup at every start, so you see it on the first run. A step from `start`, `next`, `after` or an issue is made only while a call runs, so adx checks it when that call writes it.

**Errors you did not map**

- No connection, a timeout, or the status 408, 429, 502, 503 or 504: `NETWORK_FAILED` or `SERVER_BUSY`, action `retry`.
- The status 401 or 403, or the token variable is not set: `ACCESS_REFUSED` or `ENV_MISSING`, action `ask`.
- Any other status outside 2xx, or a response that fails its schema: `SERVER_REFUSED`, action `ask`.
- A system error on a path, such as a full disk: `SYSTEM_REFUSED`, action `ask`. At a path the caller chose, a path field or a directory below a `dir`, a missing right (`EACCES`, `EPERM`), a missing directory (`ENOENT`, `ENOTDIR`) or a read-only file system (`EROFS`) is `PATH_REFUSED`, action `fix`, since another path can help; the list is the one of POSIX. Its message names the path relative to its root, and one at the directory of the root, or above it, stands at the root.
- A `RefusalError` of `@honeyglass/utils` that is not adx's own: `INTERNAL_ERROR`, with the kind it carries as its action, its reason as the message and its next as the hint.
- Any other thrown error: `INTERNAL_ERROR`, action `bug`.
- An error no call awaits, such as a timer that throws or a promise rejected while nobody awaits it (also one awaited too late): `INTERNAL_ERROR`, action `bug`, exit 2. Before the answer it is the answer; after it, it goes to stderr only, so stdout stays one JSON document. The first such error ends the program.

A read is tried again up to 3 times before it is refused, with a growing pause, on a network error, a 429 or a 503. A send is never tried again by adx: the agent gets action `retry` and the `verify` step. Every refusal keeps the error that led to it as its `cause`, but for a system error at a path of a root: a handler gets no path of a root, so that cause is an error adx builds from the issue, such as "lstat of locked/b.txt failed with EACCES", with the `syscall` and `code` of the system error. adx keeps the system error whole where no handler reaches it, and shows it in the answer of a bug. A start check of a root, such as the look-up of a marker, keeps its system error the same way, behind a cause that names no directory.

The message of a refused request names the request, the status or the error, and the seconds of its last try. A 2xx that adx cannot read, such as an HTML page or a response its schema does not take, is refused the same way. After these fixed parts comes what the server responded, in quotes: its last 20 lines and at most 2,000 characters, with a note when it was cut, such as "in the last 20 of 340 lines". The token of the remote is struck out as `***`, as it is written; a server that echoes it in another form, such as escaped for JSON, keeps it. Each problem of the schema stands quoted whole after the seconds, since it names keys of the server, and a character that does not show stands as its bytes in `$'...'`, so the message keeps to one line: `GET /tickets/CW-132: the server responded 500 after 0.4 seconds and said 'database down'`. What the server responded stands in the message only. The hint of a code stays the same for every issue of it.

adx handles each of these errors inside itself, where the error starts. So a handler writes no `try` for anything that goes through adx: `api.get` answers a value, `files.update` hands over the text, and a failure ends the call with adx's refusal.

A status of a send that your command expects is mapped with `on`, as for `get`. `ticket close` of the tracker expects a 409 while someone else works on the ticket, and refuses with its code `STILL_OPEN`:

```ts
const ticket = await act.send('the closed ticket', request, Ticket, {
  on: { 409: undefined },
});
return ticket === undefined ? refuse(stillOpen.issue(`${id} is still open`)) : { ticket };
```

A status that `on` names is answered by its value, and no code of the list above stands for it. In `state` the request counts as the outcome its status is: a 2xx as responded, a status outside 2xx as refused. Any other status of the send is refused as the list says.

Your own code can fail in a way you expect too: a file you read yourself, a parser that throws. Take such an error as a value, with `$try` for a promise and `trySync$` for a synchronous call that can throw. Both are imports from `@honeyglass/utils/ts`. Check the error on the next line, answer with `refuse`, and throw on what you did not expect.

- Write no native `try` block and no `.catch`.
- Put no `$try` around a bug, such as a typo in your own code. Let it fly.
- adx catches a bug once, in `main()`, and answers `INTERNAL_ERROR`, action `bug`, with exit code 2.

## 7. FAQ

**How does the type safety work?**
Each command's types come from its Zod schema. `run`, `plan.run` and `apply.run` get `z.output` of the schema: defaults filled in, paths turned into `Dir` or `File`. `example`, `step()` and `invoke()` take `z.input`: what a caller writes, so a field with a default may be left out and a path is a string. Every place that names a field takes `keyof` of that type, so a typo is a compile error. The compiler cannot see values: an `id()` field without a source, an example that fails a `.regex()`, or a route in a mock server. adx checks the first two at startup. The test kit finds the third.

**Can I print to stdout?**
No. Return a value and let adx write it. Add `text` for the text of the result at a terminal. Progress and logs go to stderr, for example with `console.error`. While a call runs, adx sends every other write to stdout to stderr, a forgotten `console.log` too, so stdout holds one answer. `conformance` with the tool itself still fails it, since in the process of a test it lands in the answer.

**What if my effect is not a file or an HTTP request?**
Do it in `apply`, so a dry run skips it, and give the command an `apply.verify` step. If it fails, throw `failed(state, cause)` with a sentence that says what the call left, such as `failed('The migration ran up to step 3.', error)`. adx sorts the error into an action as it does for every error you did not map. For files and requests adx writes that sentence for you.

**Why does `api` not use plain `fetch`?**
Because `api` does four things `fetch` does not. It checks every response against a schema. It maps a status to an action. It sends only through `act.send` in `apply`, so a dry run cannot send. And it lets the test kit mock the server. Retries run inside it, on RxJS, and each request has its timeout. Your code never sees that: `api.get` answers a promise.

**Can I use my own HTTP client or a vendor SDK?**
Yes, but adx cannot see through it. Sends then belong in `apply` with `failed`, the answers need your own Zod schema, and the test kit cannot count them on a dry run. `remote` speaks JSON over HTTP. For that case it is the shorter way.

**Does my tool need an agent skill?**
No. The tool runs and passes its tests without one. Write a skill when the agent needs to know more than steps: when to use the tool, the flow of a task, when to stop and ask the person. Name it with `skill`, and the start answer and `schema` show its name.

**Does adx need a certain directory layout?**
No. adx reads no directory name, no file name and no order of imports. A command is a value, and the table of the tool takes it from wherever it lies. A small tool is one file, as `hello`. A larger one can be cut by feature, as the [tracker](#wrapping-a-remote-api): `bin/` for the entry, `cli/` for the tool, one directory per feature, and `core/` for what features share. A rule about which directory may import which is your own. adx neither knows nor checks it.

**How is a tool shipped and run?**
In its own repository, Node runs the `.ts` file as it is. Add `#!/usr/bin/env node` as the first line of the file that calls `main()`, `chmod +x bin/tracker.ts`, and link it onto your path, or name it under `bin` in `package.json` and run `pnpm link --global`. To publish on npm, compile to JavaScript first (`tsc` with `rewriteRelativeImportExtensions` and an `outDir`): Node does not strip types from files inside `node_modules`, so a published `.ts` file does not run. Either way the machine needs Node 24.2 or later.

## 8. Known limits

- **A stored file cannot be deleted through adx.** There is no `files.remove` yet. A command that deletes must call Node's `fs` in `apply` itself and throw `failed` with its own sentence. Such a delete has no check in `plan`, and it is not part of "all or none" with other files.
- **Parallel writes are not covered.** Two calls that write the same file at the same moment are not coordinated. The later write wins, and `files.update` can lose a change made between its read and its write.
- **A hard kill leaves a run behind.** adx removes the directory of a run on every way out it can see, an interrupt included. When the tool itself is killed hard, with SIGKILL or by a power cut, or ended by any signal other than SIGINT, SIGTERM and SIGHUP, such as SIGQUIT (Ctrl-\\), three things stay: the directory `adx-run-…` in the temp directory of the system; the program, which leads a process group of its own and runs to its own end, since nobody is left to stop it; and whatever that program keeps outside its directory, for LibreOffice a socket in `/tmp`. The timeout of the test kit kills the tool it runs, not a real program that tool started.
- **A child that leaves the program's process group runs on.** adx stops a program together with its process group, after `timeout` and when the program ends, and the run ends then. A child that left that group, such as a daemon the program started, is not stopped: it runs on, and what it writes after that is not read. What it writes into the directory of the run while adx removes it keeps the directory, and the run answers `SYSTEM_REFUSED`.
- **A file flag keeps the directory of a run.** adx removes the directory whatever modes the program gave the directories in it. A flag the system itself honours, such as `chflags uchg` on a file, is not a mode: the directory stays, and the run answers `SYSTEM_REFUSED`. The same holds for a directory the program locks deeper than the longest path the system takes, since adx reaches a directory by its path.
- **A tool that takes adx's listener away loses the cleanup.** While a run is live, adx keeps its listener for an interrupt before every listener of your tool. A tool that takes it away itself, such as with `process.removeAllListeners('SIGINT')`, leaves on an interrupt what a hard kill leaves.
- **adx cannot shut a program in.** `run` gives a program a fresh directory and a closed environment, not a sandbox. The program reads and writes wherever the user may, and reaches the network. A directory a run links in can be written through its link, whatever `readOnly` says: that word is adx's, not the system's.
- **A program can tell where it ran.** adx hands a handler no path of the directory of a run, and strikes its path out of every message. A file the program writes may still hold it, such as a log it leaves as `target`; the directory is gone by then. A program that writes the path in another form, escaped or in another case, keeps it in a message too, as a secret written in another form stays.
- **A long output is counted from its end.** adx keeps the last mebibyte of each output of a program. The note of a cut text, such as "the last 20 of 340 lines", counts the lines of that end.
- **A handler can go around adx.** A handler that calls `node:fs` or `fetch` itself can write half a file or send on a dry run. adx guards only what goes through `files` and a remote.
- **A public remote has no mock in a program.** A mock of it answers in the process of the test, in `run`, `invoke` and `conformance` of a tool value. A tool the kit runs as a program reads every URL from the field, so the kit cannot point it at a mock, and refuses such a mock with `URL_NOT_ALLOWED`.
- **A hard link is read like any file.** adx finds the directory of a root by its real path and follows no symbolic link below it, but it cannot see a hard link. A hard link inside a root to a file outside it is read, by every read of its `File`, by `files.update` and by a `files.write` to it: the write compares its bytes with the other file, its `changes` show the other file's paths or lines, and without a `mode` of its own the new file takes the other file's mode. A write replaces the link and leaves the other file as it is.
- **A value can change the look of the text form.** At a terminal adx escapes every control character but the line break and the tab. A line break in a value or a message can make the text look like a block of its own, such as `next:`, and characters that reverse the direction of a line pass unescaped. The JSON answer is not affected. A command adx names and the quoted response of a server are not affected either: they write such a character as its bytes.
- **Some characters still pass as they are.** U+2800 BRAILLE PATTERN BLANK is a symbol that shows as blank space, and U+16FE4 KHITAN SMALL SCRIPT FILLER is a mark that shows as nothing. No property closes either without closing letters or vowel signs, so a command adx names writes them as themselves, and a value with one can look like another one. NUL has no form: no argument holds it, so a value with NUL, which only `--input` can give, cannot stand in a command that runs. A combining mark that starts a value, or follows a character written escaped, lies on the quote or the escape before it, as in `'́a'` (U+0301 before an a). Script joiners and selectors, such as U+2D7F TIFINAGH CONSONANT JOINER, change how the next or the previous glyph is drawn, and stacked marks draw on one cell; neither hides or reorders text. Outside a named command and the quoted response of a server, such as in a value or a message at a terminal, a character that does not show passes as the entry above says.
- **Two commands that name each other need a type.** If one command names a second in `next` or in `.next()`, and the second names the first, the compiler stops with "implicitly has type 'any'". Writing `(): Step[] =>` on one of the two functions fixes it, but the message does not say so.
- **Two global inputs in one tool read as a missing index signature.** A tool takes one global input, the one its commands were made for, and a command made without one counts as made for an empty one. A table that mixes two, also in a group, does not compile, but the compiler says `Index signature for type 'string' is missing in type 'Command<…>'`, and it may point at a command of either global input. Make every command of the tool with the same `global()`, or every one without.
- **Two files that need each other while they load break on the import order.** `detailOf(tickets)` and `keyOf(tickets)` read the list when their file loads. If the file of the list imports that file in turn, the file that loads first decides whether the list exists in time. A command named inside a function, such as `next`, `verify` or `run`, is read only when the function runs. The list needs no import of its detail command: adx derives that step.
- **A `verify` names a command of its own directory.** `after` moves a `next` across directories to the tool, and the steps of an issue, in its `next`, too. The `verify` of an effect stands in `apply`, beside `apply.run`. Under a rule that features do not import each other, it cannot name a command of another feature.
- **The compiler does not know what adx checked.** adx has already refused an unknown `lang`, but `byCode(lang)` still returns a language or `undefined`, so the code needs a branch for the compiler alone.
- **Two input types to keep apart.** `example: { dir: '.' }` is a string, while `run` gets a `Dir`. A field with a default is optional in `example` and present in `run`.
- **The types miss a wrong root in a seed held in a variable.** `seed: { hoem: 'tests/seed' }` does not compile, and neither does a variable that names no root of the tool. A variable that names one root and a wrong one, such as `const seed = { home: 'a', hoem: 'b' }`, passes the compiler; the kit refuses it at the start of the test, as `INVALID_INPUT` at `seed.hoem`.
- **The seed of `invoke` takes any name in the types.** A command does not know the roots of its tool as a type, so `add.invoke(input, { seed: { hoem: 'a' } })` compiles; its answer refuses the name, as `INVALID_INPUT` at `seed.hoem`.
- **Two tools in one process share their codes.** Every `code()` lands in one list per process, and `schema` prints it all. A test that builds two tools in one file sees the codes of the other in each, and "Hints that run" can name a code of the other tool as never raised. A code name made with two actions or hints, or named like one of adx's, is a `DECLARATION` error at startup, in every tool of the process. A program runs one tool, so its list is its own.
- **An `after` that no tool lists can go unseen.** adx sees an `after` once its file has loaded, so an `after` in a file that nothing imports is never made, and nothing reports it. adx tells the tool an `after` belongs to by a command it names: one it follows, or for a code one that a step of it names. An `after` for a code whose steps name no command belongs to no tool adx can tell, and is not reported. The start of every tool in a process reads every `after` for a code that was made, so one that throws, answers no list or holds a step that `command.step()`, `schema.step()` or `step()` did not make refuses each tool of the process.
- **A named source without `Source` reports a typo in `requires` far from it.** A source written in `values`, and a named source typed with `Source<...>`, report the typo at the source. A named source with a parameter type of its own reports it at the `values` line that uses the source, in about ten lines and without a suggestion. A named `requires(fields, source)` reports a typo in its list at the `values` line that uses it too, in an error that ends with the field.
- **Some facts only show at startup, at the call or in a test.** An `id()` field without a source, an example that fails a `.regex()`, a command without `example` whose input has a required field the compiler cannot see, such as an input typed as a plain `z.ZodObject` or one with a computed key (in the test), a root left out of `roots`, a root without `description`, a path field without `label`, a file of `root.file()` or a list of `root.list()` without `label`, or with an `at` that names no field or root (at the call that makes it), an `outFile` of a root that only reads, a `readOnly` that is no boolean, a fixed path of a root that is not absolute or a URL that names no path, a write into a root that only reads (at the call that stages it), a kind left out of `stored` (at the call that reads or writes it), a field named like a root, an `after` for a code whose step names a command no tool lists, a step from `start`, `next` or `after` to a command no tool lists or to a name `schema` does not know (at the call that writes it), a `plan.output` beside `apply` that is no `z.object()` but answers an object, such as a transform or a union of objects, an `output`, `item`, `plan.output` or `apply.output` with a kind adx cannot walk, such as a map or a set, a command left out of `commands`, and a mock route that does not match the path in `api.get`.
- **A stored file written around its kind has no number.** A file written with `JSON.stringify` in place of `Friend.stringify` lacks `"version"`, and the next read takes it for version 1.
- **A boolean option only sets true.** A boolean field with the default `true` is switched off through `--input` only.
- **The skill is not checked against the tool.** The kit checks that the file is a skill. It does not notice a command or a code the skill names and the tool no longer has.
- **Node does not check types.** `node hello.ts` runs code with type errors. The safety exists only where `tsc --noEmit` runs: in the editor, a pre-commit hook and CI.
- **Start time.** Node, a `.ts` file and Zod take about 65 ms before adx loads. An agent that calls a tool 40 times in a task waits about 2.6 s for that alone.
- **Shipping needs Node 24.2.** There is no single file to copy onto a machine, and a package for npm must be compiled first.
- **File modes are not applied on Windows.**
