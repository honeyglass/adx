---
description: "Take files the caller names: one to write, one to read, one anywhere below the home directory or at an https address; a path that leaves the root is refused."
example: "proto/examples/paths.ts"
task: "Build a tool notes whose root home holds notes: one command writes a note to a file the caller names, another adds a line to the stored note ideas q3."
---

# Files the call names

`notes` keeps Markdown notes in a directory. Its root has a location of its own, `~/notes`. Here the caller names the file, so two more path schemas appear: `outFile(root, { label })` for a file to write, and `inFile(root, { label })` for a file to read, which must exist. `label` is the word for the file in a message, as for `home.file`; adx knows the field, so `at` is not asked. A path field without `label` does not compile, and is a `DECLARATION` error at startup.

Here `notes add` writes the note a path names, and `notes append` adds text to a note that exists. The whole tool is `proto/examples/paths.ts` in adx's repository; save it as `notes.ts`, and `notes` below stands for `node notes.ts`:

```ts
import { z } from 'zod';
import { effect, envDir, inFile, multiline, outFile, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });

type Note = { title: string; text: string };
const render = (note: Note) => `# ${note.title}\n\n${note.text}\n`;

const LIMIT = 1_048_576; // no note of ours is larger than 1 MiB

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

const add = effect({
  description: 'stores one note',
  input: NoteIn,
  example,
  plan: (note, { files }) => files.write(note.file, render(note)),
});

const append = effect({
  description: 'adds text to the end of a note',
  input: z.object({
    file: inFile(home, { label: 'note' }).describe('the note to add to'),
    text: multiline().describe('the text to add, Markdown'),
  }),
  example: { file: 'ideas/q3.md', text: '- ship gift cards' },
  replace: false,
  plan: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
});

export const notes = tool({
  name: 'notes',
  version: '0.2.0',
  description: 'keeps Markdown notes in a directory',
  roots: [home],
  commands: { add, append },
});

if (import.meta.main) await notes.main();
```

```console
$ notes add --file ideas/q3.md --title 'Q3 roadmap' --text='- ship saved carts'
file      ideas/q3.md
bytes     33
replaces  false
applied   true
```

The root:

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
  plan: (note, { files }) => files.write(note.file, render(note)),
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
  plan: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
});
```

```console
$ notes append --file ideas/q3.md --text='- ship gift cards' --dry-run | jq -c '.result.changes.added'
["- ship gift cards"]
```

`outFile`, `inFile` and `home.file(...)` answer one type, `File`. So any file handle can be read with a limit, and staged.

**A file the person names anywhere.** `notes take` stores a Markdown file the person names, wherever it lies below the home directory. It stands, with the other commands of this page, in `proto/notes.ts`, the whole `notes`. A second root holds such files, and `readOnly: true` says that notes only reads them. A third, `here`, is the working directory, so one field takes a path from there as the shell reads it:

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
  plan: async ({ from, file }, { files }) => files.write(file, await from.text(LIMIT)),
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

**A file or an address.** `remote: web` lets `from` take a page too, through the public remote `web` of [Reading the open web](remote-api.md). A value that starts with a scheme and `//`, such as `https://`, is an address; any other value is a file under the roots, as without `remote`, a name with a colon such as `a:b.md` too. The handler gets a `File` or a `RemoteFile`, and reads both alike, with `text(limit)` and `bytes(limit)`. A `RemoteFile` has `url`, the URL as adx reads it, without its fragment, and `typed`, as the caller typed it, and no `path` or `exists`: whether anything stands at a URL takes a request. `'path' in from` tells a `File`.

Before the handler runs, adx checks each address by its text, beside the paths of the files: a refused file and a refused address of one call stand in one answer, each at its place, such as `notes.1` for the second value of a list. A read sends through `web`, with its limits and redirects, every refusal at the same place, and each read sends again. A response past the limit of the read is `INPUT_TOO_LARGE`, as for a file; past the `bytes` of the remote, `SERVER_REFUSED`. Only a public remote compiles as `remote`, an object in a variable too; one that is not public, given where the types do not look, or one the tool does not list, is a `DECLARATION` error at startup. A step names an address as the caller typed it. Only the input of the call places a remote file at its field: one your handler parses itself is not read, a `DECLARATION` error. No message repeats a user or a password of a URL.

```console
$ notes take --from http://jobs.example.com/1 --file jobs/1.md | jq -c '.issues[0] | {code, path}'
{"code":"URL_NOT_ALLOWED","path":"from"}
```

**A directory the tool ships.** A root can lie at a fixed absolute path, such as the templates a package ships beside its code. A file URL names it from the file that declares the root, with no import of Node, and adx turns the URL into the path, as in `proto/examples/assets.ts`:

```ts
const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the templates the tool ships',
  readOnly: true,
});
```

Such a root only reads: without `readOnly: true` it does not compile. An absolute path as text works too; a path that is not absolute, or a URL that names no path, such as an `https` URL, is a `DECLARATION` error at startup. No call moves it, so it takes no option, and `schema` shows its `description` and no location, since its directory is wherever the tool is installed. A directory that is not there is `ROOT_NOT_FOUND` at the root, at its first use. Its files are the tool's own, so a refusal of one the tool names, by `assets.file` or `assets.list`, and of the directory itself, is action `bug`: the install is broken, and no call can fix it. A missing directory there is refused, never an empty list. A path field over such a root keeps its actions, since the caller typed the path. The test kit reads the real directory; a seed of it is refused with `INVALID_INPUT`, since the kit writes into no real directory.

**Several files.** Every file staged in one `plan` is written with the others, all or none. The command `add-indexed` stores the note and keeps an index, a file of the tool's own. No field names the index, so its `at` is the root, `{ at: home, label: 'index' }`: a refusal of it stands at `home`, as an issue at a root does, with the directory at the end of its message. The index is created by the first note and updated by the later ones, because `update` never creates a file. `indexWith` is your own function: it answers the index text with the line of the note.

```ts
plan: async (note, { files }) => {
  const index = home.file('index.md', { at: home, label: 'index' });
  return {
    note: files.write(note.file, render(note)),
    index: index.exists
      ? await files.update(index, LIMIT, old => indexWith(old, note))
      : files.write(index, indexWith('', note)),
  };
},
```

The table of `notes` lists both commands. `add` is a command, so it cannot be a group as well: the second command is one word, `add-indexed`. A key with a dash stands in quotes:

```ts
commands: { add, 'add-indexed': addIndexed, append, clip, show, take },
```

adx writes every file whole beside its place, then renames them one after another. A crash or a full disk never leaves half a note. Two renames are not one atomic step, so if a later rename fails, `state` names the files already moved. When the rename of `index.md` fails, `notes add-indexed --file ideas/q4.md --title Q4 --text='- tbd'` answers this `state`:

```text
Moved in: ideas/q4.md. Not moved: index.md. The temporary file was removed.
```

**A full disk.** The answer says what is left. On a full disk, `notes add --file ideas/q5.md --title Q5 --text='- tbd'` answers this `action`, `state` and code of its first issue:

```text
"ask"
"Nothing was changed. The temporary file was removed."
"SYSTEM_REFUSED"
```

The action is `ask`: a full disk is for the person to fix, not for the agent to retry. A missing right on the file the caller named is `PATH_REFUSED`, action `fix`, as above.
