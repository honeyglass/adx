---
description: "Keep a tool's data in a directory that lasts between sessions: how to move it, how a command changes a file, and a token read from a variable, never stored."
example: "proto/examples/update.ts"
task: "Build a tool hello that keeps each friend as a JSON file named after it in the folder friends of its root home, and changes the language of the friend ada."
---

# The data directory

A tool stores data so that a later call finds it again. That can be the next command, a new session or the person. For an agent the data directory is often the only thing that lasts from one session to the next: it holds saved queries, templates or profiles.

Many tools need no data directory. A linter reads code and answers. A tool that only asks a server keeps its data on the server. Leave the data directory out when your tool stores nothing for later.

Here `hello` keeps each friend in a file of its data directory: `friends add` writes one, and `friends edit` changes one. The whole tool is `proto/examples/update.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { effect, envDir, existing, id, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LIMIT = 65_536; // no friend file of ours is larger than 64 KiB

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const friends = async () => (await friendNames()).map(name => ({ value: name }));

const Friend = z.object({
  name: id().describe("the friend's short name"),
  lang: z.string().describe("the friend's language code"),
});

const add = effect({
  description: 'remembers a friend',
  input: Friend,
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
});

const edit = effect({
  description: "changes a friend's language",
  input: Friend,
  example: { name: 'ada', lang: 'en' },
  values: { name: friends },
  replace: false,
  plan: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
});

export const hello = tool({
  name: 'hello',
  version: '0.2.0',
  description: 'greets people',
  roots: [home],
  commands: { friends: { add, edit } },
});

if (import.meta.main) await hello.main();
```

```console
$ hello friends add --name ada --lang de
file      friends/ada.json
bytes     26
replaces  false
applied   true
$ hello friends edit --name ada --lang eo
file      friends/ada.json
bytes     26
replaces  true
changes   {"added":[],"changed":["lang"],"removed":[],"more":0}
applied   true
```

## Where the directory lies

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

## Moving the directory

The directory can be moved in two ways: by the variable the root names, here `HELLO_HOME`, and by an option named after the root, here `--home`. Every command of the tool takes the option, and it cannot be switched off. If both are given, the option wins.

The tool called alone takes the option too, since its first steps read the directory. A group called alone, `schema` and `--version` answer the same in every directory, so the option changes nothing there. They refuse it with one issue, `UNKNOWN_OPTION`, whose message says to leave it out. The calls below run `proto/hello2.ts`, the whole `hello` of these pages, whose first steps read its friends; `/tmp/h` is an empty directory:

```console
$ hello --home /tmp/h | jq -r '.next[0].command'
hello friends add --home /tmp/h
$ hello friends --home /tmp/h | jq -c '.issues[0] | {code, command}'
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

## Changing a file with `files.update`

Some commands exist to change a file: an edit, an update, an append. They use `files.update`. It takes the file, a size limit for the read, and a function from the old text to the new one:

```ts
const friends = async () => (await friendNames()).map(name => ({ value: name }));
```

`friends edit` of `proto/examples/update.ts` takes the same input as `friends add`, so the schema now has a name:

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
  plan: ({ name, lang }, { files }) =>
    files.update(friendFile(name), LIMIT, old => JSON.stringify({ ...JSON.parse(old), lang })),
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

## A file the tool builds again

Some files are derived: the tool builds them again from what it stores, such as an export or a built document. Every call writes such a file anew. A `--replace` that every call needs is added without a thought, and then it guards nothing.

`friends export` writes the names of all friends into a file for others to read. It stands with `friends show` in `proto/examples/datadirectory.ts`, a `hello` with more commands. The command says `replace: 'always'`:

```ts
replace: 'always',
plan: async ({ file }, { files }) => {
  const names = (await friendNames()).join('\n');
  return files.write(file, names, { mode: 0o644 });
},
```

- Every `files.write` of the command replaces an existing file without `--replace`. The answer says so, as for every replace: `replaces: true`, and `changes`. A dry run answers the same, before the file is touched.
- The command is the only place that says it. `files.write` takes no option for it, and `schema` reads the same line.
- The command takes no `--replace`, as with `replace: false`.
- It covers every file the command writes. A command that writes a derived file and a kept file in one call cannot use it: cut it into two commands, or leave it behind `--replace`.
- It is for derived files only. Data that someone keeps, such as a friend, stays behind `--replace`.

The first export writes the file. After a new friend, the second replaces it with no `--replace`:

```console
$ hello friends export --file public/friends.txt | jq -c '.result | {file, replaces}'
{"file":"public/friends.txt","replaces":false}
$ hello friends add --name bob --lang en | jq -c '.applied'
true
$ hello friends export --file public/friends.txt | jq -c '.result | {file, replaces}'
{"file":"public/friends.txt","replaces":true}
$ hello schema friends export | jq -c '.result.replace'
"always"
```

`mode` is explained under [Files](reference.md).

## Reading a file

`home.file(...)` answers a `File`. It has `path`, `typed`, `exists`, `text(limit)`, `bytes(limit)` and `json(limit, schema)`. `typed` is the path as the caller typed it for a path field, so an answer can name it that way; as your code wrote it for `home.file(...)`; and relative to the root, as `path`, for an entry a list or a walk found. adx expands no `~`: a shell does, so `--from ~/q3.md` arrives as an absolute path, and `--from '~/q3.md'` names a directory `~`. Every read takes a limit and stops there, and `json` checks the content against the schema:

```ts
run: ({ name }) => friendFile(name).json(LIMIT, Friend),
```

`home.file(path, { at, label })` takes two words beside the path: `at`, the field of the call the file belongs to, and `label`, the word for the file in a sentence. `friendFile` says `{ at: 'name', label: 'friend' }`. Every refusal of the file stands at that field, and its message names the label: a file that holds no JSON is `STORED_INVALID` at `name`, "The friend friends/ada.json holds no JSON". So does a missing file, a system error and a file that exists. Both are required: a file without them does not compile, and is a `DECLARATION` error at the call. adx checks `at` before every use of the file, whether the use fails or not: it must be a top field of the command that runs, or the file's own root. A typo, another root or a root of no tool is a `DECLARATION` error.

A path stays inside its root, and a read follows no link: reading a link, a directory or a special file, such as a pipe, is refused with `NOT_A_FILE`. `exists` is true for anything that stands at the path, so a read after it meets such an entry with that refusal, never as a missing file. [Files](reference.md) in the reference has the rules for links.

## No secrets

adx stores no secrets. A tool reads a token from an environment variable it declares, such as `bearer('TRACKER_TOKEN')`. `schema` names the variable, never its value. A missing variable is a refusal with action `ask`: only the person can supply a token. A token goes only over `https`, or over `http` to the machine itself (`localhost`, `127.0.0.1`, `[::1]`). Any other `http` URL of a remote with a token is refused with `URL_NOT_ALLOWED` before a request leaves; one fixed in the tool is a `DECLARATION` error at startup. The URL a variable names, such as `TRACKER_URL`, must lie on the host of the fallback or on a host the tool lists as the third argument of `envUrl`, such as `envUrl('TRACKER_URL', 'https://tracker.example.com/api', ['staging.tracker.example.com'])`, with its port when it is not the default one. Any other host is refused with `URL_NOT_ALLOWED` before a request leaves, with a token or without, since an agent can set the variable per call. Under the test kit (`ADX_MOCKS_ONLY`) a request goes only to a mock on `127.0.0.1`, and carries the token `adx-kit-token`, never the one of the variable: a program cannot tell the kit from a caller who sets the same variables, so a secret never reaches a mock or anything posing as one. adx's requests never go through a proxy the environment names, such as `HTTP_PROXY` with `NODE_USE_ENV_PROXY`, so the token reaches only the host of the URL. adx has no keychain and no `login` command.

## What is not covered yet

adx cannot delete a stored file yet, and it does not coordinate two calls that write the same file at the same moment. [Known limits](limits.md) says what that means for a tool.

[Files](reference.md) in the reference has the details: file modes and the list of changes. [Stored data that changes its format](guides/stored-formats.md) shows how a newer tool reads older files.
