# adx at a glance

## The idea

adx is a TypeScript toolkit for command-line tools that an AI agent drives.
You describe each command with a Zod schema of its input, one of its answer, and a function.
adx reads the arguments, checks them, writes the answer and sets the exit code.

Of the 16 Agent DX rules, 15 are built in. Rule 6, the agent skill, is the author's part.

## The smallest tool

The two blocks together are one file, `hello.ts`. The command stands in `commands`, the table of commands.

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

```ts
if (import.meta.main) await hello.main();
```

Add a `tsconfig.json` with one line:

```json
{ "extends": "@honeyglass/adx/tsconfig.json" }
```

adx needs Node 24.2 or later.

## What the caller gets for it

- Text at a terminal, JSON when piped.
- `--name` as an option, the whole input as `--input`, or both in one call.
- All mistakes of a call in one answer, each with a hint.
- `hello schema greet`: the exact input and the answer as JSON Schema.
- `hello schema`: the name, version, description and skill of the tool, as the start answer shows them, every code, what each action of a refusal asks for, the options adx gives each kind of command, and the limits a call meets.
- `hello` alone: the commands and the first step.
- Exit codes 0, 1 and 2.
- A typo in a field name does not compile.

## The API

### The tool

- `tool({ name, version, description, commands })`: declares the tool.
- Every name the tool gives has a form, else a `DECLARATION` error at startup: the tool's name has the form of a skill name, a root and a stored kind are letters, digits and `-`, a code is capital letters, digits and `_`, and a variable letters, digits and `_`, no digit first. The version is a token of RFC 9110, such as `2.1.0-rc.1`, no space. No root is named like an option of adx, such as `input` or `version`.
- `commands`: the table of commands. A key is a word of the call, and a table inside the table is a group: `friends: { add }` is `hello friends add`. No command and no group at the top of the command table may be named `schema`, else a `DECLARATION` error at startup. The tool takes the global input its commands were made for (see Global input).
- `skill`: optional, the name of the agent skill, which lies in `~/.claude/skills/<name>/SKILL.md`: lowercase letters, digits and hyphens, at most 64 characters, else a `DECLARATION` error at startup. The tool never opens the file. Only the test kit reads its frontmatter.
- `roots`, `remotes`: the directories and servers the tool may use.
- `programs`: the programs the tool runs. adx runs no other, and `schema` lists each with its paths and limits.
- `stored`: every kind of data the tool stores, with its version.
- `schemas`: schemas a caller writes and no command takes whole, each under a name (see Refusals).
- `start`: the first steps of the start answer, as a function.
- `next`: steps after a command or a code that lead into another directory, with `after` (see Steps).
- `hello.main()`: runs one call.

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

### The three kinds of command

- `read({...})`: only reads. Handler: `run`.
- `list({...})`: answers a list. Handler: `run`. Needs `item`, `key`, `fields`.
- `effect({...})`: changes something. Handler: `plan.run`, and for a send also `apply.run`.

Each returns the command, a value. Write it into the table, or keep it in a `const` above the tool: that is its handle for steps and tests. The constant of a list is named after what it lists, such as `languages`.

### Properties every kind has

- `description`: one sentence on what the command does.
- `input`: the Zod schema of the input. Every field is also an option.
- `example`: a valid input, required as soon as the input has a required field of its own; a global field takes its value from the `example` of `global()`. adx checks it at startup, and the test calls it.
- `values`: where the values of a field come from.
- `next`: the steps after a success. Gets the answer and the input.
- `text`: the text of the result at a terminal.
- `global`: how the command uses the global fields (see below).

### Properties of one kind

- `read`: `output` (the schema of the answer), on every `read`. The command takes `--fields`, and `schema` shows the answer. adx parses each answer with it, so a key it does not declare is a `DECLARATION` bug, and a default or a transform applies.
- `list`: `item` (the schema of an item), `key` (the field that names an item), `fields` (the further fields of the outline), `pageSize`.
- `effect`: `plan` (`output`, the schema of what the dry run answers; `run`, which checks and plans), `apply` for a send (`output`, the schema of what it adds, an object; `run`, which sends; `verify`, the call that shows whether a send took effect), `replace: false` (the command takes no `--replace`), `replace: 'always'` (the command takes none, and each of its `files.write` replaces without it). `Written` is the schema of what `files.write` answers, for the `plan.output` of an effect that writes a file.

```ts
output: Ticket,
```

### Handlers: always `(input, ctx)`

| Handler      | `ctx`                      |
| :----------- | :------------------------- |
| `run` (read) | `refuse`                   |
| `run` (list) | `refuse`, `page`           |
| `plan.run`   | `refuse`, `files`          |
| `apply.run`  | `refuse`, `act`, `planned` |

```ts
run: (_, { page }) => paged(LANGUAGES, page),
```

### Files in `plan`

```ts
plan: {
  output: Written,
  run: (note, { files }) => files.write(note.file, render(note)),
},
```

```ts
plan: {
  output: Written,
  run: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
},
```

- `files.write(file, data)`: stages a new file. If the file exists already, the call needs `--replace`. If the file holds the same bytes, nothing is written, the call needs no `--replace`, and the answer says `unchanged: true`. A link at the target counts as a file that exists, wherever it leads; `--replace` replaces the link, never its target.
- `files.update(file, limit, old => next)`: stages a change. adx reads the file itself, up to the limit, and calls the function. Takes no `--replace`. A missing file: `FILE_NOT_FOUND`, action `fix`. A link, a directory or a special file: `NOT_A_FILE`, and nothing changes. If the function answers the text the file holds, nothing is written, and the answer says `replaces: false` and `unchanged: true`.
- A real run that writes nothing still answers `code: APPLIED` and `state: Nothing was changed.`. `unchanged` stands per file, `code` for the whole call. A write that writes nothing sets no mode.
- Both answer `{ file, bytes, replaces }`, and `changes` too on a replace.
- adx writes all staged files after `plan`, all or none. On a dry run adx writes nothing.
- `replace: 'always'` on the command: for derived files, ones the tool builds again from its data. Every `files.write` of the command replaces without `--replace`, and the answer says `replaces: true`. It covers all files of the command, so a command that also writes a kept file cannot use it.
- Files exist only in `plan`. There is no `files.remove` yet.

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

### Sending in `apply`

```ts
apply: {
  output: z.object({ ticket: Ticket }),
  run: async ({ project, title, body, label }, { act }) => {
    const data = { title, body, labels: label };
    const request = api.post(['projects', project, 'tickets'], data);
    return { ticket: await act.send('the new ticket', request, Ticket) };
  },
  verify: () => tickets.step(),
},
```

- `act.send(label, request, schema, { on })`: sends. `on` maps a status as for `get`. `act` exists only in `apply`, and `apply` never runs on a dry run.
- `apply.run` returns only what the real run adds. The real run answers what `plan.run` returned and what `apply.run` returned, joined. `apply.output` declares the second part, and `apply.run` must answer it. A field stands in `plan.output` or in `apply.output`, never in both, and `apply.output` names every field `apply.run` adds: one that takes other fields is refused, and so is a `plan.output` beside `apply` that takes other fields.
- The dry run answers what `plan.run` returns. Both runs have the same fields, and the real one adds those of `apply.output`. `plan.output` declares the schema of the dry run, and `schema` shows the answer of either run, with the keys of `apply.output` optional.
- Every effect has `--dry-run`. It cannot be switched off.

### Global input

- `const project = global({ input, example, values })`: every command takes the fields, such as `--project`. The tool names no global input: it takes the one its commands were made for, and a table that mixes two does not compile. `values` takes every source but `keyOf` and `detailOf`, which do not compile there.
- `project.read`, `project.list`, `project.effect`: the three kinds, with the global fields typed into every handler. A tool without global input takes the three straight from adx.
- `global: false` on a command: it takes no global field (such as `whoami`). A field of its own may have a global field's name; adx carries its value into a global field only through `.carry`, which checks it against that field.
- `global: { project: 'optional' }`: the field may be missing. `run` sees `string | undefined`.
- `schema` shows for each command whether it takes the option. adx carries the value only from a call of a command that takes it into steps to commands that take it.
- `--help` and `schema` list the global fields first, and adx checks them first, so a source of an own field gets their checked values.

```ts
// read, list and effect, with the project typed into every handler
export const { read, list, effect } = project;
```

```ts
global: { project: 'optional' },
```

### Value sources in `values`

- `z.enum([...])` in the schema: a fixed list. Nothing more is needed.
- a function: a computed list, `() => [{ value, description }]`.
- `existing(source)`: a new name. `source` answers the names that already exist. `existing` refuses nothing.
- `keyOf(list)`: the field takes a key of that list. A list the tool does not list is a `DECLARATION` error at startup.
- `detailOf(list)`: like `keyOf`, and this command shows one item in full.
- `requires(['project', 'team'], source)`: around a source that always needs other fields first. adx refuses with one issue `MISSING_VALUE` per listed field that is missing, in one answer, and calls `source` only with all of them. The fields are text; another type is named once: `requires<'kind', Kind>(['kind'], source)`.
- `requires('project')`: what a source returns when whether it needs another field depends on a value. `requires('project', 'team')` names several, and adx refuses as above. A name that is no field of the command does not compile, and from a tool without types it is a `DECLARATION` bug, in either form.
- `(input, { refuse }) => refuse(...issues)`: a source that refuses the call with what keeps it from listing, such as `NO_CV`. The answer has the action of the first issue. Such an issue at the source's own field names no call that lists that field.
- `Source<{ project: string }>`: the type of a named source. It names the fields the source reads. A source written straight into `values`, or in `requires(fields, source)`, needs no type.

```ts
values: { name: existing(friendNames), lang: languageValues },
```

```ts
values: { lang: detailOf(languages) },
```

Every `id()` field needs a source. Otherwise the tool does not start.

### Refusals

- `code('NO_FORMAL_GREETING', 'fix', 'hint')`: declares a code with its action and hint.
- `.at('style', 'message')`: turns it into an issue at a field. The message is required: it says what is wrong in this call, the hint what to do.
- `.at(['people', 2, 'name'], 'message')`: an issue at a place below a field. The list starts with a field of the input, then a key or an index per level. The answer writes `people.2.name`.
- `.at(home, 'message')`: an issue at a root, for a directory no field names. Its `path` is the name of the root, and adx ends the message with the directory of the call: a handler gets no path of a root.
- `.issue('message')`: an issue that concerns no field. It has no `path`.
- `issue.at(['profile', 'blocks', id])`: the issue of a pure function, placed once the field is known, with `.at`, the word a code has; it takes a field, a path or a root, and no message, and its old path is replaced. `issueAnswer(issue)`: the issue as the answer writes it; a step to a command or to `schema` in it is a `DECLARATION` bug, since only a call writes its line.
- `.next(step)`: gives the issue a step that helps, in its `next`; each call adds one behind the others.
- `schemas: { person: Person }` in the tool: `schema` lists the schema, `schema person` prints it, and an `INVALID_INPUT` issue inside it names that call.
- `check(schema, value, path)`: checks a part in the handler, such as one whose schema stored data picks. It answers `{ data, issues }`. The issues have the code `INVALID_INPUT` and stand at the path, a list as for `.at`. For a schema in `schemas`, the step in their `next` is `schema <name>`. A fourth argument `{ as: Item }` names a schema of `schemas` whose step the issues show in place of the checked one.
- `refuse(...)` from `ctx`: refuses, with every issue at once. The handler returns the result. A rule the schema cannot say, or one across several fields, stands in the handler.
- `failed(state, cause)`: thrown in `apply`, with a sentence on the state.

```ts
const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
```

```ts
return user.active ? user : refuse(inactive.issue(`${user.login} is deactivated`));
```

```ts
const [first, ...rest] = people.flatMap((person, i) =>
  people.findIndex(p => p.name === person.name) < i
    ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
    : [],
);
if (first !== undefined) return refuse(first, ...rest);
```

```ts
schemas: { person: Person },
```

```ts
const said = check(ABOUT[friend.kind], about, ['about']);
if (said.issues !== null) return refuse(...said.issues);
```

```ts
const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
```

Layers: the arguments, the schema, each value against its list, the handler.

### Steps

- `greet.step({ lang: 'de' })`: a step to a command. It names only real commands and fields.
- adx derives `requires`: the required fields the step leaves open.
- `.requires('style')`: only for an optional field the step still needs.
- `step('upload the file')`: a step for the person, without a command.
- Only `command.step()`, `schema.step()` and `step()` make a step: one written by hand, `{ description, command }`, does not compile, and given where the types do not look, it is a `DECLARATION` error.
- A value with a character that does not show, such as a line break or U+202E, stands in a command as its bytes in `$'...'`, the data directory too. A letter, a combining mark, a number, punctuation, a symbol and the plain space show as themselves, so `'Jürgen.png'` (u and U+0308, as macOS writes it) keeps its decomposed ü.
- `schema.step('person')`: a step to adx's own command `schema`, for a registered schema or a command. A name `schema` does not know is a `DECLARATION` error: at startup in an `after` for a code, else when a call writes the step.
- When nothing follows, `next` returns no step.
- `after(command, next)` in the `next` of the tool: steps after a command that lead to a command of another directory. `next` gets what the `next` of a command gets. A list of commands in place of one gives each the same steps, and `next` must fit every one of them.
- `after(code, next)` in the `next` of the tool: steps for every issue of a code that lead to a command of another directory, behind the steps the issue names itself. `next` gets nothing and answers steps to commands; adx checks them at startup. A list of codes in place of one gives each the same steps; a list mixes no code with a command. Several `after` for one code follow in the order of `next`.
- An `after` does nothing until the tool lists it in `next`: a tool that makes one and does not list it answers a `DECLARATION` error on every call.
- `.carry('kind')` on a step: adx takes that field from the refused call only when the target command would accept the value in a real call: it passes the schema, it stands in the list of the field's source, and with `existing` the name does not exist yet. adx checks the carried values together, as one call, in the order of the fields; a value that waits for another field is checked once that field is taken. A value that moves another out of its list stays out, and so does one with which the source of the listed field refuses a call it takes without the value. When adx cannot check that, the field stays out: a source that answers `requires`, or one that calls a remote. adx blocks every remote while it answers a refusal, so a refusal never sends a request.
- `.lists('name')` on a step: the step names the option without a value, so the call lists its values. Only for a field with a source in the `values` of the target command, so not for a global field, and not for a field the step gave a value. The field stays out of `requires`, and `.requires` and `.lists` of one field do not compile.

```ts
next: [after(whoami, () => [tickets.step()])],
```

```ts
after(frozen, () => [envs.step()]),
```

```ts
after(wrongKind, () => [show.step().carry('kind').lists('name')]),
```

```ts
next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
```

### Directories and files

- `root('home', envDir('HELLO_HOME'), { description: 'holds the friends' })`: the data directory. Without a second argument it lies in `~/.hello`, derived from the tool's name. `description` is required: `schema` shows it with the location of the root. A field may not have the name of a root.
- `envDir('NOTES_HOME', '~/notes')`: a location of its own. adx reads no `XDG_*` variable.
- `root('module', marker('go.mod'), { description })`: the nearest directory with this file. `cwd`: the working directory.
- `root('files', envDir('NOTES_FILES', '~'), { description, readOnly: true })`: a root adx stages no write into, for the files the person names. A write or update of one of its files is `DECLARATION`, an `outFile` of it `DECLARATION` at startup.
- `root('assets', new URL('../assets', import.meta.url), { description, readOnly: true })`: a directory at a fixed absolute path, as a file URL or as text, which only reads; no option, no location in `schema`, no seed in a test. A refusal of a file the tool names there, or of the directory, is action `bug`: the install is broken.
- `dir(root, { label: 'directory' })`, `inFile(root, { label: 'note' })`, `outFile(root, { label: 'note' })`: schemas for paths in a directory, relative, or absolute leading into the root and then named relative to it; outside, or a write at a link outside, is `PATH_OUTSIDE`. `label` is the word for the file in a message; adx knows the field. Every refusal of the file stands at its field.
- `inFile([here, files], { label: 'file' })` with `here = root('here', cwd, { description, readOnly: true })`: `dir` and `inFile` take a list of roots. A relative path counts from the first, `..` out of it only into a later one; an absolute path belongs to the first root its way leads into. `path` is relative to that root, and a step names the path from `/`. A path in none: `PATH_OUTSIDE`, named as typed. `outFile` takes one root.
- `inFile([here, files], { label: 'file', remote: web })` with a public `web`: a value that starts with a scheme and `//`, such as `https://`, is an address `web` reads, any other a file, `a:b.md` too. The handler gets `File | RemoteFile`, both read with `text(limit)` and `bytes(limit)`. adx checks every address by its text before the handler, beside the paths: a refused file and address of one call stand in one answer, each at its place, such as `notes.1`. A remote that is not public or that the tool does not list: `DECLARATION` at startup. A step names an address as typed.
- A path the caller chose that the system refuses, for a right, a directory or a read-only place: `PATH_REFUSED`, action `fix`. Any other system error, and every one at a file of the tool: `SYSTEM_REFUSED`, action `ask`. The message names the path relative to its root.
- `home.file('cvs/jane.json', { at: 'cv', label: 'CV' })`: a file of the tool's own. Every refusal of it stands at `at`, a field or a root, and its message names `label`: "The CV cvs/jane.json holds no JSON". `{ label: 'index' }` for a file no field names: without `at`, it stands at its root. Any other `at`, a typo or another root, is `DECLARATION` before the file is used.
- `home.list('friends', '.json', { label: 'friend' })`: every entry of a subdirectory whose name ends in the suffix, whatever it is. Reading one that is no regular file: `NOT_A_FILE`. A missing directory is an empty list (in a root at a fixed path a refusal with action `bug`), anything else at its place or on its way `NOT_A_DIRECTORY`.
- `File`: `path`, `typed`, `exists`, `text(limit)`, `bytes(limit)`, `json(limit, schema)`. `typed` is the path as the caller typed it, as the code wrote it for `home.file`, relative to the root for a listed or walked entry. `exists` is true for anything that stands there, a link or a directory too.
- `RemoteFile`: `url`, the URL as adx reads it, without its fragment, `typed`, as the caller typed it, `text(limit)`, `bytes(limit)`. Each read sends again; past the limit `INPUT_TOO_LARGE`, as for a file.
- `Dir`: `path`, `walk(suffix)`: every entry below it whose name ends in the suffix. It enters each directory, names everything else, a link too, and enters no link.
- adx follows no link below the directory of a root: a link, a file or a special file on the way of a path is `NOT_A_DIRECTORY`.

### The data directory

- Moving it: with the variable (`HELLO_HOME`) or with the option of the root (`--home`). The option wins and cannot be switched off.
- The tool called alone takes the option too. A group called alone, `schema` and `--version` answer the same in every directory, so they refuse it: `UNKNOWN_OPTION`, "leave it out".
- adx carries the directory into every command it names in `next` or in an issue, the tool called alone included, as soon as it is not the default one. A command to a group called alone names none, since the group refuses the option.
- A directory from the variable or the option must exist. An empty value, a relative path, a file or a missing directory: `ROOT_NOT_FOUND`, action `ask`; a directory the system refuses: `SYSTEM_REFUSED`. Both stand at the root. adx never falls back to the default.
- The default directory may be missing. A read command and a dry run create nothing. The first real write creates it.
- Modes: `0700` for directories, `0600` for files. A replaced file keeps its mode.
- `files.write(file, data, { mode: 0o644 })`: a mode of its own, which holds on a replace too.
- Every effect takes `--replace`. To a new name it passes. If the plan stages no `files.write`, it is refused.
- With `replace: false`, `schema` does not list the option, and the hint for an existing file is "pick another name".
- `changes`: `{ added, changed, removed, more }`. JSON paths, otherwise lines, at most 20 per list. `more` counts the rest. A plan may return its own `changes`.
- adx stores no secrets. A token comes from an environment variable, such as `bearer('TRACKER_TOKEN')`. It goes only over `https`, or over `http` to `localhost`, `127.0.0.1` or `[::1]`. Any other `http` URL of a remote with a token is refused before a request: a fixed URL or fallback in the tool as a `DECLARATION` error at startup, one from the variable with `URL_NOT_ALLOWED` at the call.

Rule of thumb: `add`, `create`, `save` use `files.write`. `edit`, `update`, `append` use `files.update`.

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

### Stored versions

- `stored('friend', 2, FriendV2)`: a kind of data with its version.
- `.migrate(1, FriendV1, old => ...)`: an older version and the step to the next one. Name several from the newest down.
- `stored: [Friend]` in the tool: required for every kind of data. A kind left out is refused where `file.json`, `Friend.parse` or `Friend.stringify` meets it during a call, as a `DECLARATION` bug. In `plan` nothing is written yet; in `apply` the plan's files are already written, and the state names them.
- `Friend.stringify(value)` writes `"version": 2` into the text. `Friend.parse(text)` and `file.json(limit, Friend)` read it. A file without the field is version 1.
- A read converts an older file in memory only. The next real write stores the new version.
- A newer version: `NEWER_VERSION`. A schema not met: `STORED_INVALID`. Both have action `ask`.
- The number counts the version of one kind of data, not the release of the tool. You raise it by hand when the stored fields change.
- It never goes down and is never given twice. Each kind of data has its own number, and `tool schema` shows it.
- On its first run the test kit writes a fingerprint of every schema, per number, into a file next to `package.json`. After that it compares. When the schema changes and the number does not, the test fails.

```ts
const Friend = stored('friend', 2, FriendV2).migrate(1, FriendV1, old => ({
  name: old.name,
  langs: [old.lang],
}));
```

### Servers

- `remote('tracker', { label: 'the tracker', url: envUrl(...), auth: bearer('TRACKER_TOKEN') })`. `label` is required: a message names the remote by it, "GET /tickets/7 of the tracker: ...".
- `timeout`, `bytes`: one try of a request in milliseconds, and the largest response, counted off the network and decoded. A whole number up to adx's 30,000 milliseconds and 16 MiB, which hold when left out; a higher one is `DECLARATION`. Off the network adx reads at most `bytes` and 16 KiB of head, framing included.
- Every request sends `user-agent: <name>/<version>` of the tool. A response in an encoding other than none, `identity`, gzip, deflate or br is `SERVER_REFUSED`.
- `remote('web', { label: 'the web', public: true, redirects: 5 })`: the open web, in place of `url`. `web.get(url, 'bytes' | 'text', { at: 'posting' })` reads the whole URL the field named, a top field of the command, else `DECLARATION`: https on port 443 at a public address, checked again at each of at most `redirects` redirects, else `URL_NOT_ALLOWED` at the field. No `auth`, no `post`: neither compiles, nor anything on `Remote` alone. A message quotes a URL a redirect led on to.
- `envUrl('TRACKER_URL', fallback, ['staging.tracker.example.com'])`: the variable may name only the host of the fallback or a listed one, else `URL_NOT_ALLOWED`. No proxy of the environment is used. Under the test kit a mock receives the token `adx-kit-token`, never the one of the variable.
- `api.get(path, schema, { query, on })`: reads. Every response passes its schema.
- `on: { 404: undefined }`: on this status `get` answers the value, here `undefined`. Any other status works too, such as a 409.
- `api.post(path, body)`: builds a request (also `put`, `patch`, `delete`). Only `act.send` sends it.
- A path is an array of parts: `['projects', project, 'tickets']`.
- adx tries a read again up to 3 times, with a growing pause, on a network error, a 429 or a 503.
- adx never tries a send again. The agent gets action `retry` and the `verify` step.
- A refused request, also a 2xx adx cannot read, says the status or the error, the seconds, then the server's response in quotes: its last 20 lines, at most 2,000 characters, the token struck out as `***` as it is written. The response never stands in the hint.
- The token stands in an environment variable. `schema` names the variable, never its value. A missing variable: `ENV_MISSING`, action `ask`.

```ts
const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
```

### Programs

- `program('soffice', { label: 'LibreOffice', paths: [...], timeout: 120_000, bytes: 20_000_000, codes: { missing, failed, timeout } })`: a program the tool runs, listed in `tool({ programs })`. Every part is required, else `DECLARATION` at startup.
- `paths`: absolute places, in order. The first that is a file the system can run is the program. adx looks nowhere else, not in `PATH`; a bare name is `DECLARATION`.
- `timeout`, `bytes`: the longest run in milliseconds, after which adx stops the program with every child in its process group and the run ends, and the largest file adx reads back. Whole numbers from 1 on.
- `codes: { missing, failed, timeout }`: three codes of the tool. adx raises them when the program lies at none of its paths, when it ends with an error, a signal, no file or a larger one, and when adx stops it. adx builds the message: "LibreOffice ended with exit code 1 after 0.4 seconds and said '...'", stderr first, its last 20 lines.
- `soffice.run({ at, args, inputs, target, env })`: runs the program in a fresh directory and answers the bytes of `target`. Every part is required. `at` is a top field of the command, where every refusal of the run stands.
- `inputs`: bytes, which adx writes, or a directory, which adx links in: `assets.dir('fonts')` of a root that only reads, or `soffice.dir('../Resources/fonts')` beside the program. A directory of a root that takes writes does not compile.
- `env`: the only variables the program gets, not even `PATH`.
- `runDir('profile')`, `runDir()`: a place inside the directory of the run, and the directory. A part of an argument or of a value of `env`, written `['file://', runDir('profile')]`; adx joins the parts and writes the path itself. The value holds nothing a handler can read.
- A place (`target`, a key of `inputs`, `runDir(...)`) is a relative path of names: no `.`, `..`, empty part or NUL. A literal that is none does not compile; any other text is `DECLARATION` at the run. No key of `inputs` lies below another (`a` and `a/b`), in any order.
- Pass a place as a part, not as text: adx strikes every text of `env` out of a message, and `'.'` would strike every dot.
- adx makes the directory only at a path of letters, digits, `.`, `_`, `~`, `-` and `/`, so it needs no escape in a URL; any other temp directory is `SYSTEM_REFUSED`, action `ask`.
- The directory is removed on every way out, an interrupt included, whatever modes the program set in it. A tool that listens for the signal itself hears it once and goes on; any other gets it again and ends. `run` is for a program that leaves nothing behind outside its directory, so it starts on a dry run too. It is no sandbox.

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

### A tool in directories

- adx assumes no layout. One file works, and so does a cut by feature.
- `bin/`: the entry that calls `main()`. `cli/`: the tool with its table. One directory per feature. `core/`: what features share, such as the remote and `global(...)`.
- A feature imports only from `core/` and from itself, and only `cli/` puts features together. That is the tool's rule, not adx's.
- A schema that one command reads stands in the command. One that several read gets a name, in the feature, such as `ticket.schema.ts`.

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

### Schemas from adx

- `id()`: a name of letters, digits, `-` and `_`.
- `multiline()`: text with line breaks. `z.string()` is one visible line.
- `paged(all, page)`: cuts one page out of an array.

### Tests

```ts
test('tracker keeps the agent rules', t => conformance(t, tracker, samples));

test('the program keeps them too', t => conformance(t, ['node', 'bin/tracker.ts'], samples));
```

- `conformance`: checks every command against the 15 built-in rules, in-process or as a real program.
- `mock(api, routes)`, `reply(503)`: a server for the test, as a table of routes. `reply(302, undefined, { location })` leads on; header names count in any case. A mock of a public remote names the whole URL: `'GET https://jobs.example.com/1': 'text'`.
- `mock(soffice, { 'cv.pdf': PDF })`: a program for the test, as the files it leaves. adx plays the program: directory, `inputs`, the files in place of the start, `target` back. A file a mock leaves is a place like a key of `inputs`. `exit(1, 'no such file')` (a code from 0 to 255), `'missing'`, `'timeout'`: the three ways a run fails. Under the kit only a mock runs; a program without one is a `DECLARATION` bug and "not probed". A mock reaches a tool run as a program too.
- `samples`: `env`, `mocks`, `seed`, `skillFile`. What only you know. `seed: { home: 'tests/seed/home' }`: one directory per root, by its name; a root without one starts empty, another name is refused at the start, and in the samples of a tool does not compile.
- `tickets.invoke(input, samples)`: one command without argv, with typed input; of the samples it takes `env`, `mocks` and `seed`. An option of adx is a field of the input: `dryRun`, `replace`, `fields`, `cursor`, each where the command takes the option. The setup of the tool is checked first.
- `run(tool, argv, options)`: one whole call in the process of the test. Answers `{ exitCode, stdout, stderr }`. Options: the samples, `cwd`, `stdin` (a text or `null`), `tty` (text with `true`, JSON with `false`), `programs` (the declared programs that really run).
- The test kit splits every named command (in `next` or in an issue) with `unbash` and checks that adx knows it.
- If the tool names a `skill`, the test names the repository's `SKILL.md` in `samples.skillFile`. The test kit copies it into a scratch home at `.claude/skills/<name>/SKILL.md`, finds it there by its name, and checks that it exists and has a frontmatter with `name` and `description`. It reads nothing more. Without `skillFile` the check fails.
- An effect that lists `--replace` and never stages a `files.write` fails: add `replace: false`.
- A `read` or a list that answers a field beside the one `--fields` names, or whose `--fields` alone lists no fields, fails.
- `adxcheck report` and `adxcheck run`: the same check as a command, one line per rule. Options: `--env NAME=value`, `--seed ROOT=directory`, `--skill-file <path>`, then `--` and the command line of the tool. Under the kit a request through an adx remote goes only to a mock the kit started, never to another URL, loopback included; a call that makes one is "not probed". Without a skill the report says "none named", not "met". A rule not met is `RULE_NOT_MET`, action `fix`.
- `adxcheck(args, options)`: one call of the command `adxcheck` in the process of the test. Answers `{ exitCode, stdout, stderr }`. Options: `tty` (text with `true`, JSON with `false`).

> [!WARNING]
> Only requests through an adx remote, and the programs a tool declares, are closed. A handler that calls `fetch` itself, or a program not built on adx, reaches the network; a handler that starts a program itself starts the real one.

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
```

## On the command line

The tool alone:

```console
$ hello | jq -c '.result | {name, skill}, .next[0].command'
{"name":"hello","skill":null}
"hello schema"
```

The schema:

```console
$ hello schema greet | jq -c '.result.input.required'
["name"]
$ hello schema | jq -c '.result.actions.ask'
{"exitCode":1,"description":"only the person can solve it: stop and ask"}
```

An option without a value lists its values:

```console
$ hello greet --style
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  option  style
  values  casual, formal
```

The input as JSON, as options, or mixed:

```console
$ hello greet --input '{"name":"Ada","lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
$ hello greet --name Ada --input '{"lang":"de"}' | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hallo, Ada!"},"issues":[],"next":[]}
$ hello greet --name Ada --input '{"name":"Bob"}' | jq -r '.issues[0].code'
REPEATED_OPTION
```

Terminal and pipe:

```console
$ hello greet --name Ada
ok      true
code    OK
action  none
state   Nothing was changed.

result:
  greeting  Hello, Ada!
$ hello greet --name Ada | cat
{"ok":true,"code":"OK","action":"none","state":"Nothing was changed.","result":{"greeting":"Hello, Ada!"},"issues":[],"next":[]}
```

A refusal at a terminal:

```console
$ hello greet --nmae Ada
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
```

Fields and pages of a list:

```console
$ hello languages --fields code,formal | jq -c '.result.items[0]'
{"code":"ar","formal":"As-salamu alaykum"}
$ hello languages --cursor 10 | jq -c '.next[0].command'
"hello languages --cursor 20"
```

A dry run:

```console
$ hello friends add --name ada --lang de --dry-run | jq -c '.code'
"PLANNED"
$ hello friends add --name ada --lang de --dry-run | jq -r '.next[0].command'
hello friends add --name ada --lang de
```

Replacing:

```console
$ hello friends add --name ada --lang en | jq -r '.issues[0].hint'
add --replace to replace friends/ada.json
$ hello friends add --name ada --lang en | jq -r '.issues[0].next[0].command'
hello friends add --name ada --lang en --replace --dry-run
$ hello friends add --name ada --lang en --replace --dry-run | jq -c '.result.changes'
{"added":[],"changed":["lang"],"removed":[],"more":0}
```

The data directory:

```console
$ hello friends add --name bob --lang en --home /tmp/h | jq -r '.next[0].command'
hello greet --lang en --home /tmp/h
$ HELLO_HOME= hello friends add --name | jq -r '.issues[0].code'
ROOT_NOT_FOUND
```

A source that needs two fields:

```console
$ tracker ticket schedule --milestone | jq -c '.issues[] | {code, path, command: .next[0].command}'
{"code":"MISSING_VALUE","path":"project","command":"tracker ticket schedule --project"}
{"code":"MISSING_VALUE","path":"team","command":null}
```

The second issue has no command: the teams need the project first. Its hint says so.

An answer:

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

A refusal:

```json
{
  "ok": false,
  "code": "REFUSED",
  "action": "fix",
  "state": "Nothing was changed.",
  "result": null,
  "issues": [
    {
      "code": "UNKNOWN_OPTION",
      "path": "nmae",
      "message": "greet has no option --nmae (its value was Ada)",
      "hint": "Use an option the command lists",
      "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
    }
  ],
  "next": []
}
```

Every answer has these seven keys. A refusal has `result: null` and `next: []`; a success has `issues: []`.

What else adx gives every tool:

- `--output text` or `--output json`: forces the form.
- `--dry-run`: on every effect.
- `--replace`: on every effect, except with `replace: false` or `replace: 'always'`. Allows `files.write` to replace a file.
- `--fields`: on every list and on every `read`. An `output` that ends in `.transform()` on the whole value has no fields to cut; one that ends in a `.pipe()` into an object has the fields of that object.
- `--home`: on every command of a tool with such a root, and on the tool called alone.
- `--help` and `--version`. The help comes from the command table. There is no help text to write. `--help` answers the same JSON as `schema <command>`, and at a terminal a text for people. `--version` answers the result `{ "version": "0.1.0" }`.
- `hello friends` (a group alone): lists its commands.
- `read` and `list` refuse `--dry-run`, like any unknown option.

What a named command carries:

- the fields you gave the step;
- for a derived command, the fields of the call with the same name, a global one only when the call takes it too;
- the global fields that the call and the target both take, and the data directory when it is not the default one.

Exit codes and actions:

| Exit | Action  | Meaning                      |
| :--- | :------ | :--------------------------- |
| 0    | `none`  | success                      |
| 1    | `fix`   | the caller fixes the input   |
| 1    | `ask`   | only the person can solve it |
| 1    | `retry` | a later call may succeed     |
| 2    | `bug`   | the tool broke               |

## The 16 rules and adx's part

adx builds in 15 rules. Rule 6 is the author's.

1. Raw JSON input: `--input` fills the same schema as the options, also together with them.
2. Schema at run time: `tool schema` prints the schema adx checks with, and the actions, codes (adx's and the tool's), roots, remotes, programs, registered schemas and the version of each stored kind. `tool schema <command>` shows the answer as `answer`: a result a cut may reach stands there as `anyOf` of the whole object, whose `required` names the fields it always has, and the cut one. The kit checks every answer against it.
3. JSON when piped: only adx writes to stdout.
4. Input hardening: `id()`, `dir`, `inFile`, `outFile`, every path stays in its root.
5. Dry runs: `--dry-run` runs only `plan`. `act.send` exists only in `apply`. The real run answers the plan and what `apply` adds. Replacing needs `--replace`, or `replace: 'always'` on a command for derived files, and shows `changes`.
6. Agent skill: not built in. The author writes the skill. adx only checks that a named skill file exists and has a frontmatter.
7. Checks in layers: the arguments, the schema, the lists, the handler.
8. Errors with a hint: `code()` requires the hint, `.at()` the field and the message.
9. All or nothing: all files go through `write` and `update` in `plan`. adx writes them at the end.
10. Exit codes 0, 1, 2: adx sets them from the action of the code.
11. Plan before the file: `plan` is the answer of the dry run.
12. Hints that run: adx gives the issue a step in its `next` from the source of the field, for an issue at the field or at one item of it, or from an `after` of the tool for its code, and carries the data directory into it.
13. Options that list: every source in `values` also answers the empty option.
14. Next steps: `start`, `next`, `after`, steps only from commands, `requires` derived.
15. Nothing passes silently: adx checks every argument itself.
16. Context discipline: `fields`, `--fields`, `--cursor`, the step to the `detailOf` command, `output` on a `read`.

## How adx is built

- TypeScript with Zod. Field names are keys of the derived type. A typo does not compile.
- No CLI framework. adx reads argv with `util.parseArgs` (`strict: false`, `tokens: true`) and checks every token itself.
- An option followed by an option counts as given without a value. An unknown option is collected, and reading goes on.
- All mistakes of a call come back in one answer.
- Options and `--input` fill one object. A field given by both is refused (`REPEATED_OPTION`).
- A field `dueDate` is the option `--due-date`. A boolean field is an option of type `boolean`, without a value.
- A field takes no name of an option adx gives its command: `input`, `output` and `help` on every command, `cursor` on a list, `fields` on a list and on a `read`. `dry-run` and `replace`, options of an effect, are taken on every command too. A clash does not compile. `version` is free.
- Routing and help come from adx's own command table, which the `commands` of the tool fill.
- adx assumes no directory layout. A command is a value, and the table takes it from wherever it lies.
- The agent skill is not part of the toolkit. The tool never reads it, never embeds it and never prints it. It only names the skill, and the start answer and `schema` show the name.
- adx's codes and actions stand once, in adx. Every tool prints them with `tool schema`.
- No guide text and no free help text in the tool. The first steps come from the `next` of the start answer and from the hints of the refusals.
- `api` runs its retries on RxJS inside, and gives each request a timeout. The author sees none of it.
- adx handles every expected error inside, with `$try` and `trySync$` from `@honeyglass/utils/ts`. A handler writes no `try`. A bug is caught once, in `main()`: action `bug`, exit code 2.
- Node does not check types. The safety holds where `tsc --noEmit` runs: in the editor, before the commit and in CI.

## Known limits

- A stored file cannot be deleted through adx yet.
- Two calls that write the same file at the same moment are not coordinated. The later one wins.
- A handler that calls `node:fs` or `fetch` itself is outside the rules.
- A hard kill of the tool, or any signal other than SIGINT, SIGTERM and SIGHUP that ends it, such as SIGQUIT, leaves the directory of a live run, the program it started, and what that program keeps elsewhere. adx cannot shut a program in.
- A child that leaves the program's process group, such as a daemon, runs on after the run, and what it writes into the directory of the run while adx removes it keeps the directory: the run answers `SYSTEM_REFUSED`. A file flag such as `chflags uchg` keeps the directory of a run, and so does a directory the program locks deeper than the longest path the system takes. A tool that takes adx's listener for an interrupt away itself, such as with `removeAllListeners`, leaves on an interrupt what a hard kill leaves. A program that writes the directory's path in another form keeps it in a message.
- The skill is not checked against the tool.
- Two global inputs in one tool, or commands with and without one, read as `Index signature for type 'string' is missing in type 'Command<…>'`, and the compiler may point at a command of either.
- Two files that need each other while they load (`detailOf`, `keyOf`) break on the import order.
- A `verify` names a command of its own directory. A `next` can be moved to the tool with `after`, and the steps of an issue, in its `next`, too.
- An `after` in a file nothing imports is never made, so nothing reports it. An `after` for a code whose steps name no command belongs to no tool adx can tell and is not reported. The start of every tool in a process reads every `after` for a code that was made, so one that throws, answers no list or holds a step that `command.step()`, `schema.step()` or `step()` did not make refuses each tool of the process.
