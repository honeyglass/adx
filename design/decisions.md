# adx v2: decisions of the owner

The owner's decisions on the v2 API, in the order they were made (2026-11-20 to 2026-11-28).
They override every other file in this folder. Each decision reads on its own; where a later one
changes an earlier one, both say so.

## Made

1. **TypeScript with Zod.** Field references are keys of the inferred type.
2. **No CLI framework; argv through `util.parseArgs`** (strict: false, tokens: true). adx checks the
   tokens itself: an option followed by another option counts as given without a value, an unknown
   option is collected and reading goes on, all mistakes of a call come back in one answer.
   Routing and help come from adx's own command table.
3. **`unbash` in the test kit** (a dependency of adx, 84; since 84 also at run time, for every
   step a tool answers) splits every command a tool names in `next` or in a hint into shell
   words, and the kit checks that adx knows each call. That holds for the command of a `hint` (73)
   too. One whole call in the process of the test: 74.
4. **The agent skill is not part of the toolkit.** adx never reads, embeds or prints a skill.
5. **No `guide` or `help` text in the tool.** The first steps come from `next` in the start answer
   (rule 14, `hello.start(...)`; since 65 the property `start` of the tool) and from hints in
   refusals; care that is no step belongs in the skill. What the start answer holds, and that a
   tool adds no data to it: 72.
6. **RxJS under the hood of `api`** (a dependency of adx, 83). Retries, timeouts and cancelling several requests run on RxJS
   inside adx; the author never sees it. `api` stays its own thing rather than plain `fetch`: it checks
   every answer against a schema, maps a status to a kind, sends only through `act.send` in `apply`
   (so a dry run cannot send), and lets the test kit fake the server.
7. **`skill` is optional, a path** (since 82 a name). Without it there is no skill and nothing is checked. With it, the
   test kit checks that the file exists and that it is a skill: a frontmatter with `name` and
   `description`. The kit does not read the commands, options or codes in it; the tool explains
   itself, and an agent finds out the rest from it. Rule 6 keeps its basic form; its strong form
   ("a test keeps the manual in step") is left to the author's own test. See also 34.
8. **No rows for codes in the skill**, since the kit does not read the skill.
9. **Options and `--json` in one call**: both fill one object; a field given by both is refused
   (`REPEATED_OPTION`). An agent can then append JSON to a command the tool proposed, without
   rewriting it.
10. **Replacing a stored file**:
    - Whether a file is replaced is decided by the write alone, not by `fresh`. If the file exists,
      `files.write` refuses without `--replace`, with the hint "add --replace to overwrite <name>".
      With `--replace` it replaces, and the plan shows "replaces". The refusal already comes in
      `plan`, so also in a dry run. A derived file is replaced without the flag since 70. Since 81
      a write of the same bytes writes nothing and needs no flag.
    - `fresh` refuses nothing any more. It only lists the taken names when `--name` comes without
      a value (rule 13).
    - `files.put` is renamed `files.write`, since "put" sounds like HTTP.
    - `--replace` is not one of the 16 rules. It implements design.md's "A command that replaces
      stored data needs a flag"; the name `--replace` is adx's choice.
11. **`global` holds for every command, and one command can deviate** (its form changed by 64):
    - `tool({ global: { input } })` gives every command the option, such as `--project`. Since 64
      the input is declared with `global({ input })`, and the tool takes that value.
    - A command with `global: false` does not take it (such as `whoami`).
    - A command can make a global field optional: `global: { project: 'optional' }`.
    - `schema` shows per command whether it takes the option; adx carries the value only into
      steps to commands that have it.
    - No `tracker.with(...)`.
    - Type-checked in `proto/global.ts` (tsc 5.9.3, Zod 4.6.5): the default types `project` as
      `string`; with `global: false`, reading `project` in `run`, refusing at it, and passing it to
      `invoke` do not compile; with `'optional'`, `run` sees `string | undefined`; a typo such as
      `{ projekt: 'optional' }` does not compile. What `schema` shows and the carrying of the value
      into steps are runtime behaviour and not checked.
12. **`files.write` and `files.update`, both**:
    - adx supports both. Whether and how a tool uses them is decided by its use case.
    - `files.write`: for commands that create something new. If the file exists, adx refuses
      (`ALREADY_EXISTS`, hint "add --replace to overwrite <name>"); with `--replace` it replaces.
      In a command that says `replace: 'always'` it replaces without it (70). When the file holds
      the same bytes, adx writes nothing and refuses nothing (81).
    - `files.update`: for commands whose purpose is to change (edit, update, append). No `--replace`.
      If the file is missing, adx refuses; `update` never creates anything silently. Its form: 29.
      A change that answers the text the file holds writes nothing (81).
    - With both, `plan` shows what changes, and a dry run writes nothing.
    - Models: docker context create/update, gh alias set --clobber, git config --append/--replace-all.
    - Rule of thumb for the later skill for building with adx: add/create/save → `write`,
      edit/update/append → `update`.
13. **The data folder moves by variable and by option** (changed by 28):
    - The data folder can be moved by a variable (`HELLO_HOME`) and by an option (`--home`);
      the option wins, as with kubectl and docker.
    - adx carries the folder into every command it names in `next` or in a hint as soon as it is
      not the default, whether the variable or the option set it.
    - Reason: in Claude Code a variable does not survive from one shell call to the next, so a `next`
      command followed word for word would otherwise land in the real data.
    - A missing folder is refused (`ROOT_NOT_FOUND`), never silently replaced; its kind: 32.
    - Every data folder can be moved with `--home`; there is no switch to turn the option off (28).
    - This lifts the earlier rule "no option can move a root".
14. **A source names every field that is surely missing** (its answer shape changed by 27, where
    a typo is reported by 68):
    - `needs` may name several fields: `needs('project', 'team')`. It does not have to; the author
      names what is surely missing at that point. Whether a second field is needed can depend on the
      value of the first (project "shop" has teams, "blog" has none); then the source names only
      `project` first.
    - The CLI refuses with all surely missing fields at once, one issue per field (rule 7: all errors
      in one answer); the shape of that refusal is 27.
    - `needs` names only fields the command has; `needs('tema')` does not compile. An option the
      command does not have stays `UNKNOWN_OPTION` (rule 15).
    - Reason: the building agent loses nothing (it can still name one field), and the using agent saves
      one call per field that is known from the start.
    - Models with two fields: gcloud (instances by project and zone), kubectl (containers by pod and
      namespace). These tools silently guess a default for a missing field; adx names it instead.
    - Type-checked in `proto/needs.ts`: `needs` with one and with two fields; `needs()` without a
      field does not compile; a typo `needs('project', 'tema')` does not compile. The typo's error
      stands at the `values` line that uses the source, not at the `needs` call, and it runs four
      lines without a "Did you mean". Since 68 the examples type a named source with `Source`, and the
      error stands at the source.
15. **Two renames**:
    - `text()` becomes `multiline()`: the schema for text with line breaks.
    - `.run(step)` on an issue becomes `.command(step)`: it attaches a command as a proposal.
      A command of another folder is attached at the tool, with `hint` (73).
    - Reason: each name names one thing. `text` was both a schema and the terminal form, `run` both
      the handler and this method. The renames change no behaviour.
    - Holds before the first release; afterwards it would break every author's code. More renames: 30.

The next four follow the pattern of `global: false` (11): adx has a default, and the author changes
it where needed.

16. **Where `--replace` stands**:
    - Every effect takes `--replace`; `replace: false` switches it off, and `schema` then does not list it.
    - If such a command still writes over an existing file, adx's hint is "pick another name", never
      "add --replace".
    - Since 70 `replace` takes a second value, `'always'`, for a command that writes a derived file.
17. **File modes**:
    - Default `0600` for files and `0700` for folders; a replaced file keeps its mode.
    - `files.write(file, data, { mode: 0o644 })` deviates.
18. **Location**:
    - `envDir('TRACKER_HOME')` derives `~/.tracker` from the tool's name; a second argument sets a
      location of its own. No XDG helper.
19. **Changes on replace**:
    - adx computes `changes` (JSON paths, else lines, at most 20 per list); `plan` may return its own
      `changes`.
20. **Two writers at once: deferred**:
    - Decided to build later, as TODO #12 in honeyglass/skills/TODO.md (area adx, after #8).
    - Its basis: `concurrency.md` and the prototype in `adx-write/` beside it. The recommendation
      there: a short kernel lock per root around the check and the rename only, a SHA-256 check against
      the state of `plan` (`CHANGED_SINCE_PLAN`, kind retry), `files.update(file, limit, old => next)`
      computed again under the lock, several files all or nothing with a journal.
    - When built, a fresh Fable subagent (high) reviews it, given `concurrency.md` and the prototype only.
21. **A format number in every stored file**:
    - The number counts the format of one kind of stored data, not the release of the tool. The author
      declares it next to the schema and raises it by hand, only when the stored fields change:
      `stored('friend', 2, FriendV2).from(1, FriendV1, old => ...)`. It never goes down and is never
      given twice; a beta that changes the fields takes the next number too.
    - adx writes `"version": N` into every file of that kind and reads it back. A file without the field
      is format 1. A read converts an older file in memory only; the next real write stores the new format.
    - A file of a newer format is refused (`NEWER_VERSION`, kind ask), a file that fails its schema too
      (`STORED_INVALID`, kind ask); adx never guesses.
    - Each kind of data has its own number, so a change to `template` leaves `friend` files untouched.
      `tool schema` shows the number each kind is written in.
    - The test kit keeps a checked-in fingerprint of every stored schema per number. When a schema
      changes and its number does not, the test fails: "friend: the schema changed, but its version is
      still 2. Raise it to 3 and add .from(2, ...) for the old files."
    - Models: gh (`version` in config.yml, with migrations), kubectl (`apiVersion`), git
      (`repositoryformatversion`).
22. **adx stores no secrets**:
    - A tool reads a token from an environment variable it declares, such as `bearer('TRACKER_TOKEN')`.
    - `schema` names the variable, never its value. A missing variable is a refusal of kind ask.
    - No keychain and no `login` command in adx; files in a root are `0600` anyway (17).
    - A token goes only over `https`, or over `http` to a loopback host (`localhost`, `127.0.0.1`,
      `::1`). A remote with a token at any other `http` address is refused before any request is
      sent (the person, 2026-11-25).
    - adx's requests never go through a proxy named in the environment (`HTTP_PROXY`,
      `NODE_USE_ENV_PROXY` and the like), so the token reaches only the host the address names
      (the person, 2026-11-25, after the audit).

The next twelve answer the questions of
[`review-final.md`](https://github.com/honeyglass/adx/blob/4e5509e/design/review-final.md) (2026-11-21).

23. **Deleting a file comes later** (question 1 of
    [review-final.md](https://github.com/honeyglass/adx/blob/4e5509e/design/review-final.md), answer B):
    `files.remove` is not in v2. The guide names the gap under "Known limits".
24. **The real run answers the plan plus `apply`** (question 2, answer A): the real run answers
    `{ ...planned, ...applied }`, everything the dry run answered plus what `apply` returns. The dry run
    and the real run have the same fields (rule 5).
25. **Files only in `plan`, sends only in `apply`** (question 3, answer A): `act.write` and `act.update`
    leave v2, so no refusal comes after a send. A tool that needs it later gets a design of its own.
26. **Rule 16 for `read`** (question 4, answer A): an optional `output` schema on `read` turns on
    `--fields`. The test kit fails when a `read` answers a long list or a large document without `output`.
27. **The refusal for missing fields** (question 5, answer A; changes the answer shape of 14): issues
    only, in the one error shape of design.md: one issue `MISSING_VALUE` per missing field, with `path`,
    `hint` and `command` (the command that lists the field's values). No `needs` and no `next` in this
    refusal; `next` belongs to a success. `needs('project', 'team')` in the code stays.
28. **No switch for `--home`** (question 6, answer C; changes 13): `option: false` goes. Every data
    folder can be moved with `--home`, and `next` always carries it. Reason: the switch protects
    nothing (an agent can set the variable just as well), and a name clash is solved by renaming the option.
29. **The form of `files.update`** (question 7, answer A): `files.update(file, limit, old => next)`.
    adx reads the file itself, with the limit, and calls the function. With the later lock (20) adx
    calls it again under the lock with the current content, and the API does not change. Until then a
    parallel change can still be lost.
30. **More renames before the first release** (question 8):
    - `Friend.text(value)` becomes `Friend.stringify(value)`; `text` would otherwise mean three things.
    - `listedBy(list)` becomes `keyOf(list)`, and `oneOf(list)` becomes `detailOf(list)`.
    - The type names `File`, `Request` and `Issue` stay. In the tracker example, its own schema is
      named `Ticket`.
31. **The command of the `ALREADY_EXISTS` refusal** (question 9, answer A): the call with
    `--replace --dry-run`, so the agent sees in `changes` what would be lost and can ask the person
    before it replaces. For later: the package's README.md, the skill for building with adx and an
    `llms.txt` (https://llmstxt.org/) explain this flow for agents.
32. **`ROOT_NOT_FOUND` stays `ask`** (question 10, answer A), also after a wrong `--home`: one code, one
    kind, the safe side.
33. **A refusal without a field** (question 11, answer A): a new `code.issue(message?)` for a refusal
    that concerns no field; it has no `path`. `.at(field)` still always requires a field. Since 69
    it also takes a path below a field, as a list that starts with the field.
34. **adx builds in 15 rules, not 16**: rule 6, the agent skill, is the author's; adx only checks that a
    named skill file exists and has a frontmatter (7). The cheat sheet and the guide say so.

The next eight settle what the docs had to interpret, and the `get` proposal (2026-11-21; the owner
confirmed each recommendation).

35. **The default folder may be missing.** A folder named by `--home` or the variable must exist
    (`ROOT_NOT_FOUND`, 32). The default folder, such as `~/.hello`, may be missing; the first real write
    creates it (modes: 17). A read and a dry run create nothing.
36. **The form of the skill path** (replaced by 82). A plain string, relative to the folder of the tool's `package.json`:
    `skill: 'SKILL.md'`. The start answer shows the absolute path, or `null` without a skill.
37. **Stored kinds register in the tool.** `tool({ stored: [Friend] })`. The test kit writes the
    fingerprint of each stored schema (21) into a file next to `package.json` on its first run; after
    that it only compares. At startup adx cannot see which kinds a handler reads or writes, so a kind left out
    of `stored` is refused at the call, as a `DECLARATION` bug, when `File.json`, `parse` or
    `stringify` meets it (the person, 2026-11-25).
38. **`files.update` on a missing file** is refused with `FILE_NOT_FOUND`, kind fix.
39. **`--replace` when nothing is replaced.** A write to a new name with `--replace` passes. An effect
    whose plan writes no file at all refuses `--replace`.
40. **The shape of `changes`** (19): `{ added, changed, removed, more }`. For JSON these are paths; for
    text, the lines added and removed. `more` counts what the cap of 20 per list left out.
41. **Retries in `api`** (6): a read is tried again up to 3 times, with a growing pause, on a network
    error, 429 or 503. A send is never tried again on its own; the agent gets kind retry.
42. **`find` folds into `get`.** REST is the model: `api.get(path, schema, { on: { 404: undefined } })`
    answers `T | undefined`; `query` moves into the options, and `on` maps any other status as well,
    such as a 409.

The next twenty confirm what the docs had to interpret after decisions 1 to 42 (2026-11-21; the
owner confirmed each recommendation, and the docs already show it).

43. **The tracker example says "ticket" throughout**: the schema `Ticket` and the commands `ticket list`,
    `ticket show`, `ticket create`, `ticket schedule`, the code `TICKET_NOT_FOUND`; "issue" means only
    the refusal item.
44. **A missing field whose own list needs another missing field**: its `MISSING_VALUE` issue has no
    `command`, and its hint names the field to give first, so adx never names a command that is refused.
45. **`Friend.parse(text)`** beside `Friend.stringify(value)`: the function form of `files.update` hands
    over the old text, and a stored kind reads it with `parse`.
46. **`files.update` answers a promise, `files.write` does not**, since adx has to read the file first.
47. **`--replace` with nothing to replace** (39): refused with `UNKNOWN_OPTION` when the plan stages no
    `files.write`, also when it stages only `files.update`.
48. **`more` in `changes`** is always there, `0` when nothing was left out.
49. **`.at(field)` without a message** uses the hint of its code as the message.
50. **`failed(state, cause)`** takes kind and code from the cause, as for every unmapped error.
51. **Field to option**: kebab case; a boolean is a switch without a value, and `false` goes through
    `--json` only; a field named like one of adx's options or like a root is a `DECLARATION` error.
    Since 71 four of the names are reserved only where the command has the option, and the type
    checker reports a clash.
52. **What a derived command carries**: the fields of the call that the named command has under the same
    name (so the list call reads `hello greet --name Ada --lang`). A step the author wrote carries only
    its own fields, plus the global fields and the data folder. Since 79 it also carries the fields
    of a refused call that it names with `.carry`, and it names the list call of a field itself,
    with `.lists`.
53. **A `mode` given to `files.write`** holds on a replace too. Since 81 a write that meets the
    same bytes writes nothing and sets no mode.
54. **The terminal form of a refusal**, as the quickstart shows it, stands as designed.
55. **The fingerprint file** (37) is named `adx.stored.json`.
56. **"A long list or a large document"** (26): more than 50 entries in an array, or more than 8 KiB of
    answer, in any probe of the test kit.
57. **`output` on `read`** also lets `schema` show the answer's fields; with no field named, the read
    still answers everything. `schema` also prints the shapes a tool registers (72).
58. **`on` is for `get` only for now**; on `act.send` it comes later and stands under "Known limits".
59. **`apply` returns an object**, by type, since adx merges it into the plan (24).
60. **The report line for a skill** is "none named" without one and "named" with one that passes the
    check; never "met".
61. **`needs` keeps both uses** (what a source returns, and a method of a step); no rename.
62. **The guide keeps its three use cases** (`tracker`, `lintkit`, `notes`) in full.

The next six change the form of a tool (2026-11-22). The rules of 1 to 62 stay; where one of the six
changes how an earlier decision is written, both say so.

63. **A command is a value, and the tool lists its commands**:
    - `read({...})`, `list({...})` and `effect({...})` are functions of adx. Each returns a command,
      and nothing registers itself.
    - `tool({ ..., commands: {...} })` takes the command table. A key is one word of the call, and a
      nested table is a group: `ticket: { list, show }` makes `tracker ticket list` and
      `tracker ticket show`. A group called alone lists its actions.
    - A command has no `name` of its own. The tool that lists it sets `name`, such as `ticket list`.
    - `tool()` returns the tool with `main()`. It has no `read`, `list` or `effect` any more, so the
      earlier decisions' `hello.read(...)` now reads `read(...)`.
    - Reasons: the order of the imports was the registration, and a module nobody imported was a
      command that silently did not exist; a tool cut into folders had to keep the tool where every
      feature could import it; and no place showed the commands of a tool at once.
    - A command and a group cannot share a word, since both are one key. The guide's `notes add` and
      `notes add indexed` become `add` and `add-indexed`.
    - Three facts adx checks at startup, each a `DECLARATION` error: a key is one word of letters,
      digits and `-`; a command stands in one tool, at one place; and a command that the step of a
      `hint`, `keyOf` or `detailOf` names stands in the table.
    - A step from `start`, `next`, `after` or `.command(step)` at an issue is made by a function
      while a call runs, so adx cannot see it at startup. adx checks it when the call writes the
      step: a command the table does not list is a `DECLARATION` bug of that call (narrowed after
      the final audit; running every such function at startup would need its input).
    - Type-checked in `proto/hello.ts` (the commands written inside the table) and in every other
      file of `proto/` (the commands as constants above it).
64. **`global({...})` declares the global input, and hands out the three kinds typed with it**
    (changes the form of 11; its rules stay):
    - `const project = global({ input, example, values })`. `project.read`, `project.list` and
      `project.effect` are the three kinds with the global fields typed into every handler, and the
      tool takes the same value: `tool({ global: project })`.
    - Reason: with 63 a command is made before the tool, and it must know the type of the global
      input without importing the tool.
    - A tool without global input takes `read`, `list` and `effect` from adx itself.
    - `global: false` and `global: { project: 'optional' }` at a command stay as 11 says.
    - `keyOf` and `detailOf` do not compile in `global({ values })` (added after the final audit).
      The list must exist before `global()`, so it is made without the global input, and such a
      command does not compile in the table of a tool that has one; a list the tool does not list
      is a `DECLARATION` error at startup (63). So the type refuses what could never run. A global
      field keeps every other source, such as a function.
    - Type-checked in `proto/global.ts`: a command made without the global input does not compile in
      the table of a tool that has one, and a command made for a global input does not compile in a
      tool without it.
65. **`start` is a property of the tool** (changes 5): `tool({ start: () => [list.step()] })`. It was a
    call after the commands, because a command came from the tool, so the tool could not name it in
    its own declaration (TS7022). With 63 the commands exist before the tool.
66. **adx presupposes no folder layout.** adx reads no folder name, no file name and no order of
    imports; the table takes values, wherever they come from. A tool in one file works, and so does a
    tool cut by feature, with `bin/` for the entry, `cli/` for the tool and its table, one folder per
    feature and `core/` for what features share, as the guide's `tracker` shows. An import rule
    between such folders is the tool's own; adx neither knows nor checks it.
67. **A `next` across folders stands at the tool, with `after(command, steps)`** (since 80 `after`
    also takes a list of commands):
    - A `next` whose steps stay in the command's own folder stands at the command, as before.
    - A step to a command of another folder stands where the tool is put together:
      `tool({ next: [after(whoami, () => [tickets.step()])] })`. So a feature folder imports only
      what features share and itself, with no exception; oriko keeps such steps in `cli/next.ts` for
      the same reason.
    - `after` gets what `next` gets: the answer of the real run, and the input. Like `next`, it runs
      only after a success, and never on a dry run.
    - Its steps follow the steps of the command's own `next`. Several entries for one command hold
      in the order of the list.
    - An `after` for a command the tool does not list is a `DECLARATION` error.
    - Not covered: the `look` of an effect stands in the handler, so it names a command of its own
      folder only. The guide names the gap under "Known limits". The command in an issue
      (`.command(step)`) was not covered either; since 73 it has `hint(code, step)` at the tool.
    - Type-checked in `proto/tracker/tests/types.ts`: a typo in the answer does not compile, and
      neither does a global field the command does not take.
68. **How the examples place schemas and sources** (changes where 14 reports a typo):
    - A schema that one command reads stands in that command. A schema that several commands read
      gets a name; in a tool cut by feature it lies in the feature, in a file such as
      `ticket.schema.ts`, or in `core/` when several features read it.
    - A source written in `values` gets its fields from the command. A source with a name is typed
      with adx's `Source`, such as `Source<{ project: string; team: string }>`. No example writes a
      type of its own for the fields a source reads.
    - With both, a typo in `needs` is reported at the source, not at the `values` line that uses it.
      Type-checked in `proto/needs.ts`.

The next six come from the analysis of oriko's move onto adx (2026-11-23; the owner chose answer A
for each). Where one changes an earlier decision, both say so.

69. **An issue can stand below a field: `.at` takes a path as a list** (changes 33; since 97 `.at` takes a root too):
    - `.at(['blocks', 'nobody'], message)` names a place below a field. The first part is a field
      of the input. Each further part is a key, as a string, or an index, as a number.
    - The flat form stays valid: `.at('blocks')` is the issue at the field itself.
    - The type checker allows only a path that starts with a field of the command.
      `.at(['blokcs', 'nobody'])` does not compile, in `check` and in `refuse`, as `.at('blokcs')`
      does not. An empty list does not compile either.
    - The answer writes the path with dots: `"path": "blocks.nobody"`, or `"people.2.name"` with an
      index. That is the form of the JSON paths in `changes` (40), and adx's own `SCHEMA` issues
      name a part of the input the same way.
    - adx fills `command` from the source of the first part, as it does for a flat path.
    - Reason: a field given through `--json` can hold a list or an object. An issue at the field
      alone does not say which part is wrong, and the agent has to search for it.
    - Type-checked in `proto/examples/parts.ts` and `proto/examples/parts.types.ts`.
70. **A derived file is replaced without `--replace`** (changes 10, 12 and 16):
    - A derived file is one the tool builds again from what it stores, such as a built document or
      an export. A command that writes such files says `replace: 'always'`, and every `files.write`
      of that command then replaces an existing file without `--replace`.
    - Data that someone keeps stays as 10 says: an existing file is refused without `--replace`. In
      oriko these are the CVs, the profiles and the photos.
    - The command is the only place that says it. `files.write` reads it from there and takes no
      option of its own, so nothing is written twice, and `schema`, which cannot see a call inside
      `plan`, reads the same declaration: `schema <command>` shows `"replace": "always"`. Such a
      command takes no `--replace`, as with `replace: false` (16).
    - The declaration covers every file the command writes. So a command that writes a derived file
      and a kept file in one call cannot use it: it would replace the kept file without a word.
      Such a command stays behind `--replace`, or it is cut into two commands. No command of
      `proto/`, of the guide or of oriko writes both kinds in one call.
    - `files.update` is not touched by it: it never needed `--replace` (12).
    - The answer reports the replace as every write does: `replaces: true`, and `changes` (19). The
      dry run answers the same, so an agent sees it before the file is touched.
    - Reason: a build writes its output on every call. A `--replace` that every call needs is added
      without a thought, and then it no longer guards the data that someone keeps.
    - For oriko's move, a deliberate change: `photo set` will need `--replace` when a photo is
      already there.
    - Type-checked in `proto/examples/datafolder.types.ts`: `files.write` takes no `replaces` option,
      and `replace` takes `false` or `'always'` and no other value.
71. **A field name is reserved only where the command has adx's option** (changes 51):
    - 51 refused a field named like any option of adx, on every command. For four of the names
      that now holds only on a command that has the option from adx itself:
      - `page`: on a `list`.
      - `fields`: on a `list`, and on a `read` with `output` (26).
      - `help`: on every command, since every command takes `--help`.
      - `version`: on no command, since `--version` belongs to the tool called alone.
    - So an `effect` may name a field `page`, as oriko's `block move` does.
    - `json`, `output`, `dry-run` and `replace` stay reserved on every command, and so does the
      name of a root, such as `home`.
    - The type checker reports a clash at the declaration: the `input` of the command does not
      compile. A global input reaches every kind of command, so it takes none of the names.
    - The name of a root stays a `DECLARATION` error at startup, since a command does not know the
      roots of its tool.
    - Type-checked in `proto/hello2.types.ts` and `proto/global.ts`.
72. **A tool registers shapes, and `schema` prints them** (see 5 for the start answer):
    - A shape is a schema that a caller writes and no command takes whole: a part of an input, or
      a file that someone edits by hand. `tool({ shapes: { person: Person } })` registers it under
      a name.
    - `tool schema` lists the names of the shapes beside the commands, and `tool schema person`
      prints the shape as JSON Schema. The whole input of a command needs no shape:
      `tool schema <command>` prints it already.
    - A `SCHEMA` issue names the shape. When the part of the input that fails lies inside a shape,
      the `command` of the issue is `tool schema person`, else `tool schema <command>`. adx knows
      the part by the schema value: the same value stands in `shapes` and in the input. Of two
      shapes on the path, the inner one counts.
    - Every tool registers its own shapes. adx brings none.
    - A key is one word, as in `commands` (63). A shape and a command cannot share a name. Both
      are `DECLARATION` errors. A shape may share its word with a group: `tool schema profile`
      prints the shape, and `tool schema profile set` the command.
    - No command and no group at the top of `commands` may be named `schema`, since adx's own
      `schema` takes the first word of a call and would hide it without a word; such a name is a
      `DECLARATION` error at startup (the person, 2026-11-25). Deeper, as in `tool profile
      schema`, nothing is hidden, and the name stays allowed.
    - The start answer stays what 5, 36 and 65 make it: the name, the version, what the tool does
      (`does`, which the text header needs too; the person, 2026-11-25), the name of the skill
      (82), the commands and the first steps. A tool adds no data of its own to it. Data comes
      from a command, such as a list.
    - For oriko's move, a deliberate change: its start answer loses `home`, `cvs` and `profiles`.
      `oriko cvs` and `oriko profiles` answer them.
    - Type-checked in `proto/examples/parts.ts` and `proto/examples/parts.types.ts`.
73. **A hint across folders stands at the tool, with `hint(code, step)`** (changes 67):
    - A command in an issue whose target lies in the handler's own folder stands at the issue, with
      `.command(step)`, as before (15).
    - A command of another folder stands where the tool is put together:
      `tool({ hints: [hint(noCv, () => init.step())] })`. adx adds the command to every issue of
      that code. So the import rule of a tool cut by feature holds with no exception, also for a
      code in `core/` that two features raise.
    - `hint` takes a code the tool declared with `code()`, and a function that answers one step to
      a command. A step from `tell` does not compile, since the `command` of an issue is a command.
    - The function gets nothing. So adx can call it at startup and check that the named command
      stands in the table of the tool. A command that does not, and a second hint for one code,
      are `DECLARATION` errors.
    - The step carries what a step the author wrote carries (52): its own fields, the global
      fields of the call and the data folder. Since 79 it also takes fields of the refused call,
      with `.carry`, and lists the values of a field, with `.lists`.
    - Three places can name the command of an issue. The `.command(step)` at the issue wins, then
      the hint of the tool, then the command adx derives from the source of the field.
    - Still not covered: the `look` of an effect stands in the handler and names a command of its
      own folder.
    - Type-checked in `proto/ship/cli/hints.ts` and `proto/tracker/tests/types.ts`.
74. **The test kit runs one whole call in the process of the test, with `run`** (see 3; the form of `seed` changed by 104, fakes of programs: 106):
    - `run(tool, argv, options)` from `@honeyglass/adx/test` runs one call as the program would:
      `run(hello, ['greet', '--name', 'Ada'], { tty: true, seed })`. It goes from the arguments
      through the routing and the handler to the written answer and the exit code.
    - It answers `{ exit, out, err }`: the exit code, and what the call wrote to stdout and to
      stderr.
    - The options are the samples of `conformance` (`env`, `fakes`, `seed`) and the three things a
      call gets from its surroundings:
      - `cwd`: the working directory. Without it, a fresh scratch folder.
      - `stdin`: the text the call reads, or `null` when nothing is piped in. The default is `null`.
      - `tty`: whether stdout is a terminal. `true` answers text, `false` JSON. The default is
        `false`.
    - The data folder is a fresh scratch folder with the seed copied in, as for every probe.
    - `invoke` stays for one command with typed input and no arguments. `run` is for what only a
      whole call shows: the text form, input through stdin, a group called alone, the exit code.
    - `run` does not replace a test of the real program. `conformance` with a command line stays,
      and so does a tool's own test over the real process, such as oriko's golden file.
    - Reason: a call in the same process starts no program, so a tool can test many calls, and the
      test can fake the server and seed the data folder.
    - Type-checked in `proto/examples/hello.test.ts` and `proto/ship/tests/ship.test.ts`.
75. **A tool gets adx from GitHub, and names `@honeyglass/utils` itself:**
    - A tool names adx in its `package.json` as `"github:honeyglass/adx#<full sha>"`, the same way
      as `@honeyglass/utils`. adx keeps its built `dist/` in the repository, so the install runs no
      build step.
    - adx names `@honeyglass/utils` twice, both with the full 40-character sha: as a
      `peerDependency`, for the tools that use adx, and as a `devDependency`, for its own tests and
      build.
    - zod is, like `@honeyglass/utils`, a `peerDependency` and a `devDependency` of adx. Reason:
      `dist/` imports zod at its run, and the tool and adx then use the same zod (2026-11-23, during
      the build).
    - A tool that uses adx names adx and `@honeyglass/utils` directly in its `package.json`.
    - The tool's `pnpm-workspace.yaml` sets `autoInstallPeers: false` and
      `strictPeerDependencies: true`. A tool that names only adx then stops at the install with
      `ERR_PNPM_PEER_DEP_ISSUES`, "missing peer @honeyglass/utils".
    - adx makes no check of its own at run time that `@honeyglass/utils` is there: `dist/` imports
      it statically, so Node would fail before any code of adx runs, and the install already stops
      first (the person, 2026-11-25).
    - Reason: `blockExoticSubdeps` lets a git dependency stand only directly in a `package.json`. A
      `dependency` of adx on utils fails the install with `ERR_PNPM_EXOTIC_SUBDEP`, even when the
      tool names utils itself. A `peerDependency` is resolved from the tool's own direct one.
    - Reason for the two settings: with `autoInstallPeers` on, its default, pnpm fetches a missing
      peer from GitHub without a word and so goes around `blockExoticSubdeps`. Every repository
      closes that on its own, not only the tools that use adx.
    - Measured on 2026-11-23 with pnpm 12.9.0 and oriko's `pnpm-workspace.yaml`, with
      `honeyglass/actions` and a test package in place of adx.
76. **adx catches every expected error inside, and a bug once, in `main()`** (see 6, 41, 50
    and 75):
    - The code of adx, of [`proto/oriko`](https://github.com/honeyglass/adx/tree/4e5509e/proto/oriko) and of oriko follows the owner's coding rules in
      `~/.claude/rules`, above all `errors.md` and `ecmascript/try-catch.md`.
    - adx handles every expected error inside itself, so an author writes no `try`: with `$try`
      for a promise, and with `trySync$` for a synchronous call that can throw. Both come from
      `@honeyglass/utils/ts`, as `RefusalError` does (75).
    - The places:
      - `api.get`, `api.post` and the other methods of a remote: the network, the status and the
        JSON of the answer (6, 41).
      - `files.update`: reading the file (29, 38).
      - The writing after `plan`: the folder, the lock (20) and the rename.
      - The raw JSON input from `--json` or from stdin (9).
    - At each place adx takes the raw error where it starts and answers with its own refusal:
      one of adx's codes, its kind, the `state`, and the raw error whole as `cause`. Which error
      gets which code and kind is not decided here: the guide lists it under "Errors you did not
      map", and 41 says what is tried again.
    - A bug, such as one in a handler of oriko, is not caught below. No `$try` of adx catches a
      bug of a handler, so a programming error flies on. The one `$try` around the handler stage
      answers only adx's own refusals, whose hints and carry need the call's input, and throws
      every other error on at the next line (the person, 2026-11-25).
    - `main()` is the outermost function. It catches once, with one `$try` around its whole body.
      A refusal that reaches it is answered by its kind. A `RefusalError` of `@honeyglass/utils`
      that is not adx's own keeps its kind, and gets the code `UNKNOWN_ERROR` with its reason as
      the message and its next as the hint (the person, 2026-11-25). Any other error is a bug: adx answers
      `UNKNOWN_ERROR`, kind `bug`, with exit code 2 (rule 10), in the one error shape (27).
    - What that means for an author: a handler writes no `try` for anything that goes through
      adx. Where its own code can fail in an expected way, such as a file it reads itself or the
      status of a send it expects, it takes the error with `$try` or `trySync$`, checks it on the
      next line, and answers with `refuse(...)` or throws `failed(state, error)` (50). It writes
      no native `try` and no `.catch`. An error it did not expect it throws on.
    - Type-checked in `proto/tracker/tickets/close.ts`, [`proto/oriko/read/sources.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/read/sources.ts) and
      [`proto/oriko/classic/images.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/classic/images.ts). No file of `proto/` holds a native `try`.

The next five settle five points that did not fit when oriko was written on adx (2026-11-23).
[`proto/oriko/README.md`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/README.md) listed them under "What does not fit yet". Where one changes an earlier
decision, both say so.

77. **A step can lead to adx's own `schema` command, with `schema.step(name)`** (see 63 and 72):
    - adx exports `schema`. `schema.step('person')` is a step to the call `tool schema person`.
    - The name is what `schema` takes after its own word: a shape of the tool's `shapes`, or a
      command by its words, such as `profile set`. Where a shape and a group share a word, the
      name means the shape, as in 72.
    - The step is a `Step`. So it stands wherever a step stands, such as in `next`, in `after`, in
      `start` and in `.command(step)` at an issue.
    - adx checks that `schema` knows the name. A name it does not know is a `DECLARATION` error,
      as a step to a command the tool does not list is (63). In a `hint` adx checks it at startup;
      in `start`, `next`, `after` or at an issue, when the call writes the step (narrowed after the
      final audit, see 63). So a typo is an error, not a text in an answer that no call fits.
    - Reason: a step came from a command value only, and `schema` is adx's own command, so no tool
      has a value for it. A tool could not name the call that shows what the agent writes next.
    - Use case, oriko: after a posting was read, the agent writes a profile. So `read` answers
      `oriko schema profile` before `oriko profile set`, and `profiles` answers it when no profile
      is stored. After an old CV was read, `read` answers `oriko schema init` after `oriko init`.
      These steps were left out of [`proto/oriko/cli/next.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/cli/next.ts) and now stand there.
    - Type-checked in `proto/examples/check.ts`, `proto/examples/check.types.ts` and
      [`proto/oriko/cli/next.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/cli/next.ts).
78. **A handler checks a part against a schema with `check`, and the issues are `SCHEMA`** (see 69
    and 72):
    - adx exports `check(shape, value, path)`. It checks the value against the shape and answers
      `{ data, issues }`: the checked value with `issues: null`, or `data: null` with one issue
      per problem, at least one. An optional fourth argument is `{ as: shape }`.
    - Every issue has the code `SCHEMA`, as the issues of adx's own check of the input have.
    - The path is a list as in 69: a field of the command first, then a key or an index per
      level. An issue stands at that path, plus the place inside the part:
      `check(Colleague, about, ['about'])` answers an issue at `about.team`.
    - When the shape stands in the tool's `shapes`, the `command` of every issue is
      `tool schema <name>`. adx finds the shape by identity: the same value stands in `shapes` and
      in the call of `check`, as in 72. Else the `command` is `tool schema <command>`, the schema
      of the command that runs.
    - With `{ as: shape }`, the issues name the schema command of that shape in place of the
      checked one: `check(ITEM[kind], value, ['value'], { as: Item })` checks against `ITEM[kind]`
      and answers `tool schema item`. adx finds the shape of `as` in `shapes` by identity, as it
      finds the checked shape without it. `as` changes the `command` only, never what is checked.
    - `as` is for a checked shape that stands in no `shapes`, such as the shape one kind takes,
      where a registered shape shows the caller all of them.
    - `check` refuses nothing itself. The handler reports the issues with `refuse(...issues)`.
      Issues of several checks, and issues of the tool's own codes, go into one `refuse(...)`, so
      one answer names them all (rule 7).
    - `refuse` takes only an issue at a field of its command (69), so a path that starts with
      another word does not compile there.
    - Reason: adx checks the input before the handler runs. A part whose shape depends on stored
      data says `unknown` in the schema of the input, and only the handler can check it. adx owns
      the code `SCHEMA`, so the handler had to answer a code of its own, with a hint that names
      the shapes by hand.
    - Use case, oriko: the kind of a stored block picks the shape of an item, of the fields
      `block update` sets and of a patch in a profile. `edit/apply.ts` and `profile/set.ts` check
      these parts with `check`, and oriko's own code `WRONG_SHAPE` goes. The shapes by kind stand
      in no `shapes`, so the check of an item says `{ as: Item }` and the check of a patch
      `{ as: Block }`. The issues name `oriko schema item` and `oriko schema block`, as oriko
      does today.
    - Type-checked in `proto/examples/check.ts`, `proto/examples/check.types.ts`,
      [`proto/oriko/edit/apply.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/edit/apply.ts) and [`proto/oriko/profile/set.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/profile/set.ts).
79. **A step takes fields of the refused call, with `.carry(...fields)`, and lists the values of
    a field, with `.lists(field)`** (changes 52 and 73; how carried values are checked changed by 101):
    - `CommandStep` gets `.carry(...fields)`. It takes fields of the target command only:
      `show.step().carry('cv')` compiles, and `show.step().carry('cvs')` does not.
    - It is for a step that is the command of an issue, above all in a `hint`, whose function
      gets nothing (73).
    - The principle: `.carry` takes a value only when the target command would accept it in a
      real call. When adx cannot check that, the value stays out.
    - When adx answers the refusal, it takes the value of the field of the same name from the
      refused call. It takes the value only when it passes the schema of the target command.
    - Where the field has a source in the target command, adx also checks the value against
      that source. A value outside the list stays out of the step.
    - Where that source is `fresh(...)`, a name that is already taken stays out: the target
      command would refuse it without `--replace`. A free name that passes the schema is taken
      over.
    - A source that answers `needs(...)` cannot list its values yet. adx cannot check the value
      then, so it stays out.
    - adx blocks every remote while it answers a refusal. When a source calls one in that time,
      no request goes out, and the value stays out of the step. Nothing has to be declared for
      that. A source that calls no remote, such as one that reads the data folder, runs as
      always. So a refusal never sends a request.
    - Otherwise the field stays out of the command: when the refused call has no field of that
      name, when the call did not give it, and when its value fails the schema of the target. A
      required field is then open, and adx derives `needs` from it as for every step.
    - The function of a `hint` still gets nothing, so adx still calls it at startup (73).
      `.carry` names the fields there, and their values come with each refusal.
    - `CommandStep` also gets `.lists(field)`. The step then names the option of that field
      without a value, so the call lists the values the field takes (rule 13):
      `show.step().lists('block')` is the call `tool show --block`.
    - `.lists` compiles only for a field of the target command that has a source in `values`.
      `show.step().lists('block')` compiles, since `show` names a source for `block`. A field
      without a source does not compile, and neither does a word that is no field.
    - The source stands in the `values` of the command itself. A global field whose source
      stands in `global({ values })` cannot be listed with `.lists`, since no tool needs it yet.
    - A field the step lists does not stand in its `needs`, also when it is required: the step
      lists the values, and the agent picks one.
    - A step that gives a field a value cannot also list it:
      `show.step({ block: 'x' }).lists('block')` does not compile.
    - `.needs(field)` and `.lists(field)` for the same field on one step do not compile, in
      either order: `show.step().needs('block').lists('block')` does not, and neither does
      `show.step().lists('block').needs('block')`.
    - Reason: the command that helps often needs to know what the refused call worked on. A hint
      without it names a command the agent has to complete itself. And the command that helps is
      often the list of one field's values. adx derives that call for a field with a source (52),
      and a step the author wrote could not name it.
    - Use case, oriko: `UNKNOWN_BLOCK` lies in `core/`, and the edits, `profile set` and `plan`
      raise it. The command that helps lists the blocks of the CV the call worked on. `--block`
      of `show` has a source that reads the block ids of the CV that `--cv` or `--profile` names.
      The hint is `hint(unknownBlock, () => show.step().carry('cv', 'profile').lists('block'))`.
      After a call with `--cv jane` it answers `oriko show --cv jane --block`, as oriko does
      today. `oriko plan --profile broken` answers `oriko show --profile broken --block`.
      `oriko profile set --profile initech` with the CV jane answers
      `oriko show --cv jane --block`: `initech` is a new name, so the source of `--profile` in
      `show` does not list it, and it stays out.
    - Type-checked in [`proto/oriko/cli/hints.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/cli/hints.ts) and [`proto/oriko/tests/types.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/tests/types.ts).
80. **`after` takes one command or a list of commands** (changes 67):
    - `after([create, close], steps)` gives the same steps to every command of the list. It is
      the same as one `after` per command.
    - The list is not empty: `after([], steps)` does not compile.
    - The function must fit every command of the list. It gets an answer and an input that may
      come from any of them, so it reads only what all of them have. A function that reads a field
      one command lacks does not compile.
    - What 67 says holds for each command of the list: the steps follow the command's own `next`,
      and a command the tool does not list is a `DECLARATION` error.
    - Reason: `after` typed one command. The same step after several commands was one line per
      command, and a new command of the group was easy to leave out.
    - Use case, oriko: each of the 13 edits answers `preview` and `build` when the CV still fits
      its pages. The 13 lines of `cli/next.ts` become one `after([...], fitted)`.
    - Type-checked in [`proto/oriko/cli/next.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/cli/next.ts) and [`proto/oriko/tests/types.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/tests/types.ts).
81. **A `files.write` of the same bytes writes nothing, and neither does a `files.update` that
    answers the same text** (changes 10, 12 and 53):
    - When the file exists and holds the same bytes as the write, adx writes nothing, and the
      call needs no `--replace`: nothing can be lost.
    - `Written` then answers `replaces: false` and `unchanged: true`, and no `changes`. The field
      `unchanged` stands in the answer only then.
    - `plan` and a dry run show the same, as for every write (10).
    - Other bytes stay as 10 says: refused with `ALREADY_EXISTS` without `--replace`, and replaced
      with it, or in a command that says `replace: 'always'` (70).
    - A call with `--replace` passes too: its plan stages a `files.write`, so the option is known
      (47).
    - `files.update` follows the same rule. When its function answers the text the file already
      holds, adx writes nothing. `Written` answers `replaces: false` and `unchanged: true`, and
      no `changes`, and `plan` and a dry run show the same. `files.update` still takes no
      `--replace` (12), and a missing file stays `FILE_NOT_FOUND` (38).
    - A real run that writes nothing answers `applied: true`, because the files are in the
      wanted state afterwards. `unchanged` stands per file, and `applied` for the whole call.
    - When nothing is written, no mode is set either. A `files.write` with a `mode` (17, 53) that
      meets the same bytes leaves the file the mode it has, also when the two differ.
    - Reason: an agent sends a call twice, after a timeout or when it does not know whether the
      first call went through. The second call changes nothing. A refusal there asks for a
      `--replace` that guards nothing, and the agent learns to add it without a thought (see 70).
    - Use case, oriko: `profile set` with the profile that is already stored answers ok and
      writes nothing.
    - Type-checked in [`proto/oriko/tests/oriko.test.ts`](https://github.com/honeyglass/adx/blob/4e5509e/proto/oriko/tests/oriko.test.ts).

The next three settle points the build of adx left open (the person, 2026-11-24).

82. **A tool names its skill by name, and the skill lies where Claude Code looks for it**
    (changes 7 and 36):
    - `skill` in `tool()` takes the name of the skill, such as `skill: 'oriko'`, not a path.
    - The skill lies at the standard place of Claude Code, `~/.claude/skills/<name>/SKILL.md`.
      The tool's own install puts it there: oriko's `install.sh` links it.
    - The start answer shows the name, or `null` without a skill.
    - adx no longer looks for the tool's `package.json` because of the skill. The fingerprint
      file of 37 still lies next to `package.json`.
    - The test kit's check "agent skill" checks the skill by its name: the file exists and starts
      with a frontmatter that has `name` and `description`, as 7 says.
    - The skill stays optional: without `skill` the check is skipped. With `skill`, the test names
      the repository's SKILL.md by a path in `samples`, relative to the test's working folder.
      The kit copies that file into a scratch home at `.claude/skills/<name>/SKILL.md`, and adx
      looks for the skill there with that scratch folder as the home. So the test checks the
      repository's current file, runs in CI, and covers the real lookup path.
    - Reason: Claude Code finds a skill at its standard place, not next to the tool. A path
      relative to `package.json` made adx find that folder at run time, which no rule settled.
83. **RxJS is a dependency of adx** (confirms 6):
    - Retries, timeouts and the cancelling of requests run on RxJS, inside adx; the author never
      sees it.
    - adx names the newest version that `minimumReleaseAge` lets through, at least three days old.
    - Reason: the first build used a plain loop, because its brief forbade new dependencies. That
      brief was wrong; 6 stands.
84. **`unbash` is a dependency of adx** (confirms 3):
    - The test kit splits every named command with `unbash`. It replaces adx's own splitter.
    - adx checks every step's command with the same reader when the answer is written: one plain
      call of this tool, read by an allow-list of word parts, never a list of bad signs (the
      person, 2026-11-25, after the audit).
    - Reason: as for 83, the brief of the first build was wrong; 3 stands.

The next four settle package P11 (the person, 2026-11-25).

85. **No code `PANIC`**: it leaves the guide's list of codes. Every bug stays `UNKNOWN_ERROR`, kind
    `bug`, exit 2 (76).
86. **`adxcheck report` shows one line per Agent DX rule**, in the order of the README, each made
    from the probes that cover it. A rule that no probe covers (7, 8, 9, 11) says "not probed", with
    the reason. Settled further (the person, 2026-11-25):
    - The probes map to the rule lines as built: 5 from dry runs and `--replace`, 12 from values
      outside a list and hints that run, 14 from the start answer, 16 from large answers, every
      other rule from the probe of its name. "stored data" gets no line. Rules 12 and 14 stay apart.
    - Without fakes the network stays closed. A refusal by a remote counts for its rule as
      "not probed", with the reason, not as a failure. `schema` names every remote.
    - Under the test kit (`run`, `invoke`, `conformance`, `adxcheck`) a request goes only to the
      origin of a fake the kit started itself. Every other address is refused, loopback included:
      a port-forward or a tunnel to production also lies on 127.0.0.1 (the person, 2026-11-25).
    - This closes the requests that go through adx remotes only. A program that calls `fetch`
      itself, or is not built on adx, reaches the network; the guide says so. A sandbox at the
      level of the system comes with the security review (TODO #8).
    - `adxcheck` takes `--seed` and `--skill-file`, as `seed` and `skillFile` in `samples`, and
      `--env` and `--`.
    - With `--skill-file` the skill check runs as in `conformance` (82). Without it, the line reads
      "not probed: pass --skill-file". adxcheck never reads the real home.
    - The name column of `report` is as wide as the longest rule name plus 2. The guide shows the
      tracker's real output, mostly "not probed" without fakes, and says why.
    - `adxcheck run` refuses a broken rule with its own code `RULE_NOT_MET`, kind fix, exit 1, one
      issue per broken rule. The guide's list of codes names it as adxcheck's code.
87. **A tool's own codes are known to the tool**:
    - Each call of `code()` registers its code with the tool, and `schema` lists the tool's codes
      beside those of adx. No new field in `tool()`.
    - So "Hints that run" can name a code that was never raised.
    - One registry per process collects every `code()` (the person, 2026-11-25). A test with two
      tools in one process therefore sees the codes of the other too; the guide names it under
      "Known limits".
88. **A bug that `main()` does not see ends with exit 2** (rule 10):
    - Such a bug is a timer that throws after the answer, or a promise nobody awaits. Node ends it
      with exit 1 today.
    - `src/node/` catches it at the level of the process (`uncaughtException`,
      `unhandledRejection`) and answers exit 2, kind `bug`, code `UNKNOWN_ERROR`.
    - While stdout holds no answer yet, adx writes the normal error answer. When an answer stands
      there already, the bug goes to stderr only, so stdout stays one JSON.
    - Tested with a handler that leaves a `Promise.reject()` unawaited.

The next two close gaps the final audit found (the person, 2026-11-25).

89. **The host of an address from a variable is on a list** (with 22; a remote for the open web has no list: 99):
    - `envUrl(variable, fallback)` takes an address from the variable only when its host is the
      host of the fallback, or one of the hosts the tool lists in a third argument:
      `envUrl('TRACKER_URL', 'https://tracker.example.com/api', ['staging.tracker.example.com'])`.
    - Under the test kit the origins of its own fakes count as listed too.
    - Any other host is refused with `URL_NOT_ALLOWED` before any request is sent, token or not.
    - Reason: an agent can set the variable per call, and the token goes with every request.
    - A program cannot tell whether the kit started it, since the caller sets every variable. So
      under `ADX_FAKES_ONLY` no token read from the environment ever leaves the program: adx sends
      a fixed placeholder in its place, and a real secret never reaches a fake or anything posing
      as one.
90. **Every name a tool gives has a form, checked at startup**:
    - The tool's name, each root, each code, each stored kind and each variable it declares is
      checked against an allow-list of its form, as keys are (63) and skill names are (82). Any
      other name is a `DECLARATION` error at startup.
    - A root may not be named like one of adx's options (such as `json`), which it would hide.
    - Reason: these names end up in paths, command lines and answers; a name like `../../up` or
      `my tool;id` must never get there.
    - The tool's `version` is a token of RFC 9110 section 5.6.2 (`1*tchar`), as it ends up in
      `user-agent` (99); anything else, the empty text too, is `DECLARATION` at startup, and a
      request that skipped the start checks refuses it the same way (the coordinator, 2026-11-30).
91. **Two checks of the kit run in every tool too** (the person, 2026-11-25, after the audit):
    - stdout always holds one JSON answer: while a call runs, `console.log` and every other write
      to stdout that is not adx's answer go to stderr.
    - A `read` without `output` that answers a long list or a large document, by the limits of the
      kit's probe "large answers", is a `DECLARATION` bug at that call. A startup check cannot see
      the size of an answer, and the guide's first reads stay valid.
    - The `--replace` probe stays in the kit.
    - Windows is out of scope for now: adx refuses no backslash in a path of its own; Windows comes
      with TODO #12.

### Decided after the oriko migration

Decisions 92 to 106 come from the migration of oriko onto adx (the person, 2026-11-28). Each
closes one or more of the 15 gaps the migration found; oriko's `adx-gaps.md` holds the gaps, the
entries W1 to W60 behind them and what falls away in oriko. They are built, in the packages of
TODO #25, 105 and 106 last (2026-11-30); 95 and 103 change nothing. The prototype, the guide,
the cheat sheet and `src/` hold them, and this section says what each closes and why. General
rules they follow: no rule of the
16 is weakened, a name adx has comes before a new one, a new name is the common word, and what a
rule depends on is required by the types and refused with `DECLARATION` at load.

92. **adx follows no link, at the target of a write and on a read** (gaps 1 and 15):
    - `files.write` and `files.update` follow no link at their target. A link at the target of
      `files.write` is `ALREADY_EXISTS` without `--replace` and is replaced with it, the link itself
      and not its target. Today `src/files/paths.ts` follows it on purpose (`linkedFile`), against
      the guide.
    - `files.update` at a link is `NOT_A_FILE` and changes nothing, since update takes no
      `--replace` (12, 47) and reads the file first (the person, 2026-11-29).
    - A read follows no link either. `root.list()` names every entry with the suffix, whatever it
      is, and the read of one that is no regular file refuses with the code that says what lies
      there, `NOT_A_FILE` at the field. Today such an entry is left out of the list without a word.
    - `root.list()` tells three cases apart: a folder that is missing is an empty list, a folder
      answers its entries, and anything else at its place is `NOT_A_FOLDER` at the root (97).
      Today it counts as empty, against rule 15.
    - No API changes. Stricter than before for a tool whose data folder holds links.
93. **Every file names its field and its name, `at` and `as`** (gaps 2 and 4; see 33 and 69):
    - `root.file(rel, { at, as })`: both required. `at` is the field of the call the file belongs
      to, `as` the word for it in a sentence: `home.file('cvs/jane.json', { at: 'cv', as: 'CV' })`.
    - `inFile(root, { as })` and `outFile(root, { as })`: `as` required; adx knows the field of a
      path field, so `at` is not asked there.
    - adx builds its own issues of a file with them: the path is `at`, and the message names `as`,
      such as "The CV cvs/jane.json holds no JSON". Today such an issue has no path.
    - `as` is the rule for everything adx names in a message to the caller: a program has it
      (105), and a remote gets it, required, `remote('tracker', { as: 'Tracker', url })` (99).
    - A missing `at` or `as` does not compile and is `DECLARATION` at load.
    - Which form refuses when: a path field without `as` and a root without `does` (97) are
      `DECLARATION` at load, at the start checks of every call; `root.file` and `root.list`
      without `at` or `as` are `DECLARATION` at the call that makes the handle, since a handle a
      handler makes cannot be seen at load (the coordinator, 2026-11-29).
    - `at` is checked against an allow-list before the file is used, whether the use refuses or
      not: the file's own root, or a top field of the command that runs. Anything else, a typo,
      another root, a root of no tool, is `DECLARATION` (the coordinator, 2026-11-29).
    - The check is at run time, the one rule: `Root` takes no name parameter, so a list or a
      choice of roots stays typed as before. A list's `at` is checked once at the list call,
      before its folder is read, so a list read for its stems alone, or an empty one, refuses a
      wrong `at` too (the coordinator, 2026-11-29).
    - Every refusal of the file stands at its field: broken content, an error of the system, a
      file that exists. A list that goes on past a broken file needs nothing from adx: the tool
      takes the refusal of one read and reads the next.
    - `at` takes a field or a root, as `.at()` does since 97: a file no field names, such as an
      index beside a note, stands at its root, `home.file('index.md', { at: home, as: 'index' })`.
      Both stay required (the coordinator, 2026-11-29).
    - `root.list(folder, suffix, { at, as })`: both required, `at` a field or a root. Each
      entry's refusals stand at `at` and name `as`; `NOT_A_FOLDER` of the folder of the list
      stands at the root (97), whatever `at` is, and so does a system error of that folder
      (the coordinator, 2026-11-29).
    - `dir(root, { as })`: `as` required; it names the folder in adx's issues of the folder. A
      walked entry's refusals stand at the field of the `dir`, a system error met inside the walk
      too, and their message names the entry by its path alone; `walk` takes no `as` (the
      coordinator, 2026-11-29).
    - A system error of the file (`SYSTEM_REFUSED`) stands at its field, and its message stays
      as adx builds it from the error; 94 sorts these errors (the coordinator, 2026-11-29).
94. **A path the caller chose that the system refuses is `PATH_REFUSED`, kind fix** (gap 4):
    - A new code of adx, `PATH_REFUSED`, kind fix, hint "Pass another path, or ask the person for
      the rights on this one": for a missing right, a missing folder or a read-only place at a
      path of a path field.
    - adx decides by a fixed list of POSIX errors, a definition. Every other error, and every
      error at a stored file, stays `SYSTEM_REFUSED`, kind ask.
    - An entry a walk of a `dir` field found counts as a path the caller chose, since the caller
      named the folder; a list and `root.file` never do (the coordinator, 2026-11-29).
95. **adx does not hand out its codes; a tool raises its own** (gap 3; see 87):
    - A tool cannot raise `FILE_NOT_FOUND` or another code of adx: it could give the name another
      meaning. No change. The wish came from reads a tool did itself; with 96 and 99 adx does
      those reads and raises its codes itself.
96. **A root can be declared as only read, and a path field takes an absolute path inside its
    root** (gaps 5 and 6):
    - `root('files', envDir('ORIKO_FILES', '~'), { does, readOnly: true })`: adx stages no write
      into it. It is the root for a file the person names anywhere below a folder, and for the
      files a package ships.
    - A path field takes an absolute path whose real place lies inside its root; today it takes a
      relative one only. A path outside is `PATH_OUTSIDE`. The person moves the root by its option
      or its variable (13, 28).
    - "Lies inside its root" means the way into the root, as the lines below say: the path leads
      into the root link by link, and from the folder of the root on no link is followed; a path
      whose real place lies inside by a link below the root is refused (the coordinator,
      2026-11-29).
    - Links are followed only on the way into the root; below the folder of the root no link is
      followed, as for a relative path (92). So a link below the root to a place outside is
      `NOT_A_FOLDER`, not `PATH_OUTSIDE`; both refuse (the coordinator, 2026-11-29).
    - A write into a root that only reads is `DECLARATION`, kind bug, at the write; an `outFile` of
      it is `DECLARATION` at startup (the coordinator, 2026-11-29).
    - A write never follows its last part (92), so its target is the link itself: for a path whose
      last part is a link outside the root, with or without `--replace`, that target lies outside
      the root, so the write is `PATH_OUTSIDE` and nothing is written. A link inside the root as
      the last part keeps 92: `ALREADY_EXISTS`, and with `--replace` the link itself is replaced.
      A read follows a link on the way in (the coordinator, 2026-11-29).
    - An absolute path inside the root is named relative to its root everywhere adx names it: the
      `rel` of the `File` a handler gets, every message and the answer, so one path is named one
      way (97). A path outside stays as the caller wrote it (the coordinator, 2026-11-29).
    - A root takes a fixed absolute path as its source, with no new name: `root('assets',
      join(import.meta.dirname, '../assets'), { does, readOnly: true })`. A string that is not
      absolute is `DECLARATION`, and so is a fixed path without `readOnly: true`, at startup: an
      allow-list, a fixed path that only reads. It takes no option of its name, since only a root
      from envDir moves; `schema` shows its `does` and no place. In the test kit it reads the real
      folder, and a seed of it is `SCHEMA` at `seed.<root>`, since the kit never writes into a
      real folder. Its path fields, `root.file` and `root.list` work as for any root that only
      reads (the person, 2026-11-29).
    - In a root that only reads, a relative path of a path field starts at the working directory
      and must still lead into the root, else `PATH_OUTSIDE`: the person's exception to "a path
      field is relative to its root". `root.file` and `root.list` of the author stay relative to
      the root. The relative path is joined to the working directory and walked as an absolute
      one, with the same rules for links and for the last part of a write (the person,
      2026-11-29).
    - Withdrawn by the person, 2026-11-29: a relative path counts from the working directory
      through a root of its own on `cwd` that only reads, so every path field stays relative to
      its root.
    - `inFile` and `dir` take one root or a list of roots, such as `inFile([here, files], { as
      })`, so one field takes a path from the working directory and one under `~`: a relative
      path counts from the first root, and one whose `..` leads out of it is `PATH_OUTSIDE`
      unless it leads into a later root; an absolute path belongs to the first root its way
      leads into, by the walk of an absolute path. A path in none is `PATH_OUTSIDE`, named
      exactly as typed. `rel` is relative to the root the path lies in, and `File` names no root; a
      step names the path from `/`. `outFile` keeps one root, and a listed root the tool does
      not have is `DECLARATION` at startup (the coordinator, 2026-11-29).
    - A refusal met at a root at a fixed path for a file or folder no field of the call chose is
      kind `bug`, with the hint that the files the tool ships are missing or wrong, so its
      install is broken: `root.file`, `root.list` (a missing folder there is refused, never an
      empty list) and any other use by the author, and the folder of the root itself, for every
      use. A path field over such a root keeps its kinds, since the caller typed the path. A
      system error there stays as 94 sorts it, `SYSTEM_REFUSED` of kind `ask` (the coordinator,
      2026-11-29).
97. **A root says what it holds, and an issue can stand at a root** (gap 12; changes 69):
    - `root(name, from, { does })`: `does` is required, the word commands and choices have, such
      as `does: 'holds the CVs, profiles and photos'`. `schema` shows it, and the default place of
      the root, which adx adds itself.
    - In `schema` they are `roots[].does` and `roots[].place`, for every root: an envDir root
      as written, such as `'~/.hello'`; a marker root `'the nearest folder from the working
      directory up that holds go.mod'`; cwd `'the working directory'` (the coordinator,
      2026-11-29).
    - `.at()` takes a root beside a field: `noCv.at(home, 'The data folder holds no CV')`. adx
      sets the path to the name of the root and ends the message with the place of the root.
    - The message ends ", in <folder>", the folder of the call as `shown()` writes a path:
      "The data folder holds no CV, in /Users/jane/.oriko". A root whose folder the call cannot
      find keeps the message without it (the coordinator, 2026-11-29).
    - A refusal of a root itself met at the use of the root stands at the root, whatever used
      it: `ROOT_NOT_FOUND` of a folder the call cannot find (path the name of the root, no
      folder in the message) and `NOT_A_FOLDER` of the folder of the root, for `root.file`, a list
      and a path field alike. So no list step of a field attaches: another value of the field
      cannot help (the coordinator, 2026-11-29).
    - A handler gets no path of a root; adx writes it where it is shown.
    - A refusal a handler can catch holds no path of a root anywhere the handler can read it: not
      in `message`, not in `cause` or any cause below it, not in any field. The cause of a system
      error is an error rebuilt from the sorted issue, the path relative to its root, with the
      code and syscall of the original. adx keeps the original whole in a place no handler
      reaches, and shows it where it shows a cause, the answer of a bug. This bends lean-code's
      errors rule "Put the original error into `cause`, whole" in where the original stays, not
      in its content (the person, 2026-11-29).
    - A field may not have the name of a root; `DECLARATION` at load. To measure first whether
      adx refuses this today. Measured on 390fe26: it does, for a root from envDir and a marker
      root alike, through `clashes()` in `src/command/runner.ts`, with a message that named the
      option `--module` a marker root does not have (2026-11-29).
98. **The tool called alone takes the option of a root** (gap 12; see 28):
    - Its answer depends on the folder, so `oriko --home FOLDER` is taken. Today it is refused.
    - A group called alone and `schema` keep refusing the option, since the folder changes nothing
      there and rule 15 refuses an option without effect. The refusal becomes one issue,
      `UNKNOWN_OPTION`, whose message says that the option changes nothing here and to leave it
      out. Today a group answers `OPTION_BEFORE_COMMAND` and reads the folder as a command.
    - A step adx names for the tool alone keeps each folder the call moved, by option or by
      variable (13); a step to a group names none. `--version` answers the same in every folder,
      so beside the option of a root it is refused the same way (the coordinator, 2026-11-29).
99. **A remote can stand for the open web, and every remote takes limits and a name** (gap 5;
    changes 89, see 6):
    - `remote('web', { as, public: true, redirects: 5, seconds: 20, bytes: 10_000_000 })`:
      `public: true` stands in place of `url`. Such a remote has no fixed server: `web.get(address)`
      takes the whole address a field of the call named and answers its text or its bytes.
    - adx checks the address, and again at every redirect: `https`, port 443, and a public
      address. Which addresses are not public is a definition, the registry of special-purpose
      addresses of the IANA. Such a remote takes no `auth`: it does not compile.
    - `seconds` and `bytes` hold for every remote, `redirects` only with `public: true`; any other
      remote follows no redirect, as today. An author may only tighten a limit: adx has its own
      highest value for each (30 seconds and 16 MiB as today, 5 redirects), which holds when the
      limit is left out; a higher one is `DECLARATION`.
    - `as` is required on every remote (93).
    - No new function: the read of an address the call names is `get` of a remote.
    - Its form: `web.get(address, 'bytes', { at: 'posting' })` answers the bytes,
      `web.get(address, 'text', { at })` the text, which is UTF-8, else `REMOTE_REFUSED`. `at`,
      the field that named the address, is required, and every refusal of the get stands there.
      Its message names the whole address and `as`: "GET https://jobs.example.com/1 of the web:
      ...", and that of any other remote its path: "GET /tickets/7 of the tracker: ..."; a
      message to the author keeps the key (the coordinator, 2026-11-30).
    - `remote()` with `public: true` answers `Remote<true>`, which has `get` only: post, put,
      patch and delete are `unknown` on it, so nothing can be called on it, even where it meets
      a server remote in a union or is handed on as a function. `Remote` alone is either, as
      `tool({ remotes })` takes it, and nothing can be called on it: each form passes for
      `Remote`, and `Remote` passes for neither (the coordinator, 2026-11-30).
    - Which IPv4 addresses are not public is a definition: every block of the IANA IPv4
      Special-Purpose Address Registry, and 224.0.0.0/4 of the IANA IPv4 Multicast Address Space
      Registry. IPv6 is an allow-list: 2000::/3, minus the blocks of the IANA IPv6
      Special-Purpose Address Registry inside it. A name is resolved where the request connects:
      adx connects to its first public address, and refuses with `URL_NOT_ALLOWED` when none is
      public. Every refused address is `URL_NOT_ALLOWED`, more redirects than `redirects` is
      `REMOTE_REFUSED`; no new code (the coordinator, 2026-11-30).
    - `seconds` is one clock per try, from the first connect to the last byte, redirects
      included; a try again starts a fresh clock. A limit that is no positive whole number is
      `DECLARATION` too, and so are `redirects` without `public: true` and `auth` with it, which
      do not compile (the coordinator, 2026-11-30).
    - After the review (the coordinator, 2026-11-30): `bytes` counts what adx reads off the
      network as well as what it decodes, for every remote, so an answer that decodes to nothing
      stops at the limit too. An address a redirect led on to is the server's text: a message
      names the first address in its fixed part and quotes the later one after the seconds, as
      100 quotes the other side: "GET https://jobs.example.com/1 of the web: the server
      answered 404 after 0.4 seconds, led on to 'https://jobs.example.com/2'". A hop whose
      seconds ran out does not start; the try ends as a request past its time. The adapter
      refuses a public request to a host that is an address and not public before it connects.
      `get` with an answer other than `'bytes'` or `'text'`, no field, or an address that is no
      text is `DECLARATION`.
    - After the second review (the coordinator, 2026-11-30): `at` is checked as 93 checks the
      `at` of a list, once at the call and before anything is read, against the top fields of
      the command that runs; any other name is `DECLARATION`. Each form is checked where it is
      used: `get` of a public remote called on a server remote, or a request of a server remote
      on a public one, is `DECLARATION`, and nothing is sent. A try whose seconds ran out before
      a hop names only the first address, since no request went to the next one. `reply` writes
      each header name in lower case, as the network does.
    - Every remote reads an answer with no encoding, `identity`, gzip (also `x-gzip`), deflate
      or br, its name in any case (RFC 9110 section 8.4.1); any other `content-encoding`, a list
      too, is `REMOTE_REFUSED` at the headers, before any byte of the body, its name quoted as
      100 quotes the server, and is not tried again (the coordinator, 2026-11-30).
    - Every request of every remote sends `user-agent: <name>/<version>` of the tool, the product
      form of RFC 9110 section 10.1.5; nothing to declare (the coordinator, 2026-11-30).
    - `fake()` takes each form of `Remote`, `Remote<false>` with JSON routes and `Remote<true>`
      with routes of text or bytes, not `Remote` alone, since the routes differ by form (the
      coordinator, 2026-11-30).
    - An answer that holds no content, a 204, a 304 or `content-length: 0`, is read as empty in
      any encoding, a list too: there is no byte to decode (the coordinator, 2026-11-30).
    - `bytes` bounds two counts: the answer once decoded, and every byte adx reads off the network
      for the request, its head, a 1xx answer, the chunk framing and the trailers included, which
      may pass `bytes` only by the head Node bounds itself (16 KiB by default) (the coordinator,
      2026-11-30).
    - A fake of such a remote has routes by the whole address,
      `fake(web, { 'GET https://jobs.example.com/1': 'text' })`: a string answers as text, bytes
      as bytes. `reply` takes the headers of its answer as a third argument, so a fake can lead
      on: `reply(302, undefined, { location })`. The kit checks the address of every hop by its
      text; the name of a host is resolved only on the real network (the coordinator,
      2026-11-30).
100. **What a program or a server said stands in the message, quoted; a command shows only
     characters that show** (gaps 7 and 14):
     - A message about a failed run or request holds fixed parts first (the name from `as`, the
       exit code or the signal or the status, the seconds, the file that is missing), then the
       text of the other side: in quotes, the last 20 lines and at most 2,000 characters, with a
       note when it was cut, such as "the last 20 of 340 lines". The paths of the folder of a run
       are replaced by the file name, and the values of `env` and a token are struck out. The text
       never stands in a hint. Today a remote shows only its status.
     - Of a value of `env`, each text part is struck out; a part `runDir(rel)` (105) is a place
       adx made and no secret, so it reads as its name in the folder of the run, `.` for the
       folder itself, as every path of that folder does. A short text value, such as `.`, is
       struck wherever it stands and garbles the text, so a place is passed as a part, never
       typed as text (the coordinator, 2026-11-30).
     - For a program: error text on the plain output is read too, the error output first; a stop
       by a signal names the signal; a run stopped after its time shows the text up to then; no
       text at all is said as such.
     - A command adx names, and the quoted text above, write a character as itself only when it
       shows: a letter, a digit, a mark of punctuation, a symbol or the plain space, and no
       character Unicode marks as Default_Ignorable_Code_Point. A lone surrogate stands as
       U+FFFD, as a shell passes it, and NUL has no form, since no argument holds it (the
       coordinator, 2026-11-29). Every other character is written as its bytes in `$'...'`, the
       folder of a root included. A property decides, no list of characters. bash, zsh and ksh
       read `$'...'`; not every shell does.
       U+2800 BRAILLE PATTERN BLANK shows as blank and stands as itself, since no property closes
       it; it is named in the known limits (the person, 2026-11-29).
       A combining mark and every number show too: a character shows when it is a letter (L), a
       mark (M), a number (N), punctuation (P), a symbol (S) or the plain space, and no
       Default_Ignorable_Code_Point. This replaces "a digit", which was read as `Nd`, so a
       decomposed `ü`, the vowel signs of Devanagari, `½` and `Ⅳ` stand as themselves, as oriko's
       old shell had them (the person, 2026-11-29). U+16FE4 KHITAN SMALL SCRIPT FILLER is a mark
       and shows as nothing; no property closes it without closing the vowel signs, so it stands
       as itself and is named in the known limits (the coordinator, 2026-11-29), as the person
       ruled for U+2800.
     - Each byte stands as `\` and three octal digits, such as `$'bidi\342\200\256evil'`: ksh
       93u+ reads more than two hex digits after `\x`, so `$'\xaee'` is one character there
       (the coordinator, 2026-11-29, measured in bash 3.2, zsh 5.9 and ksh 93u+).
     - Inside adx only.
101. **A step and a source say only what holds** (gap 8; changes 79):
     - adx names the list command of a field only for an issue at the field itself, or at one
       item of a field that holds a list, since the list says what each item may be; an issue at
       a deeper part gets none (the coordinator, 2026-11-29). An issue raised by the source of a
       field gets no list step of that same field, since that is the call that refused (the
       coordinator, 2026-11-29).
     - A step checks the values it carries together, as one call of its target, and leaves out a
       value that does not fit the others. Today it checks each alone.
     - A source may refuse the call with the issues that keep it from listing. adx does this
       today, through a `Refused` the source throws; it becomes a promise, with a paragraph in
       the guide and a test. Its form: a source gets `refuse` as a handler gets it,
       `(input, { refuse })`, and returns `refuse(...issues)`; the answer takes its kind from the
       issues, so `NO_CV` of kind ask answers ask (the person, 2026-11-29). A thrown `Refused`
       takes the kind its author wrote, which can differ from that of its issues.
     - That one source lists and checks a field stays (rule 13): what a list shows is what a call
       may give.
102. **A pure function can make an issue of adx** (gaps 9 and 10; one code keeps one
     kind, one hint and one next step):
     - adx exports `issueAnswer`, an issue as data, and `atField`, an issue placed at a field
       after it is made. Both exist inside (`src/core/issue.ts`) and are not in the public index.
     - To measure first: `atField` with a place below the field. Measured (the coordinator,
       2026-11-30): such an issue answers what `code.at` with the same path answers, its list
       step included.
     - Their form: `atField<const P extends string>(issue: Issue, path: readonly [P, ...(string |
       number)[]]): Issue<P>` takes any issue and replaces its path; an issue at a root loses the
       root, so its message ends without the folder. `issueAnswer(issue)` answers one entry of
       `Answer.issues` (the coordinator, 2026-11-30).
103. **Left as it is, on purpose** (gaps 11 and 12):
     - `--replace` on a call that stages no write stays refused (47; rule 15).
     - The key order of an answer stays adx's.
     - A tool's own input limit below adx's stays the tool's code.
     - `global: false` on a command (11, 64) is the way for a command that takes a field of the
       name of a global one with another rule, such as a new name; nothing is added. To measure
       first: such a command may declare its own field of that name.
     - Open, in TODO #19: text on stdin that no option reads passes without a word.
104. **The seed of the test kit names its roots** (gap 13; changes 74):
     - `{ seed: { home: 'tests/seed/home', files: 'tests/seed/files' } }`: one folder per root,
       by the root's name. It is the one form of `seed`. A root without an entry starts empty,
       a valid state; a file an example needs and the seed lacks shows as a failed probe that
       names the command.
     - A key that is no root is refused: by the types for a tool, at the start for a program.
     - The probe of `--replace` stays as it is (91): it needs an example that stages a write.
     - `adxcheck --seed ROOT=folder`, repeatable, as `--env` (the coordinator, 2026-11-29).
     - The seed of a marker or cwd root goes into the working directory the kit makes; with a
       `cwd` of the test it is `SCHEMA` at `seed.<root>` (the coordinator, 2026-11-29).
     - The types: `root()` answers `Root & { name: N }`, and `Tool<N>` carries the names as a
       brand (the coordinator, 2026-11-29).
105. **A tool declares a program it runs** (gap 7; see 86 for the closed network of the kit):
     - `program('soffice', { as: 'LibreOffice', paths: [...], seconds: 120, bytes: 20_000_000,
       missing, failed, timeout })`, listed in `tool({ programs: [soffice] })`. Every part is
       required. `schema` lists the programs.
     - `paths`: the places adx looks at, in order; the first that is a file the system can run
       is the program. adx looks nowhere else, not in `PATH`.
     - `seconds` and `bytes`: the longest run, and the largest file adx reads back. One pair for
       every run of the program.
     - `missing`, `failed`, `timeout`: three codes of the tool, made with `code()`. adx raises
       `missing` when the program lies at none of its paths, `failed` when it ends with an error,
       leaves no file `take` or leaves a larger one than `bytes`, and `timeout` when adx stops it
       after `seconds`, with every child in its process group. adx builds the message (100).
     - `soffice.run({ at, args, put, take, env })` answers the bytes of `take`. adx makes a fresh
       folder, writes `put`, starts the program there, reads `take` back and removes the folder.
       `at`, the field of the call, is required. Only the variables of `env` reach the program.
     - `put` takes bytes, which adx writes, or a place, which adx links in and does not copy:
       `assets.dir('fonts')`, a folder of a root, or `soffice.dir('../Resources/fonts')`, a folder
       beside the program. `dir` is a new method of a root and of a program. A run links in a
       folder only from a root that only reads (96) or from the program's own folder; any other
       does not compile, so a run cannot change the tool's data past adx. It is no lock: adx
       cannot shut a program in.
     - adx hands a handler no path. A fixed path the author knows, such as the font folder of
       the system, may stand as plain text in a file of `put`.
     - `run` is for a program that leaves nothing behind outside its folder; it starts on a dry
       run too. A run that changes something outside, `change` with `act.send`, and a run that
       answers text and leaves no file come later, with the first tool that needs them (TODO #24).
     - Reuse the runner adx has for the kit (`src/node/program.ts`): the process group, the
       timeout, the cleanup.
     - To measure before this is built, since the folder of a run hangs on them: LibreOffice with
       a relative `-env:UserInstallation`, fontconfig with relative folders and a relative
       `FONTCONFIG_FILE`, LibreOffice in a closed environment. If one fails, a handler needs the
       folder of its run in an argument, and that goes back to the person. Links on Windows are
       not measured: Windows is out of scope (91).
     - Measured (2026-11-30; oriko `adx-workarounds.md` D29, D30): LibreOffice aborts with every
       relative `-env:UserInstallation` and with a relative `HOME`, so its profile needs the
       absolute folder of the run in an argument. fontconfig reads a `fonts.conf` whose folders
       carry `prefix="cwd"` from the folder of the run, with `FONTCONFIG_PATH` and `FONTCONFIG_FILE`
       relative (`.` and `fonts.conf`; D29, D30); a relative `FONTCONFIG_FILE` alone is not found.
       With both absolute, as the build writes them (`[runDir()]` and `[runDir('fonts.conf')]`), it
       reads the same file: measured by the worker of this package (2026-11-30: fontconfig finds the
       fonts of both folders, and the real LibreOffice converts through the built `run` to a PDF
       that embeds them) and again by the review of that build. LibreOffice converts in a closed
       environment of these two variables, and leaves nothing outside its folder but a socket in
       `/tmp` when a run aborts.
     - adx writes the folder of a run into an argument itself, through a placeholder a handler
       names and cannot read, `runDir` (the person, 2026-11-30):
       `args: ['--headless', ['-env:UserInstallation=file://', runDir('profile')]]`. An argument
       is a text, or a list of parts that adx joins; a part is a text or `runDir(rel)`, an opaque
       value for a place inside the folder of the run. `runDir()` is the folder itself.
     - What `runDir` answers holds nothing (the coordinator, 2026-11-30): a frozen object without
       a member, its place in a table inside adx. The path is built only behind the port to the
       system (`src/node/`), into the argument the program gets, and is stored nowhere: no
       `toString`, `toJSON`, inspect or property gives it, before or after the run, and no text
       of a handler holds a pattern to escape. A refusal a handler catches holds no path of the
       folder either (97): a system error of a run is said anew by its code and a place relative
       to the folder, and what the program wrote names each path of the folder by its name in it.
       The type of the value is declared and not exported.
     - A place inside the folder of a run is an allow-list (the coordinator, 2026-11-30): `rel`
       split at `/`, and each part is a name, so not empty, not `.`, not `..` and without NUL. A
       place is therefore relative and has no way up; `a/../b` is refused although it stays
       inside. `take`, each key of `put` and each `runDir(rel)` pass this one check. A literal
       that fails it does not compile; a text that is no literal is refused where its path is
       built, at the run, `DECLARATION`, kind bug. No part of the way to a place may be a link:
       adx writes and reads nothing through a folder the run links in or a link the program
       left, so `take` behind a link counts as no file.
     - A value of `env` takes the same parts as an argument (the coordinator, 2026-11-30): a
       text, or a list of parts. So oriko writes `FONTCONFIG_PATH: [runDir()]` and
       `FONTCONFIG_FILE: [runDir('fonts.conf')]`, and no short text value is left for 100 to
       strike. A file of `put` takes no part: a text for the program names its folders relative
       to the folder of the run.
     - adx makes the folder of a run only at a path that reads the same as a plain path, inside
       a URL and inside an XML text (the coordinator, 2026-11-30): the real path of the temp
       folder of the system must hold only the unreserved characters of RFC 3986 section 2.3
       (`A-Z a-z 0-9 - . _ ~`) and `/`. Any other temp folder refuses the run before anything
       starts, `SYSTEM_REFUSED`, kind ask, naming `TMPDIR`. An author cannot encode a path it
       cannot read, so the property stands in place of an escape.
     - Every part of `run` is required (the coordinator, 2026-11-30): `at`, `args`, `put`,
       `take`, `env`; a closed environment reads `env: {}`. Refused at the run, each
       `DECLARATION`: an `at` that is no top field of the command (93); a program the tool does
       not list; a name of `env` outside the form of a variable (90), or a text of it or of an
       argument with NUL; a value of `put` that is neither bytes nor a folder of `dir`, or a
       folder of a root that takes writes. A program has no `PATH` unless `env` names one.
     - `Root` gets a type parameter for `readOnly`, as `Remote` has one for `public` (the
       coordinator, 2026-11-30): `root(…, { does, readOnly: true })` answers `Root<true>`, any
       other root `Root<false>`, and `Root` alone is either. `root.dir(rel)` answers a folder of
       its root, typed by it, and `put` takes only that of a root that only reads; a folder of
       any other root, of a union of both or of `Root` alone does not compile there. `rel` lies
       inside the root, walked as `root.list` walks its folder (92); a folder that is missing or
       no folder is refused at the root, and for a root at a fixed path as a bug of the install
       (96). `program.dir(rel)` is relative to the folder the program file really lies in, links
       followed; `..` is allowed, as in `'../Resources/fonts'`, since it is the author's fixed
       text; an absolute `rel` and a NUL are `DECLARATION`; a folder that is missing or no folder
       is the code `failed` at the field of the run. adx links a folder in and copies nothing.
       The type of what `dir` answers is declared and not exported.
     - `seconds` and `bytes` are whole numbers from 1 on, with no highest value of adx; `paths`
       is a list of at least one absolute path, and a bare name is `DECLARATION` until #22
       decides the lookup; the name of a program has the form of a root name (90); `as` is a
       text that is not empty; `missing`, `failed` and `timeout` are codes `code()` made. Each is
       `DECLARATION` at startup. The program is looked for at each run, not at startup, so a tool
       whose program is missing runs every other command. "A file the system can run" is a
       regular file, links followed, that the user may execute (the coordinator, 2026-11-30).
     - `schema` lists each program with its declaration: `programs: [{ program: 'soffice', as:
       'LibreOffice', paths: […], seconds: 120, bytes: 20000000 }]` (the coordinator,
       2026-11-30).
     - The messages (100; the coordinator, 2026-11-30), each at the field `at`, error output
       before plain output: `missing`: "LibreOffice is not installed: no program lies at
       <paths>"; `failed`: "LibreOffice ended with exit code 1 after 0.4 seconds and said '…'",
       "LibreOffice was ended by SIGSEGV after …", "… and left no file cv.pdf", "… and left a
       file cv.pdf of more than 20000000 bytes", "LibreOffice did not start: spawn failed with
       EACCES"; `timeout`: "LibreOffice did not end within 120 seconds and was stopped"; a run
       without text ends "and said nothing". A step of adx the system refuses, such as writing a
       file of `put`, is `SYSTEM_REFUSED` at the field. adx keeps the last mebibyte of each
       output of a program, so one that writes without end costs no more.
     - `take` is read only when it is a regular file inside the folder of the run, with no link
       at its end or on its way; anything else counts as no file. The folder of a run is
       `adx-run-…`, mode 0700, in the real temp folder of the system, under the test kit too
       (the coordinator, 2026-11-30).
     - The folder of a run is removed on every way out (the coordinator, 2026-11-30): after the run,
       after a failed run, a timeout, a refusal or a bug in between, and on a signal, whatever modes
       the program gave the folders in it: before the removal adx gives the owner the rights to
       list, write and search each folder of the tree, walked by `lstat`, so no link is followed,
       and an error at one entry ends that entry alone. A file flag the system honours, such as
       `chflags uchg`, keeps the folder, and so does a folder the program locks deeper than the
       longest path the system takes, which a walk by path does not reach (the coordinator,
       2026-11-30); the guide names both under Known limits. While a run is live, and only then, adx
       listens for SIGINT, SIGTERM and SIGHUP, the allow-list of the signals it handles: it ends the
       process group of the program, removes the folder and takes its listeners away. Its listener
       runs before every listener of the tool, so it is gone before any of them looks, and they are
       all there when adx counts them (the coordinator, 2026-11-30), and it stays first while a run
       is live, whenever the tool adds a listener, put first or not: adx puts its own first again
       once the new one stands (the coordinator, 2026-11-30). A tool that takes adx's listener away
       itself, such as with `removeAllListeners`, loses the cleanup, as a hard kill does, under
       Known limits. A tool with no listener of its own for the signal is sent the same signal
       again, so it ends as it would have without adx. A tool with one heard the signal already and
       is sent nothing; it goes on, and its next run is watched like the first, since whether a run
       is live has one source, the set of the live runs. Left when the tool itself is killed hard,
       or ended by any other signal, such as SIGQUIT: the folder in the temp folder; the program,
       which leads its own group and runs to its own end, the kit's timeout included; and for
       LibreOffice its socket in `/tmp`. The guide names the three under Known limits.
     - A run ends when the program ends or when `seconds` are over, whatever a descendant does (the
       coordinator, 2026-11-30): adx ends the process group of the program then, waits a tenth of a
       second for what was written, and reads the output no further. A child that left the group,
       such as a daemon, is not stopped and may hold the output open: it runs on. What it writes
       into the folder of the run while adx removes it keeps the folder, and the run answers
       `SYSTEM_REFUSED` (the coordinator, 2026-11-30). The guide names both under Known limits.
     - The keys of `put` are checked together before anything is written (the coordinator,
       2026-11-30): each is a place inside the folder, and a key that lies below another, such
       as `a/b` beside `a`, is `DECLARATION` whatever the order of the keys.
     - A run is not held back while adx answers a refusal (79 holds back remotes): by its
       contract it leaves nothing behind (the coordinator, 2026-11-30).
     - Two points of the second review were not discussed with the person and stay open for
       #22 of the TODO: `failed` at each run in place of the declaration, since one code per
       program cannot tell two failures with two next steps apart; and a bare name in `paths`
       as a lookup in `PATH`, since a fixed list does not find a program a package manager
       places elsewhere, which would weaken "adx looks nowhere else".
106. **The test kit stands in for a program, and may let one run** (gap 7; changes 74, see 86):
     - `fake(soffice, { 'cv.pdf': PDF })`: the files the program leaves, in the form of `put`.
       adx plays the program: it lays the files in place of the start. A fake is data, so it
       reaches a tool that runs as a program too, as the fake of a remote does.
     - `fake(soffice, exit(1, 'text'))`, `fake(soffice, 'missing')`, `fake(soffice, 'timeout')`:
       the three ways a run fails. `exit` is new, beside `reply` of a remote.
     - adx records each run a fake answered, with its `args`, as it records the requests of a
       remote.
     - Under the kit a program is closed as the network is: only its fake runs, and a program
       without one is "not probed". A test may name the programs that really run,
       `run(tool, argv, { programs: [soffice] })`, for a check against the real program. The
       probes of `conformance` do not use it.
     - The forms (the coordinator, 2026-11-30): `fake(program, leaves)` takes the files the program
       leaves as bytes by their place in the folder of the run, or `exit(code, text)`, `'missing'`
       or `'timeout'`. `Fake` is now the fake of a remote or of a program, and each `fake` answers
       the form it made, `{ remote }` or `{ program }`, so what takes the fake of a remote takes the
       kit's as it comes. `exit` answers an `Exit`, as `reply` answers a `Reply`, and `program()` a
       `Program`, as `remote()` a `Remote`: the two type names are new and public. `programs` stands
       in the options of `run` only.
     - With a fake adx still makes the folder, writes `put` and its links, lays the files of the
       fake in place of the start and reads `take` back, so a wrong `put`, or a fake that lacks
       `take`, shows in a test as it would for real. `exit(1, 'text')` plays a run that ended
       with that code and wrote that text as its error output; `'timeout'` plays a run adx
       stopped, without waiting; `'missing'` a program at none of its paths.
     - The files a fake leaves are places of the folder of the run, typed and checked as the keys of
       `put` (the coordinator, 2026-11-30): a literal that names none does not compile, and at the
       run a file outside the folder, below another file of the fake or of `put`, or at a folder of
       `put`, is `DECLARATION` in a message that names the fake of the test, not the run of the
       tool, and says which of the three it is. A fake may write a file of `put` anew, as a program
       does. `exit` takes a whole number from 0 to 255, the exit codes a process has, and so does
       the answer the kit serves; any other is no fake.
     - A fake stands for the whole program, its own folder too: under a fake, a folder of
       `program.dir` is laid as an empty folder, since the program need not be installed where
       the test runs. A folder of `root.dir` is linked in as for real (the coordinator,
       2026-11-30).
     - Under the kit, a program without a fake that the test did not name in `programs` is
       refused, `DECLARATION` with the kit's mark: "the program soffice has no fake in this
       test, and the test kit runs only its fakes: add a fake of soffice to the samples". The
       probes count such a call as "not probed", as for a remote.
     - A fake reaches a tool that runs as a program with no variable of its own: the kit serves an
       origin of its own for the fakes of programs, names it first in `ADX_FAKE_ORIGINS`, and
       answers there the route `POST /adx-kit/program/<name>` and nothing else, so the kit's route
       and the routes of the fake of a remote never share a server. That origin stands whenever the
       kit runs a tool as a program, with no fake of a program too, so the first origin of the list
       is always the kit's own and the tool asks no other. The tool posts the arguments of the run
       and reads what the fake leaves; the origin passes `KIT_ORIGIN`, as for a remote, and the
       answer a schema. The kit hears each run there, which is its record (the coordinator,
       2026-11-30).
     - The record is read as the requests of a remote are, by `conformance` alone: one line per
       run a fake answered, the key of the program and its arguments as one command line, a
       place of the folder of the run by its name in it. No public function gives a test the
       list (the coordinator, 2026-11-30).

## Clarifications

- **`--dry-run` is a core function.** adx gives it to every `effect`, for every combination of
  arguments, without code from the author, and it cannot be switched off. `read` and `list` refuse it
  as an unknown option.
- **oriko's size, counted.** At oriko 630c0b5, the parts of `cli/`, `core/` and `bin/oriko.ts` that know
  nothing of CVs have about 1,450 lines (about 950 without blank and comment lines), and about 600
  lines of tests; two counts agreed. The guide's core idea uses these numbers.

## Background

- `datadir-research.md`: how aws, kubectl, docker, gh, gcloud, npm and git keep their data folder,
  with sources. Decisions 12, 13 and 16 to 22 build on it.
- `concurrency.md` and `adx-write/`: parallel writes, the basis of 20.
