---
description: "Look up the calls and options every tool gets, how adx reads a call, the commands it names, the answer, files, adx's own codes and errors you did not map."
---

# What every tool gets

**Calls**

- `tool`: name, version, what the tool does (`description`), the name of the skill or `null`, the commands, and the first steps.
- `tool <group>`: the commands of the group.
- `tool schema`: every command, the registered schemas, the options adx gives each kind of command, the four actions, every code with its action and hint, adx's own and then the tool's, the roots with what each holds, its default location, its variable and option, the remotes by name, the variables, the programs with their paths and limits, the stored kinds with their version, the limits a call meets, such as the size of the input from stdin, of the output and of a page, and the timeout of one try of a request, the tries and the pause between them.
- `tool schema <command>`: the input schema, the global fields the command takes, the options it takes, which fields have lists, the `listing` of a list with its key, the fields of its outline and its page size, the fields of a `read` with `output`, `replace: 'always'` of an effect that replaces a derived file, the example.
- `tool schema <name>`: one registered schema as JSON Schema.
- `tool <command> --help`: the same facts as text for people.
- `tool --version`: the version.

Routing and help come from adx's own command table, which the `commands` of your tool fill. There is no help text to write.

**Options**

- `--input '{...}'`, on every command: input as one object. `--input -` reads it from stdin.
- `--output text` or `--output json`, on every command: forces the form. Otherwise text at a terminal, JSON when piped.
- `--dry-run`, on every `effect`: runs `plan` only and answers `"applied": false`.
- `--replace`, on an `effect` without `replace: false` or `replace: 'always'`: allows `files.write` to replace an existing file.
- `--fields a,b`, on a `list` and on a `read` with `output`: the named fields, each whole. Alone, it lists the fields.
- `--page <cursor>`, on a `list`: the page the previous answer named.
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
- A field must not take the name of an option adx gives its command. `input`, `output` and `help` are taken on every command, `page` on a `list`, and `fields` on a `list` and on a `read` with `output`. So an `effect` may name a field `page`. `dry-run` and `replace` are options of an `effect` only, but their names are taken on every command too. `version` is free on every command, since `--version` belongs to the tool called alone. A clash does not compile: the compiler reports it at the command's `input`. A global field reaches every kind of command, so it takes none of these names.
- A field must not take the name of a root either, such as `home`. That is a `DECLARATION` error at startup. Rename the field, or the root.

**Commands adx names**

Every command in a step or in an issue is complete, so an agent can run it word for word:

- A step you write carries the fields you gave it. As the command of an issue, it also carries the fields it takes from the refused call with `.carry`. With `.lists` it names the option of one field without a value.
- A command adx derives carries the fields of the call that the named command has under the same name, a global field of it only when the call takes that global field too. Derived commands are the list of a field's values, the following page and the detail command of a list.
- Every named command carries the global fields that the call and the target both take, and the data directory when it is not the default one.
- Every value is quoted for the shell. A character shows as itself only when it is a letter, a combining mark, a number, a mark of punctuation, a symbol or the plain space, by its Unicode category, and no character Unicode marks as one to ignore, such as the Hangul fillers, which show as nothing. So a decomposed ü, the vowel signs of Devanagari and `½` stand as they are: `--file 'Jürgen.png'` (u and U+0308, as macOS writes it). A value with any other character, such as a line break, ESC, a zero-width space or U+202E, which turns the rest of a line around, stands in `$'...'` with that character's bytes: `--name $'bidi\342\200\256evil'`. The same holds for the data directory. bash, zsh and ksh read `$'...'`; not every shell does, dash among them.

**The answer**

```json
{
  "ok": true,
  "applied": true,
  "result": {},
  "next": [{ "description": "...", "command": "...", "requires": ["..."] }]
}
```

```json
{
  "ok": false,
  "action": "fix",
  "state": "Nothing was changed.",
  "issues": [{ "code": "...", "path": "...", "message": "...", "hint": "...", "command": "..." }]
}
```

`applied` appears only on commands that change something. The real run of an effect answers everything its dry run answered, plus what `apply` returned. A refusal holds issues only: `next` belongs to a success. The `path` of an issue is a field, or a place below it written with dots, such as `people.2.name`, or the name of a root. An issue from `.issue()` has no `path`, and `command` stands only where a command helps. Exit codes: 0 success, 1 a refusal with action `fix`, `ask` or `retry`, 2 action `bug`.

**Files**

- A new file gets mode `0600`, and a directory adx creates gets `0700`. A replaced or updated file keeps the mode it had, so a person who opened a file to a group keeps that choice. On Windows the modes are not applied.
- A file that others must read names its own mode, which then holds on a replace too:

```ts
return files.write(file, names, { mode: 0o644 });
```

- A `files.write` whose bytes equal the existing file writes nothing and answers `replaces: false` and `unchanged: true`. So does a `files.update` whose function answers the text the file holds.
- A write that writes nothing sets no mode either, also when its `mode` differs from the mode of the file.
- adx follows no link below the directory of a root. Each part of a path is taken as it stands: a directory on the way must be a directory, and a link, a file or a special file there is `NOT_A_DIRECTORY`, also a link that leads to a directory inside the root or nowhere. A link at the target of a `files.write` counts as a file that exists, also one that leads nowhere or out of the root: without `--replace` it is `ALREADY_EXISTS`, and with it the write replaces the link itself, never the file it leads to. A read and `files.update` refuse a link, a directory or a special file (a pipe, a socket, a device) with `NOT_A_FILE`. The directory of the root itself is found by its real place, so the root may be a link.
- `root.list(dir, suffix, { at, label })` names every entry of the directory whose name ends in the suffix, whatever it is: a file, a directory, a link, a special file. The read of one that is no regular file is refused with `NOT_A_FILE`, so a broken entry is never left out without a word. `at` and `label` are those of `root.file` for every entry: a list a field asks for, such as the profiles of `--profile`, says `{ at: 'profile', label: 'profile' }`, a list no field asks for `{ at: home, label: 'friend' }`. A missing directory is an empty list, except in a root at a fixed path, where it is refused, action `bug`; a file, a link or a special file at the place of the directory, or on its way, is `NOT_A_DIRECTORY` at the root, since no field names the directory of a list, and so is a system error of that directory. A refusal of the root itself stands at the root too, whatever used it, a file, a list or a path field, and at the start of a call: a directory of the root that is no directory, `NOT_A_DIRECTORY`, a directory the call cannot find, such as a marker found nowhere, `ROOT_NOT_FOUND` without a directory in its message, and a system error of the directory of the root or of the way to it, `SYSTEM_REFUSED`. Another value of a field cannot help there, so no list of a field attaches.
- A real run in which every file is unchanged still answers `applied: true`, because the files are in the wanted state afterwards. `unchanged` stands per file, and `applied` for the whole call.
- `files.write` and `files.update` answer `{ file, bytes, replaces }`. When the file replaces one, adx adds `changes`, here for `friends edit` of `proto/examples/update.ts`, with ada stored in German:

```console
$ hello friends edit --name ada --lang en --dry-run | jq -c '.result.changes'
{"added":[],"changed":["lang"],"removed":[],"more":0}
```

- When the old and the new content are both JSON, the lists hold JSON paths, such as `langs.0`. For other content, they hold the lines added and removed.
- A link that a write replaces holds no text adx reads, so it changes as a whole: its name stands in `changed`.
- Each list holds at most 20 entries. `more` counts what that cap left out.
- A plan that can say it in the tool's own words returns its own `changes`, and adx keeps that one:

```ts
plan: async ({ name, lang }, { files }) => {
  const written = await files.update(friendFile(name), LIMIT, old =>
    JSON.stringify({ ...JSON.parse(old), lang }),
  );
  const changes = { added: [], changed: ['language'], removed: [], more: 0 };
  return { ...written, changes };
},
```

**adx's own codes**

`tool schema` prints this list in every tool, each code with its action and hint, and after it every code the tool makes with `code()`, raised or not.

- `fix`: `UNKNOWN_COMMAND`, `OPTION_BEFORE_COMMAND`, `UNKNOWN_OPTION`, `UNEXPECTED_ARGUMENT`, `UNEXPECTED_VALUE`, `REPEATED_OPTION`, `MISSING_VALUE`, `MISSING_INPUT`, `INVALID_JSON`, `INPUT_TOO_LARGE`, `INVALID_INPUT`, `NOT_IN_LIST`, `PATH_OUTSIDE`, `FILE_NOT_FOUND`, `NOT_A_FILE`, `NOT_A_DIRECTORY`, `ALREADY_EXISTS`, `PATH_REFUSED`, `URL_NOT_ALLOWED`
- `ask`: `ROOT_NOT_FOUND`, `ENV_MISSING`, `SYSTEM_REFUSED`, `ACCESS_REFUSED`, `SERVER_REFUSED`, `NEWER_VERSION`, `STORED_INVALID`
- `retry`: `NETWORK_FAILED`, `SERVER_BUSY`
- `bug`: `DECLARATION`, `INTERNAL_ERROR`

`adxcheck` adds one code of its own: `RULE_NOT_MET`, action `fix`, for a rule that is not met.

`INVALID_INPUT` covers every problem with the shape of the input. Its `path` tells them apart. A handler raises it with `check`. `MISSING_VALUE` stands at a field whose option came without a value and has no list to print, and at every field a list needs first. `DECLARATION` means the tool's own setup is wrong in a way the compiler cannot see, such as an `id()` field without a source, an example that fails a `.regex()`, an `apply` without `verify`, or a step to a command that no tool lists. adx checks the setup at every start, so you see it on the first run. A step from `start`, `next`, `after` or an issue is made only while a call runs, so adx checks it when that call writes it.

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

Your own code can fail in a way you expect too: a status of a send, a file you read yourself, a parser that throws. Take such an error as a value, with `$try` for a promise and `trySync$` for a synchronous call that can throw. Both are imports from `@honeyglass/utils/ts`. Check the error on the next line, answer with `refuse`, and throw on what you did not expect. `ticket close` of the tracker expects a 409 while someone else works on the ticket, and refuses with its code `STILL_OPEN`:

```ts
const sent = await $try(act.send('the closed ticket', request, Ticket));
if (sent.error === null) return { ticket: sent.data };
// The server responds 409 while someone else works on the ticket. Any other error flies on.
if (status(sent.error) === 409) return refuse(stillOpen.issue(`${id} is still open`));
throw sent.error;
```

- Write no native `try` block and no `.catch`.
- Put no `$try` around a bug, such as a typo in your own code. Let it fly.
- adx catches a bug once, in `main()`, and answers `INTERNAL_ERROR`, action `bug`, with exit code 2.
