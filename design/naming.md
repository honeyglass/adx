# adx names: today, meaning, proposed name

Every name an author of a tool writes or a caller of a tool reads, with what it means or does,
and the name the research proposes. The last column is for the person: yes or no per row.

- Source: three research reports of 2026-12-07, one per area, each against a list of well-known
  projects that was fixed before the search. The reports with all sources stand in
  `naming-evidence.md` beside this file. A name the reports mark "(unverified)" does not count.
- Nothing is changed in adx yet.
- Every row with a proposed or a candidate name has the person's answer (2026-12-07), and so
  has every place of sections 9 and 10. The rows of sections 6 to 8 that have no answer keep
  their names: the projects confirm the name, no word wins, or no project has the thing.
- This file is a working list. Delete it and `naming-evidence.md` once the renaming of adx is
  done (TODO #19).

## The rule

A review of the first version found that "the word most projects use wins" gave different
results for the same count. This version applies one exact rule to every row.

- **A vote.** A project has one vote for a concept when it has a name for the thing. A project
  that has the thing but no name for it has no vote. Projects where one builds on another count
  as one vote: Node with execa and zx, JSON-RPC with MCP, jest with vitest, click with typer.
- **The same word.** Two names are the same word when they are equal without case, separators
  and a plural ending. A common short form and its long form are one word (`bool` and `boolean`,
  `ctx` and `context`, `dir` and `directory`). A name with another part, such as `maxRedirects`
  against `redirects`, is another word.
- **A word wins** when it has at least three votes and more than half of all votes, and stands
  as a name in a project that voted. A shared stem or ending is a pattern, never a winner.
- **A conflict** is a winning word that already means another thing in adx. A word adx already
  uses for the same thing is no conflict: taking it lowers the number of words.

| Result | Means | Rows |
| :-- | :-- | --: |
| rename | Another word wins, and it is free in adx | 12 |
| conflict | Another word wins, but adx uses it for another thing | 3 |
| confirmed | The word of adx wins | 30 |
| undecided | Projects have the concept, but no word wins. The name stays unless the person says otherwise | 128 |
| no comparison | No project has the concept | 61 |
| follows | The row is decided with another row | 9 |
| all | | 243 |

The votes of the renames and conflicts were counted again for this version. For the other rows
the count is the one the report states. "No comparison" and "undecided" hold several words the
person named as unusual, such as `needs`, `take`, `put`, `as`, `at`, `tell`, `fresh`, `outline`
and `look`. The person gave each its word on 2026-12-07: `needs` is `requires`, `take` and `put`
are `output` and `inputs`, `as` is `label`, `at` stays, `tell` is `step`, `fresh` is `existing`,
`outline` is `fields`, and `look` is `verify`.

## 1. Decisions that span more than one row

Each of these is one decision that moves several rows at once.

| # | Decision | What the research found | What follows from a yes | OK? |
| --: | :-- | :-- | :-- | :-- |
| 1 | `does` becomes `description` | Rename: 10 of 13 votes; the two other areas agree (2 of 3, 8 of 10) | The option `does` of `tool`, the commands and `root`, `Step.does`, `Choice.does`, the argument of `tell`, and the JSON word `does` | yes (2026-12-07) |
| 2 | The word "refused" becomes "error" | Only the text head `refused (...)` to `error (...)` has a winner (4 of 5). `Refused`, `ctx.refuse`, `issues` and the codes on `_REFUSED` are undecided: the projects share the word "error" as a part, but no one name wins | Crosses the word "refusal" used throughout (`RefusalError` in `@honeyglass/utils`). One decision for the whole family | no, "refused" stays (2026-12-07) |
| 3 | `shapes` and `shape` become `schemas` and `schema` | Rename: "schema" in 5 of 5. adx already says `schema` for the same thing (the built-in command, the exported `schema`, the code `SCHEMA`), so the word keeps one meaning | The option `shapes` of `tool`, the argument `shape` of `check`, `file.json` and `stored`, and the words `shapes` and `shape` in the answer of `schema`. Two words for one thing become one | yes (2026-12-07) |
| 4 | The code `SCHEMA` gets the name of its fault | Undecided: 8 of 9 say "invalid", but no project has one name. Candidate `INVALID_INPUT` | Stands on its own; row 3 does not need it | yes, `INVALID_INPUT` (2026-12-07) |
| 5 | `result` becomes `data` | Rename: 3 of 4 votes. JSON-RPC with MCP, the protocols agents speak, say `result` | The type `Answer` to `Result` is undecided (2 votes) and only free once the field `result` has another name | no, `result` stays: the protocols agents speak say `result` (2026-12-07) |
| 6 | `hint` stays, or becomes `suggestion` | Undecided in both places: the argument of `code()` has 2 of 3 for `suggestion`; for the JSON word the projects give a link, not a sentence | One decision for the argument, the JSON word and the text label | `hint` stays (2026-12-07) |
| 7 | A limit is named as a limit, not by its unit | `seconds` to `timeout` and `server time` to `server timeout` have a winner but are a conflict. `redirects` to `maxRedirects` and `bytes` to `maxResponseSize` are undecided (2 of 3 each) | `timeout` is a code option of `program` today. It is free once that option has another name (candidate `timedOut`, undecided) | yes for `seconds`: it becomes `timeout` in `remote` and in `program`. The three codes of `program` move into a group, `codes: { missing, failed, timeout }`, so the limit and the code both keep the word `timeout`; `timedOut` is not needed (2026-12-07). The value of `timeout` counts milliseconds, as it does in ky, axios, got and Node, so `seconds: 120` becomes `timeout: 120_000`; this changes the value an author writes, not only the name (2026-12-07). `redirects` and `bytes` stay: fewer than three votes each (2026-12-07) |
| 8 | `fake` becomes `mock` | Rename: 5 of 5 votes. The list held mocking libraries only | `fake()`, `fakes`, `Fake`, and the variables `ADX_FAKES_ONLY` and `ADX_FAKE_ORIGINS` | yes (2026-12-07) |
| 9 | `--replace` stays, or becomes `--force` | Undecided: 4 of 8, a tie. `--force` is wider in the projects | `effect({ replace })`, `invoke({ replace })`, `Written.replaces` | `--replace` stays: a tie, and `--force` is the wider word (2026-12-07) |
| 10 | "folder" or "directory" | Undecided: one project for `NOT_A_DIRECTORY`, 2 of 3 for `readDir` | The API of adx says `dir`; its codes and its prose say "folder" | "directory": the code becomes `NOT_A_DIRECTORY`, and the argument names and the texts a caller reads say "directory", so the API word `dir` and the texts are one word. `root.list` is not decided here (2026-12-07) |
| 11 | `next` means two things | Undecided: the steps after a success, and the cursor of the next page. A longer word with "next" in 5 of 8, the exact word in 2 | `Listing.next` and the JSON word `next` of a list | the cursor becomes `nextCursor`, the word of MCP; `next` stays for the steps after a success (2026-12-07) |
| 12 | "answer" becomes "output" or "response" | Rename for the two limit names: `output` 4 of 4, `response` 5 of 5 | "answer" is the word of adx in its types (`Answer`, `issueAnswer`) and its docs | yes: "output" for what the tool itself writes, "response" for what a server sends back. The type `Answer` and `issueAnswer` keep their word, with decision 5 (2026-12-07) |
| 13 | `command` in the JSON, `run` in the text (TODO #34) | No comparison: no project has a JSON field for a command to run. In text, 4 of 7 use the verb "run", inside a sentence | The research decides nothing here | the text label becomes `command`, the word of the JSON; this decides TODO #34 (2026-12-07) |
| 14 | What an option takes: `takes`, `switch`, `text` become `type`, `boolean`, `string` | Rename: 4 of 4, 4 of 4 and 5 of 5 | Also ends the double use of `text` with `--output text` | yes: `type`, `boolean`, `string` (2026-12-07) |
| 15 | What a call left: `Ran.out` and `Ran.err` become `stdout` and `stderr` | Rename: 3 of 3 votes each | `Ran.exit` to `exitCode` is undecided (1 vote of 3) | yes: `stdout` and `stderr`, beside the option `stdin` (2026-12-07) |
| 16 | A type stands in the singular; what is made from it is singular for one and plural for several | Not from the research: the person's rule of 2026-12-07. Types in the plural today: `Commands`, `Values`, `Files`, `Changes`, `Kinds`, `Samples`, and inside `Shapes` | Each of these types gets a singular name, or the name of its collection, such as `CommandTable`. A value that holds several stays in the plural, such as `commands` and `issues` | decided in two parts (2026-12-07). A type with methods takes the Go form, the method name plus "-er": `Files`, which has `write` and `update`, becomes `FileWriter`. A type that holds several data entries stays in the plural: `Commands`, `Values`, `Changes`, and inside `Shapes`, which follows decision 3 to `Schemas`. `Kinds` has methods and `Samples` is one object of options; both get their name with #22, where they may go away |
| 17 | `--json` means input in adx | Undecided: no word wins for the input (`--cli-input-json` in aws, `--input` in gh api, `-f` in kubectl). But `--json` means JSON output in gh, the npm CLI, terraform and clig.dev, and no project of the list uses it for input | An agent that knows those tools may read `--json` as "answer in JSON". A change touches every call of every tool built with adx | `--json` becomes `--input`: the name says the direction, MCP says `inputSchema` and `outputSchema`, and adx then has the pair `--input` and `--output`. adx reserves the field name `input` in place of `json`. Rule 1 of the 16 rules holds: it asks for one JSON object as the whole input, whatever the flag is called (2026-12-07) |
| 18 | One word, several meanings inside adx | Not from the research. `run`: the handler of `read` and `list`, `program.run`, `run()` of the test kit, `adxcheck run`, and the text label of an issue's command. `kind`: of a refusal, of a command, of stored data, of the place of a root. `dir`: the field schema `dir()`, `root.dir` and `program.dir`, beside `runDir` and `envDir`. `next`: row 11 | Each meaning but one would need another word. Belongs to the person's line "one word per thing" | `run` and `dir` stay: the person holds that a word may stand in several contexts, and each means one idea in its own (2026-12-07). `next` is decided in row 11, the label `run` in row 13, `kind` in row 19. What is left is searched with TODO #35 |
| 19 | `kind` of a refusal becomes `action` | Not from the research: the projects share no word (Stripe and RFC 9457 `type`, Google and k8s `reason`). The person finds that `kind` says nothing; `action` says what the value is, what the caller does next | The JSON word `kind`, the argument `kind` of `code`, the type `Kind`, and the head `refused (<kind>): <state>`. The values `fix`, `retry`, `ask` and `bug` stay. adx also has `act` and `Act`, the sender of requests inside `apply`, and the guide says "actions" for the commands of a group: both are looked at with TODO #35. The other uses of `kind` are inside adx and come with TODO #35 | yes, `action` (2026-12-07) |

## 2. Renames

Another word wins, and it is free in adx.

### Commands and what an author declares (2)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `does` | option of `tool`, `read`, `list`, `effect`; member of `Step`, `Choice`; argument of `tell` | One line that says what the thing does | `description` | cmdr: `description`, `summary` [1]; yargs: `desc`, `describe`, `description` [3]; oclif: `summary`, `description` [6]; citty: `meta.description` [14]; clip: `usage.description`, `details` [17]; Zod: `.describe()`, `.meta({ description })` [46]; MCP: `description`, `title` [48]; OAS: `summary`, `description` [56]; TF: `description` [60]; JSch: `description` [66]; cobra: `Short`, `Long` [20]; clap: `about`, arg `help` [23][24]; click: `help`, `short_help` [30]; typer: `help` [35] | 10 of 13 votes (typer builds on click and counts with it). No project uses a verb. adx fields already use Zod's `.describe()` | yes, with decision 1 |
| `shapes`, parameter `shape` | option of `tool`, parameter of `check` | Named schemas that `schema <name>` prints | `schemas` | The store: OAS `components.schemas` [56]; JSch `$defs` [67]; Zod `z.registry()` [46]. The thing: "schema" in Zod [44], MCP [48], OAS [56], JSch [67], TF [63] | The thing is "schema" in 5 of 5. adx already says `schema` for the same thing: the built-in command that prints a schema, the exported `schema` that points to it, and the code `SCHEMA`. So this is no conflict, and one word goes (the person, 2026-12-07). In Zod, `.shape` is the field map of an object | yes, with decision 3 |

### Files, roots, remotes, programs, stored data, test kit (3)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `Ran.out` | field | What the call wrote to stdout | `stdout` | Node, execa, zx, Deno, Python: `stdout` [4][36][37][5][41] | 3 of 3 votes (Node with execa and zx, Deno, Python) | yes, with decision 15 (2026-12-07) |
| `Ran.err` | field | What the call wrote to stderr | `stderr` | the same five: `stderr` | 3 of 3 votes (Node with execa and zx, Deno, Python) | yes, with decision 15 (2026-12-07) |
| `fake()`, `fakes`, `Fake` | function, option, type | Stands in for a remote or a program in a test | `mock`, `mocks`, `Mock` | undici: `MockAgent`, `MockPool` [30][31]; vitest: `vi.mock()`, `vi.fn()` [59][60]; jest: `jest.mock()`, `jest.fn()` [63][62]; nock: "mock", "interceptor" [58]; msw: "mock", "request handler" [53]; Playwright: "Mock APIs", `page.route()` [67] | 5 of 5 votes (vitest and jest count once). The list held mocking libraries only; a library that says `fake`, such as Sinon, was not on it. `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` would follow | yes, with decision 8 (2026-12-07) |

### What the caller reads or types (7)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `result` | JSON word | The payload of a success | `data` | GraphQL `data` [80]; JSON:API `data` [81]; Zod `data` [77]; JSON-RPC `result` [69]; MCP `result` with `content`, `structuredContent` [70]; Stripe, Google, k8s: the object itself | 3 of 4 votes (GraphQL, JSON:API, Zod). JSON-RPC with MCP, the protocols agents speak, say `result`. Stripe, Google and k8s have no wrapper and do not count. adx's `check()` already answers `data` | no, with decision 5 |
| `takes` | JSON word | The kind of value an option takes | `type` | docker "Type" [26]; npm `type` [22]; terraform `type` [34]; MCP `type` [72] | 4 of 4 (docker, the npm CLI, terraform, MCP). adx answers have no `type` today | yes, with decision 14 (2026-12-07) |
| `switch` | value of `takes` | An option without a value | `boolean` | docker `bool` [26]; terraform `bool` [34]; npm `Boolean` [22]; aws `(boolean)` [45,47] | 4 of 4: `bool` in 2, `boolean` in 2, one word by the short-form rule; `boolean` is the spelling of TypeScript. The hint of `UNEXPECTED_VALUE` says "switch" too | yes, with decision 14 (2026-12-07) |
| `text` | value of `takes` | An option with a string value | `string` | docker `string` [26]; kubectl `string` [12]; npm `String` [22]; aws `<string>` [40]; terraform `"string"` [34] | 5 of 5. Also ends the double use with `--output text`. The usage `--name <text>` follows | yes, with decision 14 (2026-12-07) |
| `place` (of a root) | JSON word | Where the root lies by default | `location` | docker "location" [27]; terraform "location" [35]; cargo "Location" [55]; npm "location" [22]; aws "location" [44]; git "path" [57]; gh "directory" [3]; kubectl "Default cache directory" [17] | 5 of 8. The evidence is the prose of the docs, not a field name. adx's own `envDir(variable, location)` already says `location` | yes, `location`, with row A2-11 of section 9 (2026-12-07) |
| `answer`, `server answer` | limit names | The tool's own output; what a server sends back | `output`, `server response` | Own output: gh "Output JSON" [2]; kubectl "Output format" [12]; aws "output" [39]; clig.dev "output" [1]. Server: JSON-RPC "Response object" [69]; GraphQL "response" [80]; GitHub "response" [92]; gh api "response" [4]; RFC 9457 [75] | `output` 4 of 4 (gh, kubectl, aws, clig.dev), `response` 5 of 5. adx already says `--output` and `read({ output })`. "answer" is adx's word in docs and types too | yes, with decision 12 (2026-12-07) |
| `refused (<kind>): <state>` | text label | The head of a refused call | `error (<kind>): <state>` | git `error:`, `fatal:` [66]; kubectl `error:`, "Error from server" [19]; terraform "Error:" [33]; docker "Error response from daemon:" [30]; cargo `error:` (unverified); npm `npm error` (unverified); gh: the message without a label [11] | 4 of 5 (two more are unverified and do not count). One decision with the word "refused" elsewhere, which is undecided | no, with decision 2 |

## 3. Conflicts

Another word wins, but adx already uses it for another thing.

### Files, roots, remotes, programs, stored data, test kit (2)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `seconds` | option of `remote`, `program` | Time limit of one try, or of a run | `timeout` | ky, axios, got: `timeout` [32][33][34]; undici: `headersTimeout`, `bodyTimeout` [27]; Node, execa, zx, Python: `timeout` [4][36][39][41]; Deno: `signal` [5] | 5 of 6 votes (ky, axios, got, Node with execa and zx, Python). With `program › timeout`, a code option. The value there is in milliseconds, in Python in seconds | yes, with decision 7; the value counts milliseconds (2026-12-07) |
| `program(name, …)`, `Program`, `tool › programs` | function, type | Declares an external executable the tool runs | `command` | Node: `command` (`spawn`), `file` (`execFile`) [4]; Deno: `Deno.Command` [5]; zx: "command" [39]; Python: "command" [41]; execa: `file` [36] | 3 of 3 votes (Node with execa and zx, Deno, Python). With adx's commands (`Command`, `commands`, `step.command`) | no, it stays: `command` is a command of the tool in adx (2026-12-07) |

### What the caller reads or types (1)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `server time` | limit name | The longest one try may take | `server timeout` | kubectl `--request-timeout` [17]; aws `--cli-read-timeout` [40]; npm `fetch-timeout` [22]; cargo `http.timeout` [56]; Node `ETIMEDOUT` [82] | 5 of 5. `timeout` is an option of `program` today. Decided with `seconds` | yes, with decision 7 (2026-12-07) |

## 4. Undecided, with a candidate

No word wins, but the research names a candidate. The name stays unless the person says otherwise.

### Commands and what an author declares (4)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| argument `hint` of `code` | argument | A sentence that says how to fix the issue | `suggestion` | oclif: `suggestions` [6][9]; clap: `ContextKind::Suggested`, printed as `tip:` [26][27]; TF: `Detail` [61]. Near (generated "did you mean"): cmdr `showSuggestionAfterError` [1]; cobra `SuggestFor` [20]; yargs `recommendCommands` [3] | 2 of 3: fewer than three votes for the word. In 4 projects "hint" means non-binding metadata. The JSON word `hint` is undecided too | no, with decision 6 |
| `Refused` | class | The error a handler returns or throws; carries the issues | a class named `<X>Error` | Zod: `ZodError` [44]; cmdr: `CommanderError` [1]; yargs: `YError` [5]; oclif: `CLIError` [9]; citty: `CLIError` [16]; clip: `UsageError` [19]; clap: `Error` [26]; MCP SDK: `ProtocolError`, before `McpError` [54]; click: `ClickException` [31]; typer: `typer.Exit` [39] | 8 of 10 share the ending `Error`, but no one name has a majority (`<Lib>Error` in 3, `CLIError` in 2). A pattern, not a name. Crosses the word "refusal" (`RefusalError` in `@honeyglass/utils`) | no, with decision 2 |
| ctx `refuse` | handler context | Makes the refusal a handler or a source returns | `error` | cmdr: `program.error()` [1][2]; oclif: `this.error()` [6]; clap: `cmd.error()` [23]; TF: `Diagnostics.AddError()` [62]; MCP: `isError: true` [53][54]; click: `ctx.fail()` [30]; Zod: `ctx.addIssue()` [43] | The method name `error()` in 3 of 7, not more than half; the word "error" in 5 of 7 is a pattern. One decision with `Refused` | no, with decision 2 |
| `Answer` | type | The JSON a call answers | `Result` | MCP: `CallToolResult` [48]; click: `Result` [34]; typer: `result` [38]; OAS: Response Object [56] | 2 votes (MCP `CallToolResult`, click `Result`; typer builds on click): fewer than three. The word would also collide with `Answer.result` | no, with decision 5 |

### Files, roots, remotes, programs, stored data, test kit (7)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `root.list(folder, suffix, { at, as })` | method | The entries of one folder whose names end in the suffix | `readDir` | Node: `readdir()` [1]; Deno: `readDir()` [5]; Web FS: `values()`, `entries()` [11]; Bun: points to `readdir` of `node:fs` [9] | 2 of 3 (Node, Deno): fewer than three votes. Bun has no word of its own. Today `list` is also the command kind `list()` | no, it stays: fewer than three votes. The argument `folder` becomes `dir` and the option `as` becomes `label`, with rows A2-6 and A2-3 of section 9 (2026-12-07) |
| `stored.from(version, shape, up)` | method | Declares an older format and the step that converts it up | `migrate` | Redux Persist: `migrate`, `createMigrate(migrations)` [51]; Prisma: "migration", `prisma migrate` [45]; Dexie: `.upgrade(fn)` [48]; Zod: none | 2 of 3 (Redux Persist, Prisma): fewer than three votes | yes, `migrate`: the word developers know for it, although 2 of 3 votes is no result of the count; `from` says little and is also the second argument of `root` (2026-12-07) |
| `redirects` | option of `remote` | Most redirects followed | `maxRedirects` | axios: `maxRedirects` [33]; got: `maxRedirects` [34]; undici: `maxRedirections` [29]; Fetch, ky: `redirect: 'follow' \| 'error' \| 'manual'`, no count [23][32] | 2 of 3 (axios, got; undici says `maxRedirections`): fewer than three votes | no, it stays, with decision 7 (2026-12-07) |
| `bytes` | option of `remote` | Largest answer | `maxResponseSize` | ky: `maxResponseSize` [32]; undici: `maxResponseSize` [28]; axios: `maxContentLength` [33]; got, Fetch: none | 2 of 3 (ky, undici; axios says `maxContentLength`): fewer than three votes | no, it stays, with decision 7 (2026-12-07) |
| `timeout` | option of `program` (a code) | Code when the run takes too long | `timedOut` | Node: `subprocess.timedOut`, `error.timedOut` [4]; execa: `error.timedOut` [36]; Python: `TimeoutExpired` [41] | 1 vote of 2: execa builds on Node and counts with it; Python says `TimeoutExpired`. There `timeout` is the limit and `timedOut` the outcome | no, with decision 7: it stays `timeout`, inside the group `codes` (2026-12-07) |
| `Ran.exit` | field | The exit code | `exitCode` | Node: `subprocess.exitCode` [4]; execa: `exitCode` [36]; zx: `exitCode` [37]; Deno: `code` [5]; Python: `returncode` [41] | 1 vote of 3: Node, execa and zx count once; Deno says `code`, Python `returncode` | `exitCode`, with row A2-8 of section 9 (2026-12-07) |
| `stdin` | option of `run` | The text piped in, or `null` | `input` | Node (`spawnSync`), execa, Python: `input` [4][36][41]; `stdin` there sets up the stream; Deno: `stdin: 'piped'` [5] | 2 votes (Node with execa, Python): fewer than three. The word would also collide with `input` of a command | no, it stays, beside `stdout` and `stderr` (2026-12-07) |

### What the caller reads or types (7)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `--replace` | switch | Lets a write replace an existing file | `--force` | git `-f, --force` [59]; npm `--force` [22]; cargo `-f, --force` [52]; clig.dev `-f, --force` [1]; terraform `-force-copy` [37]; kubectl `--overwrite` (label), `--force` (replace) [15,14]; gh `--clobber` [7,8]; aws `--no-overwrite`, overwrites by default [46]; docker cp: no flag, overwrites [28] | 4 of 8, a tie. `--force` is wider in the projects (any safety check); the narrow words are `--overwrite` and `--clobber` | no, it stays, with decision 9 (2026-12-07) |
| start answer (tool alone), group alone | built-in answer | Name, version, does, commands, first steps | help | clig.dev "concise help text" [1]; git: common commands [64]; npm "Usage:" [24]; terraform "Usage:" [36]; docker usage template [29]; gh help [9,10] | `help` 3 of 6, `usage` 3 of 6, a tie. A docs term only; nobody types it. In adx `--help` already means "what one command takes" | it stays: a word of the docs that nobody types (2026-12-07) |
| `SCHEMA` | code | The input fails the schema | `INVALID_INPUT` | JSON-RPC "Invalid params" [69]; MCP `INVALID_PARAMS` [72]; Google `INVALID_ARGUMENT` [87]; Stripe `invalid_request_error` [83]; GitHub `invalid`, "Validation Failed" [92]; k8s `Invalid` [95]; Node `ERR_INVALID_ARG_VALUE` [82]; Zod message "Invalid input" [78]; RFC 9457 "validation-error" [75] | 8 of 9 share the word "invalid", but no project has this name; a pattern, not a name. `SCHEMA` names the checker, the other codes name the fault | yes, with decision 4 |
| `NOT_A_FOLDER` | code | The entry is no folder | `NOT_A_DIRECTORY` | Node `ENOTDIR` "Not a directory" [82] | One project has the code (Node `ENOTDIR`). "directory" is the word of git, cargo, gh, kubectl and terraform; the npm CLI and docker cp say "folder". Decide folder against directory once | yes, with decision 10 (2026-12-07) |
| `SYSTEM_REFUSED` | code | A system error at a file of the tool | `SYSTEM_ERROR` | Node `SystemError`, `ERR_SYSTEM_ERROR` [82]; sysexits `EX_OSERR` "system error", `EX_IOERR` [98]; k8s `StorageReadError` [95] | 2 of 3: fewer than three votes | no, with decision 2 |
| `UNKNOWN_ERROR` | code | Any other error, a bug | `INTERNAL_ERROR` | JSON-RPC "Internal error" [69]; MCP `INTERNAL_ERROR` [72]; Google `INTERNAL` and `UNKNOWN` [87]; k8s `InternalError` and `Unknown` [95]; sysexits `EX_SOFTWARE` "internal software error" [98]; Stripe `api_error` [83] | The exact name in 2 of 5 votes (JSON-RPC with MCP, k8s); "internal" as a part in 4 of 5. Google's `UNKNOWN` is closer in meaning | yes, `INTERNAL_ERROR`, with row C-2 of section 10 (2026-12-07) |
| `issues` | JSON word | The problems of a refusal | `errors` | GraphQL `errors` [80]; JSON:API `errors` [81]; GitHub `errors` [92]; RFC 9457 `errors` (example) [75]; Zod `issues` [76]; k8s `causes` [94]; Google `details`, `field_violations` [86,88]; JSON-RPC, Stripe: one `error` [69,83] | 3 of 6 votes, a tie (GraphQL, JSON:API, GitHub). RFC 9457 has `errors` only in an example; JSON-RPC and Stripe have one `error` and no list. Zod, which adx builds on, says `issues` | no, with decision 2 |

## 5. Rows that follow another row

Each is decided with the row its note names.

### Commands and what an author declares (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `Global` | type | What `global()` returns |  | Follows `global` | it stays, as `global` does (2026-12-07) |
| `Needs`, `After`, `Hint`, `Tool` | types | What `needs()`, `after()`, `hint()`, `tool()` return |  | Each follows its function | `Needs` becomes `Requirement`, the noun to `requires`; the three others follow their functions unchanged (2026-12-07) |
| `Listing.next` | member | Cursor of the following page | `nextCursor` | Follows `next` (list) of the caller area, which is undecided. Only MCP has pages here; it says `nextCursor` | yes, with decision 11 (2026-12-07) |

### Files, roots, remotes, programs, stored data, test kit (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `does` | option of `root` | One line on what the root holds | `description` | Follows `does` of the commands. Here 2 of 3 (Web FS, Zod) | yes, with decision 1 |
| `shape` | argument of `file.json`, `stored`, `stored.from` | The Zod schema of the content | `schema` | Follows `shapes` of the commands (rename). Here 2 of 3 | yes, with decision 3 |
| `'missing'`, `'timeout'` | values of `fake(program, …)` | How a faked run fails |  | Follow `program › missing` and `program › timeout` | they stay: the codes keep their names, inside the group `codes`, with decision 7 (2026-12-07) |

### What the caller reads or types (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `does` (step, command, option, value, root, kind, limit) | JSON word | What a thing does | `description` | Follows `does` of the commands. Here 8 of 10 | yes, with decision 1 |
| `shapes`, `shape` | JSON word | Named schemas that `schema <name>` prints | `schemas` | Follows `shapes` of the commands (rename) | yes, with decision 3 |
| `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` | variables | Set by the test kit: close network and programs; the origins of the fakes |  | Follows `fake`. Prefix and form match the projects (`GIT_`, `DOCKER_`, `CARGO_`). git marks test-only variables with `TEST` | yes, with decision 8: `ADX_MOCKS_ONLY`, `ADX_MOCK_ORIGINS` (2026-12-07) |

## 6. Confirmed

The word of adx wins: at least three votes, and more than half.

### Commands and what an author declares (7)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `name`, `version` | options of `tool` | Name and version of the tool | Same words in 5 of 6 | |
| `commands`, `Commands` | option of `tool`, type | The command table; a nested table is a group | 5 of 8. A group is a "topic" in oclif [11] and a `Group` in click [30] | |
| `example` | option of commands and of `global` | An example input | 7 of 7 | |
| handler `ctx` | second argument of a handler | What adx hands a handler beside the input | A parameter name only; 4 of 4 say "context" | |
| `code` | function | Declares a code with name, kind and hint | 5 of 7 | |
| `command.name` | member | The words that call the command | 5 of 6 | |
| `Command`, `ListCommand` | types | A command as a value | 6 of 7 | |

### Files, roots, remotes, programs, stored data, test kit (10)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `name` (of `root`, `stored`, `remote`, `program`) | argument, property | The name the thing is declared under | Matches | |
| `cwd` | constant (root source); option of `run` | The working directory | Matches. #26? as a source | |
| `dir(roots, { as })`, `Dir` | field schema, type | Path field of a folder; the handler gets a `Dir` | Matches. adx's codes and prose say "folder" (`NOT_A_FOLDER`, argument `folder`) | |
| `file.exists` | property | Whether the file is there | Matches | |
| `file.json(limit, shape)` | method | Reads JSON, checked by a schema | Matches | |
| `files.write(file, data, { mode })` | method | Stages the write of a whole file | `write` in all four; `data`, `mode` match | |
| `remote.get`, `.post`, `.put`, `.patch`, `.delete` | methods | Read at once, or build a request | Matches | |
| `body` | argument of `post`, `put`, `patch` | The JSON body | Matches | |
| `args` | option of `program.run` | The arguments | Matches | |
| `env` | option of `program.run`, `run`, `invoke`; `--env` | The only variables the run gets | Matches. "Only these" is execa `extendEnv: false`, Deno `clearEnv` [36][5] | |

### What the caller reads or types (13)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `--json -` | option value | Reads the object from stdin | 5 of 5 | `--input -`, with decision 17 (2026-12-07) |
| `--help` | switch | Shows what the command takes | 8 of 9 | |
| `--dry-run` | switch | Runs `plan` only, changes nothing | 7 of 8 | |
| `--<root> <folder>` | option | Moves a root; wins over its variable | Each project names the option after the thing, and pairs it with a variable as adx does (`--git-dir` and `GIT_DIR`) | |
| `--version` | option | Answers the version | 9 of 9 | |
| `ALREADY_EXISTS` | code | A write would replace a file | 4 of 5 | |
| `code` (issue, `codes`) | JSON word | The name of the code | 8 of 10 | |
| `message` (issue) | JSON word | What went wrong | 7 of 9 | |
| `commands`, `command`; label `Commands:` | JSON word, text label | The commands of the tool | 6 of 7 | |
| `option`, `options` | JSON word, text label | The `--name` form | 6 of 8 | |
| `values`, `value` (option alone) | JSON word, text label | The values an option takes | 3 of 4 | |
| `variables`, `variable` | JSON word | The environment variables the tool reads | adx itself has two words: `variable` here, `ENV_MISSING` and `--env` elsewhere | both stay, with row A1-4 of section 9 (2026-12-07) |
| `example` | text label | The example input in help | Same word, plural there | |

## 7. Undecided, without a candidate

Projects have the concept, but no word wins.

### Commands and what an author declares (27)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `tool` | function | Declares the whole CLI: name, version, commands | No majority (a root "command" in 4 of 10). MCP's `Tool` is one operation, which adx calls a command | |
| `tool.main()` | method | Runs one call from argv | No majority | |
| `read`, `list`, `effect` | functions | The three kinds of command: answers data, answers pages, changes something | Only 3 projects have kinds, with no shared word. `read` and `list` occur in MCP; `effect` has no counterpart in the list | |
| `global` | function | Declares the input every command shares | `global` in 3 of 6 identifiers, and in cobra's prose | |
| `input` | option of commands and of `global` | Zod object of the fields | No majority | |
| `output` | option of `read` | Schema of the answer | 2 projects, no shared word; MCP agrees | |
| `values`, `Values` | option of commands and of `global`, type | Per field, where its allowed values come from; a value outside is refused | No majority (choices 4, enum 3, options 2 of 12) | |
| `Source` | type | Function that lists the values of a field, from the input known so far | All 6 say "complete", but for a suggestion that is not enforced; adx refuses a value outside the list (docs/guide.md:232). Whether that is the same concept is the person's call. "source" also names `RootSource` | |
| `Choice` (`value`, `does`) | type | One listed value and what it is | No majority. `does` follows the rename to `description` | `PossibleValue`, with row A1-14 of section 9: the word "choice" goes (2026-12-07) |
| `check` | option of a command | A rule across fields; answers issues | No majority (check 2, validate 2, callback 1, refine 1) | |
| `check` | function | Checks a part of the input against a schema in the handler; answers `{ data, issues }` | 2 projects, two words. Same word as the option above | |
| `run` | option of `read`, `list` | The handler | No majority (`run` 3 of 8) | |
| `text` | option of commands | Renders the result as text | 2 projects, no shared word | |
| `item`, `ListCommand.item`, `Listing.items` | option of `list`, members | Schema of one item; the items of a page | 2 of 3 | |
| `pageSize`, `Page.size` | option of `list`, member | Items per page | 1 project; same words | |
| `Page.cursor`, ctx `page` | member, handler context | The page the call asks for | 1 project; same word | |
| `Listing.total` | member | Count of all items |  | |
| `Page`, `Listing` | types | The page asked for; the page answered | 1 project | |
| `plan`, `apply` | options of `effect` | Check and stage; then the send or other effect | Only TF has the pair, with the same words | |
| ctx `planned` | handler context of `apply` | What `plan` answered |  | |
| `Code`, `code.at`, `code.issue` | type, methods | Make an issue at a field, a place below it, a root, or at no field | No majority. `path` matches Zod and TF | |
| `Issue` (`code`, `path`) | class | One problem of a refusal | No majority. Members equal Zod's | |
| `issueAnswer` | function | An issue as the answer JSON writes it | 2 projects, no shared word. Depends on `Answer`. #22? | |
| `atField` | function | The same issue at another field path | No majority. adx says "field" in the name and `path` in the argument. #22? | |
| `command.invoke`, `InvokeOptions` | method, type | Runs the command in the process, for a test | No majority (run 3, invoke 2 of 9) | |
| `ReadSpec`, `ListSpec`, `EffectSpec`, `ToolSpec` | types | The object a declaration takes | No majority | |
| `Field` | type | The name of one field of the input | No majority | |

### Files, roots, remotes, programs, stored data, test kit (44)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `root` , `Root` | function, type | A named folder the tool may use; every path is checked to stay inside it | Three projects, three words | |
| `from` | 2nd argument of `root` | Where the root lies: a `RootSource` or an absolute path | No majority. #26? | |
| `readOnly` | option of `root` | adx stages no write into the root | No majority | |
| `envDir(variable, location?)` | function, root source | Folder from `--<root>`, else the variable, else `location`, else `~/.<tool>` | No majority. #26? | |
| `variable` | argument of `envDir`, `envUrl`, `bearer` | Name of the environment variable | No majority for a parameter name | |
| `marker(file)` | function, root source | Nearest folder upward from the working directory that holds the file | Two projects, two words. #26? | |
| `inFile(roots, { as })` | field schema | Path field of a file to read | No majority | |
| `outFile(root, { as })` | field schema | Path field of a file to write | One project | |
| `as` | option of `dir`, `inFile`, `outFile`, `root.file`, `root.list`, `remote`, `program` | The word a message names the thing by | No majority. `check(..., { as })` means something else in adx. #22? | `label`, with row A2-3 of section 9 (2026-12-07) |
| `at` | option of `root.file`, `root.list`, public `get`, `program.run` | The input field (or root) a refusal is reported at | One project; its word `path` is `issue.path` in adx. #22? | it stays, with row A2-2 of section 9 (2026-12-07) |
| `root.file(rel, { at, as })` | method | A file of the root by its path; nothing is read yet | `open` 2 of 4, no majority. Bun's lazy `file` is the same idea | |
| `rel` (`file.rel`, `dir.rel`, argument) | property, argument | Path relative to the root | `path` 2 of 4, and `path` is taken (`issue.path`). No project shortens to `rel` | `path`, with row A2-6 of section 9 (2026-12-07) |
| `suffix` | argument of `root.list`, `dir.walk` | The end of the names, such as `.json` | No majority: Node uses both words | |
| `file.stem` | property | Name without the suffix | One project; `name` is taken | |
| `root.dir(rel)` | method | A folder of the root, for a program run to link in | No majority. Answers no `Dir`, unlike `dir()`. #22? | |
| `file.text(limit)` | method | Reads the file as text | Matches | |
| `file.bytes(limit)` | method | Reads the file as bytes | 2 against 2 | |
| `dir.walk(suffix?)` | method | Every entry below the folder | 1 against 1 | |
| `File` | type | A file as a handler reads it | No majority. `File` is also a global type with other members | |
| `Written` with `file`, `bytes`, `replaces`, `unchanged`, `changes` | type, fields | What a staged write reports | No majority | |
| `stored(name, version, shape)`, `Stored` | function, type | A kind of kept data with the number of its format and its schema | No majority for the function | |
| `version` (argument, `stored.version`, key in the file) | argument, property | The number of the current format | Matches | |
| `stored.stringify(value)`, `stored.parse(text)` | methods | Writes one item as JSON text with its version; reads one | Same words as got and ky. Zod's `.parse()` takes a value, not text | |
| `remote(name, …)`, `Remote` | function, type | Declares one server (address, token, limits), or the open web | `create` 2 of 4. "instance" means an instance of the library and names no server | |
| `url` | option of `remote` | Base address of the server | `baseUrl` 2 of 4, no majority. In Fetch, axios and got `url` is the address of one request [24][33][34] | |
| `auth`, `Auth` | option, type | The token of the remote | No majority. #22? for the type | |
| `bearer(variable)` | function | Token from a variable, sent as `Authorization: Bearer` | "Bearer" is the word both use | |
| `path` | argument of the five | Path parts below the address | No majority | |
| `answer` | argument of `get`, `act.send` | Zod schema of the body, or `'bytes'`, `'text'` | 2 against 2. All five say "response" where adx says "answer" (other slice) | yes, with decision 12: `response` (2026-12-07) |
| `query` | option of `get` | Query values | `searchParams` 2 of 4 | |
| `Request`, `request.method` | type, property | A built request that is not yet sent | Matches; hides the global `Request` where imported | |
| `act.send(label, request, answer)`, `Act` | method, type | Sends a built request inside `apply` | `request` 2 of 5. #22? for `Act` | |
| `missing` | option of `program` (a code) | Code when the program is at none of its paths | No majority. adx's own codes say `…_NOT_FOUND` | |
| `failed` | option of `program` (a code) | Code when the run fails | No majority. `failed` is also an exported function and an adxcheck status | |
| `program.run({ … })` | method | Runs the program in a fresh folder | No majority | |
| `run(tool, argv, options)` | function, test kit | One whole call of a tool inside the test process | One project. Fifth use of `run` in adx | |
| `Ran` | type | What a call left | No majority | |
| `programs` | option of `run` | Programs that really run instead of their fake | All three are about the network; 2 of 3 share a word that does not fit a program | |
| `routes` | argument of `fake` | Table `METHOD /path` to an answer | `intercept` 2 of 4 | |
| `reply(status, body?, headers?)`, `Reply`, `Reply.status` | function, type | The answer of a faked route with a status | `reply` 2 of 4, the others differ | it stays, with row D-6 of section 9 (2026-12-07) |
| `Samples` | type | `fakes`, `env`, `seed`, `skillFile` | One project. #22? (`Samples` beside `RunOptions`) | |
| `RunOptions` | type | What `run` takes | Matches the pattern | |
| `seed`, `--seed ROOT=folder` | option | One folder of files per root, copied in before the call | No majority | |
| `adxcheck report`, `adxcheck run` | commands of the bin | One line per rule, exit 0; or a refusal per broken rule | No majority | |

### What the caller reads or types (39)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `--json <object>` | option | The whole input of a command as one JSON object | No majority. But `--json` means JSON output in gh [2], npm [22], terraform (`-json`) [32] and clig.dev [1]; no project uses it for input | `--input <object>`, with decision 17 (2026-12-07) |
| `--output text` or `json` | option | Forces the form of the answer | No majority: `--json` as a switch 4 of 9, `--output` 2, `--format` 2. clig.dev lists `-o, --output` as "Output file" | |
| `--page <cursor>` | option | The page the previous answer named | No majority ("page" 3 of 8) | it stays, with row D-5 of section 9 (2026-12-07) |
| `--fields a,b` | option | Cuts the answer to fields | No majority; gh and JSON:API say "fields" | |
| `--fields` alone, `--<field>` alone | call | Lists the fields of the answer, or the values of a field | Only gh has the CLI form, and it works the same way | |
| `schema` | built-in command | Overview of the tool as JSON | No majority; "schema" is the word of terraform and MCP | |
| `schema <command>`, `schema <shape>` | built-in command | Input of one command; JSON Schema of one shape | No majority | |
| `UNKNOWN_COMMAND` | code | A word that is no command | No majority | |
| `UNKNOWN_OPTION` | code | An option the command does not take | "unknown" 3 of 4 | |
| `UNEXPECTED_ARGUMENT`, `UNEXPECTED_VALUE`, `MISSING_VALUE` | codes | A stray word; a switch with a value; an option without one | Only Node has all three; the words agree | |
| `MISSING_INPUT` | code | `--json -` with nothing piped in | "missing" 3 of 4 | |
| `INVALID_JSON` | code | `--json` holds no JSON object | No majority | |
| `INPUT_TOO_LARGE` | code | stdin or a file past its limit | "too large" 2 of 3 | |
| `NOT_IN_LIST` | code | A value outside the list of its option | Only Zod has a code of its own; the others fold it into "invalid" | |
| `FILE_NOT_FOUND`, `ROOT_NOT_FOUND` | codes | A missing file; a root folder that is not there | "not found" 3 of 5 | |
| `NOT_A_FILE` | code | The entry is no regular file | One project | |
| `ACCESS_REFUSED` | code | The server answered 401 or 403 | No one word: every project keeps 401 and 403 apart. None says "refused" | |
| `STORED_INVALID` | code | A stored file fails its schema | No majority | |
| `NETWORK_FAILED` | code | The server was not reached | No majority | |
| `SERVER_BUSY` | code | Status 408, 429, 502, 503 or 504 | Projects split by status; "unavailable" is the nearest shared word | |
| exit 0, 1, 2 | exit codes | Success; refusal; bug | 0 and 1 agree everywhere. 2 means something else in each tool; none uses it for a bug | |
| `ok` | JSON word | Success or refusal | No shared word | |
| `kind` | JSON word | The class of a refusal | No majority. k8s uses `kind` for the type of an object [94] | `action`, with decision 19 (2026-12-07) |
| `path` (issue) | JSON word | Where the issue stands | No majority. Zod and GraphQL use an array; adx a dotted string, as Google's `field` | |
| `hint` (issue, `codes`); text label `hint` | JSON word, text label | What to do about it | Projects give a link, not a sentence. git is the only one with the label, and it says `hint` | stays, with decision 6 |
| `fields`, `field` (help) | JSON word | The named inputs of a command | No majority (field 3, param 3) | |
| `number`, `json` | values of `takes` | A number; a field of `--json` only | No majority | |
| `required`, `default` | JSON word, text note | A field must be given; its default |  | |
| `repeats`; note `again for more` | JSON word, text note | The option may be given more than once | No shared word for the key. The phrase is "multiple times" in 2 of 3 | the note becomes `repeats`, with row A2-10 of section 9 (2026-12-07) |
| `roots`, `root` | JSON word | The folders the tool may use | MCP uses the same word for the same idea | |
| `remotes` | JSON word | The servers the tool talks to | No majority | |
| `most` (of a limit) | JSON word | The number of the limit | No majority (max 3, limit 3); `limit` is taken by the name of the limit | |
| `server retries`, `server pause`, `server redirects`, `stdin`, `page`, `list`, `changes`, `changes file`, `name` | limit names | The other limits | "retries" agrees. No majority for "pause" (backoff 2, delay 1) | |
| `pageSize` | JSON word | Items per page | 4 of 8 | |
| `items` (list) | JSON word | The items of one page | No majority | |
| `next` (list) | JSON word | The cursor of the next page | 5 of 8 have "next"; no majority for one longer word. Same word as the steps of the answer | yes, with decision 11: `nextCursor` (2026-12-07) |
| `total` (list) | JSON word | The count of all items | 3 of 4 have "total" | |
| `file`, `bytes`, `replaces`, `unchanged`, `changes`, `added`, `changed`, `removed`, `more` | JSON words of a write | What a write did | added 3 of 4; changed and removed 2 of 4; `unchanged` as kubectl. `more`, `replaces`: no comparison | |
| `<CODE> at <path>` | text label | The head of an issue | One project, same word | |

## 8. No comparison

No project of the list has the concept. The research decides nothing; the person may still want another word.

### Commands and what an author declares (27)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `Kinds` | type | The three makers typed for one global input | #22? | |
| `global` (`GlobalUse`) | option of a command | `false`, or some global fields made optional | #22? | |
| `after` | function | Next-step suggestions for a command, declared at the tool | In 5 projects "post" or "after" names code that runs after a command: cmdr `postAction` [1], cobra `PostRun` [20], oclif `postrun` [12], citty `cleanup` [14], click `result_callback` [30]. #22? | |
| `next` | option of a command and of `tool` | The steps after a success | `next` is also the cursor in `Listing.next` | it stays, with decision 11 (2026-12-07) |
| `hint` | function | Names the command that helps with one code | It fills the issue's `command`, not its `hint`. #22? | |
| `hints` | option of `tool` | The list of `hint()` values | Follows `hint()` | |
| `tell` | function | A step for the person: text, no command | #22? | `step`: the word adx has for the same thing, beside `command.step()`; both answer a `Step`. #22 may still drop the function (2026-12-07) |
| `schema`, `schema.step` | const, method | A step to the built-in `schema` command | No project has such a step. The word "schema" itself is that of Zod, MCP, OpenAPI and Terraform. #22? | |
| `start` | option of `tool` | First steps of the answer when the tool is called alone |  | |
| `skill` | option of `tool` | Name of the agent skill |  | |
| `needs` | function | A source answers: these fields first | `needs` is also a method of `CommandStep` with another meaning | `requires`: the usual word, and the word clap has for an argument that requires another (`Arg::requires`); one project, so not a result of the count (2026-12-07) |
| `fresh`, `Fresh` | function, type | Source of a new name: answers the names taken |  | `existing` and `Existing`: the names that already exist, the word of the code `ALREADY_EXISTS`. The word `taken` a caller reads for the same list follows and becomes `existing`. The person found `taken` as odd as `fresh` (2026-12-07) |
| `keyOf`, `detailOf`, `ListRef` | functions, type | The field takes a key of a list command; `detailOf` also marks the one-item command | #22? (one function with a role) | |
| `key` | option of `list` | The field that names an item |  | |
| `outline` | option of `list` | The fields a page shows by default | #22? | `fields`: the caller changes the same choice with `--fields`, so author and caller have one word; like `pageSize` it names the default without saying so (2026-12-07) |
| `paged` | function | Cuts one page out of a whole array | #22? | |
| `replace` | option of `effect` | `false` or `'always'` for `--replace` |  | |
| `look` | option of `effect` | The call that shows whether a send took effect | 1 project. #22? | `verify`: the usual word for looking whether a send took effect, beside `plan` and `apply`; `check` is taken in the same spec, and `refresh` of Terraform means reading the state again (2026-12-07) |
| ctx `act` | handler context of `apply` | The sender of `apply` |  | |
| ctx `files` | handler context of `plan` | The staged writes | Type `Files` is another slice | |
| `Kind`, argument `kind` of `code` | type | Who acts next: `fix`, `retry`, `ask`, `bug` | adx uses "kind" for four things, and `Kinds` means command kinds | `Action` and `action`, with decision 19 (2026-12-07) |
| `issue.command(step)` | method | The issue with a step of its own |  | |
| `failed` | function | Any error as a refusal with a sentence on the state left | `failed` is also an option of `program` and a status of adxcheck | |
| `status` | function | HTTP status of the first HTTP answer in an error chain | #22? | |
| `command.step`, `Step`, `CommandStep`, `step.command` | method, types, member | A suggested next call of a command | 1 project | |
| `step.needs`, `step.carry`, `step.lists` | methods | Fields left open, fields carried over, the field whose values the step lists |  | |
| `Entry` | type | A command as the command table sees it | #22? | |

### Files, roots, remotes, programs, stored data, test kit (22)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `RootSource` | type | Brand of what `envDir`, `marker`, `cwd` return | #26? | |
| `id()` | field schema | String of letters, digits, `-`, `_` | In Dexie `id` is a key; adx's `id()` only limits the characters | |
| `multiline()` | field schema | String that may hold line breaks and tabs | #22? | |
| `limit` | argument of `text`, `bytes`, `json`, `files.update` | Most bytes to read | The same idea is the option `bytes` on `remote` and `program` | it stays, with row A2-1 of section 9 (2026-12-07) |
| `files.update(file, limit, change)` | method | Stages a change of the old text by a function |  | |
| `Files` | type | The writes of a plan (`ctx.files`) |  | `FileWriter`, with decision 16 (2026-12-07) |
| `Changes` with `added`, `changed`, `removed`, `more` | type, fields | JSON paths or lines a replace changes |  | the plural stays, with decision 16 (2026-12-07) |
| `envUrl(variable, fallback, hosts?)` | function | Address from a variable, with a fallback and allowed hosts | #22? | |
| `public` | option of `remote` | The open web: any address a field names, `get` only |  | |
| `on` | option of `get` | Maps a status to the value `get` answers instead of failing | In got `on` registers a listener (`stream.on('response', …)`) [35] | |
| `paths` | option of `program` | Absolute paths to look at, in order |  | |
| `bytes` | option of `program` | Most bytes read back of `take` | adx caps a file, not stdout | |
| `put` | option of `program.run` | Files written and folders linked in before the start |  | `inputs`: the person's choice among three; the coordinator named Turborepo, Nx and Gradle for the pair from memory, not from a fetched source (2026-12-07) |
| `take` | option of `program.run` | The file whose bytes the run answers |  | `output`, one file, beside `inputs`: the person's choice among three; the coordinator named Turborepo, Nx and Gradle for the pair from memory, not from a fetched source (2026-12-07) |
| `program.dir(rel)` | method | A folder beside the program | Third meaning of `dir`. #22? | |
| `runDir(rel?)` | function | A place inside the fresh folder a run starts in | `cwd` is taken (root source). #22? | |
| `tty` | option of `run` | Whether stdout is a terminal |  | |
| `exit(code, text?)`, `Exit`, `Exit.code` | function, type | A faked run that ends with an exit code and an error text | In Node `process.exit(code)` ends the process [3]. adx has two types `Exit` (src/core/answer.ts:29, src/program/fake.ts:19) | they stay; the parameter `text` becomes `stderr`. The other type `Exit` becomes `ExitCode`, with row A2-8 of section 9 (2026-12-07) |
| `conformance(t, target, samples)` | function | The checks of the Agent DX rules, one subtest each |  | |
| `Checked` | type | A tool `tool()` made, as `run` takes it | #22? | it goes, with row A2-9 of section 9 (2026-12-07) |
| `skillFile`, `--skill-file` | option | The SKILL.md to check |  | |
| `dryRun`, `replace` | options of `invoke` | Dry run, and letting a write replace a file | Decide with `--dry-run`, `--replace` (other slice) | |

### What the caller reads or types (12)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `PATH_REFUSED` | code | The system refuses a path the caller chose (EACCES, EPERM, ENOENT, ENOTDIR, EROFS) | The code spans five system errors; no project has one name for that set. For a missing right alone the word is "permission denied" | |
| `URL_NOT_ALLOWED` | code | An address adx does not send to | Projects have "invalid URL" for a malformed one, nothing for an allow-list | |
| `ENV_MISSING` | code | A variable the tool reads is not set | No project has a code for it | |
| `OPTION_BEFORE_COMMAND`, `REPEATED_OPTION`, `PATH_OUTSIDE`, `NEWER_VERSION`, `DECLARATION`, `REMOTE_REFUSED`, `RULE_NOT_MET` | codes | adx's own cases | Nearest to `DECLARATION`: sysexits `EX_CONFIG`, `EX_SOFTWARE` [98] | |
| `fix`, `ask`, `retry`, `bug` | kinds | Who acts next after a refusal | No project names the class by what the caller does next | the four values stay, with decision 19 (2026-12-07) |
| `applied` | JSON word, text line | `false` on a dry run |  | |
| `state` | JSON word | What a refused call left |  | |
| `next` (top level); label `Next:` | JSON word, text label | The steps after a success | Same word as the cursor of a list, `result.next` | it stays, with decision 11 (2026-12-07) |
| `command` (step, issue); text label `run` (TODO #34) | JSON word, text label | The command line to run next | For #34: 4 of 7 use the verb "run", always inside a sentence, never as a label. No JSON precedent for either word | the label becomes `command`, with decision 13 (2026-12-07) |
| `needs` (step); text `; needs` | JSON word, text label | The fields a step leaves open |  | `requires`, with the function `requires` (2026-12-07) |
| `programs`, `stored`, `skill`, `taken`, `lists`, `key`, `outline`, `global`, `kinds`, `codes`, `limits`, `limit`, `unit` | JSON words | Lists and facts of `schema`, `--help` and the start answer | Most mirror the author's API (other slices). For `outline`, GitHub says "summary representation" [93] | |
| `only in --json`, `option`, `values`, `taken`, "Nothing was changed." and the other state sentences | text labels, sentences | adx's own notes and sentences | Nearest: kubectl "unchanged" [20] | |

## 9. Uneven names after the decisions

Not from the research: the search of TODO #35, made on 2026-12-07 after the nineteen decisions of
section 1, on the surface as it will be once they are built. The person's principle: the same
word may stand in several contexts, where a context is a reader (the author, or the caller) and a
container (one options object, one type, one JSON answer, one text, one command line, or the
refusal codes with their hints). Two things are straightened: two words for one thing, and one
word for two things inside one container. The report names places and counts and proposes no
name; the person decides each row. Eleven of the 46 places were read again in the code by the
coordinator and hold; the others are as the report states them.

**How the counts were made.** Unless a cell says otherwise, a count is the number of lines that
hold the whole word (`git grep -w -n <word> | wc -l`). `src` is all of `src/` (code and
comments), `docs` is `docs/guide.md` and `docs/cheatsheet.md`, `proto` is `proto/`. "F" marks a
fixed-string count (`git grep -F`). "sig" marks a count of signatures or keys, made by reading
the named file.

### A1: two words for one thing, both in one container (14)

| # | The thing | The words | Reader | Container | Places | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| A1-1 | The server a tool talks to | `REMOTE` / `SERVER`, "server" | caller | the refusal codes with their hints | `src/core/codes.ts:158` `SERVER_BUSY`; `src/core/codes.ts:162` `REMOTE_REFUSED`, hint at `:165` "Ask the person: the server refused the request"; `src/core/unmapped.ts:76` `remoteRefused.issue(... the server answered ${status})` | code names: SERVER 1, REMOTE 1 (sig); hints: "server" 2, "remote" 0 (sig); src: server 182, remote 230; docs: server 31, remote 35 | The code named REMOTE speaks of "the server" in its hint and message | `REMOTE_REFUSED` becomes `SERVER_REFUSED`: what a caller reads says "server" everywhere else (2026-12-07) |
| A1-2 | The same thing | `remotes` / `server ...` | caller | the JSON answer of `schema` | `src/tool/schema.ts:234` key `remotes`; `:121` `server answer`, `:127` `server time`, `:133` `server redirects`, `:139` `server retries`, `:145` `server pause` | key `remotes` 1, limit names with "server" 5 (sig) | Stays after decisions 7 and 12 (`server response`, `server timeout`) | the key `remotes` stays: it lists what the author declared, by name, as `roots` and `programs` do (2026-12-07) |
| A1-3 | The address of a server | `URL` / "address" | caller | the refusal codes with their hints | `src/core/codes.ts:114-117` `URL_NOT_ALLOWED`, hint "... an http or https address for the server"; messages of the code: `src/remote/address.ts:293` "is no address", `:304`, `:307`, `:353` | code names with URL 1, hints with "address" 1 (sig); src: address 162, url 62, URL 10 | Every message text says "address"; only the code name says URL | "URL" everywhere: the texts say "URL" in place of "address"; the code name stays (2026-12-07) |
| A1-4 | An environment variable the tool reads | `ENV` / "variable" | caller | the refusal codes with their hints | `src/core/codes.ts:126-129` `ENV_MISSING`, hint "Ask the person to set the variable the message names"; JSON `variables` at `src/tool/schema.ts:235`, `{ variable, does }` at `src/remote/address.ts:123` | `ENV_MISSING` F: src 3, docs 4; variable: src 129, docs 24 | naming.md:230 notes it; the row has no answer | both stay: `env` is the whole environment, `variable` one entry of it. The hint says "environment variable" (2026-12-07) |
| A1-5 | A stray word of the call | `ARGUMENT` / "word" | caller | the refusal codes with their hints | `src/core/codes.ts:42-45` `UNEXPECTED_ARGUMENT`, hint "Remove the word, or pass it as the value of an option"; message `src/command/argv.ts:149` "takes no word after its options"; `src/core/codes.ts:35` "Put the command words first" | `UNEXPECTED_ARGUMENT` F: src 3, docs 2; word: src 126, docs 25; argument: src 23, docs 15 | In the docs "arguments" means every token of the call (guide:358) | the texts say "argument", as the code does; "Put the command words first" becomes "Put the command first" (2026-12-07) |
| A1-6 | A write that takes the place of an existing file | "replace" / "overwrite" | caller | the refusal codes with their hints | `src/core/codes.ts:104` "Add --replace to overwrite the file, or pick another name"; `src/files/staging.ts:210` "add --replace to overwrite ${rel}"; `src/command/runner.ts:177` "lets a write replace a file ..." | overwrite: src 2, docs 3; replace: src 78, docs 51 | `--replace` stays (decision 9) | the texts say "replace", as the option does (2026-12-07) |
| A1-7 | The format number of stored data | `VERSION` / "format" | caller | the refusal codes with their hints | `src/core/codes.ts:138-141` `NEWER_VERSION`, hint "... which reads an older format of the data"; message `src/stored/stored.ts:149` "is of format ${version}, and the tool reads format ${current} at most"; `src/stored/checks.ts:36` "a field version, the key of the format number" | `NEWER_VERSION` F: src 1, docs 3; "format number" F: src 10, docs 7; version: src 85; format: src 46 | For the author too: argument `version` (`src/stored/stored.ts:102`), docs "format number" (cheatsheet:344) | the texts say "version", as the code does; the docs follow where they write "format number" (2026-12-07) |
| A1-8 | What the tool declared wrongly | `DECLARATION` / "setup" | caller | the refusal codes with their hints | `src/core/codes.ts:144-147` `DECLARATION`, hint "... the setup of the tool is wrong where the message says" | "setup" in a caller text 1 (sig); DECLARATION: src 56, docs 44 | The docs say "`DECLARATION` error" on 25 lines and "`DECLARATION` bug" on 10 (F, docs) | the hint says "declaration", as the code does (2026-12-07) |
| A1-9 | One try of a request | "attempt" / "try", "tries" / "retries" | caller | the JSON answer of `schema`, list `limits` | `src/tool/schema.ts:130` "one attempt of a request"; `:136` "in one try"; `:139` `limit: 'server retries'` with `:141` `unit: 'tries'` and `:142` "the tries of a read again"; `:148` | in that list: attempt 1, try/tries 4 lines, retries 1 (sig) | "attempt" stands once in all of src | "attempt" becomes "try", as the four limits beside it say (2026-12-07) |
| A1-10 | The steps after a command, given at the tool | `next` / `after`, `After` | author | the object passed to `tool(...)` | `src/tool/tool.ts:67-68` "Steps `after` a command" `next?: After<...>[]`; `src/command/after.ts:36`; cheatsheet:437 `next: [after(whoami, ...)]` | `after(` F: src 7, docs 6, proto 10; `next: [` F: src 2, docs 4, proto 1 | Beside it `hints?: Hint[]` takes `hint()` (`src/tool/tool.ts:70`): one word there | both stay: the option names the content, the function the trigger (2026-12-07) |
| A1-11 | The step an issue carries | `command` / `step` | author | the type `Issue` | `src/core/issue.ts:71` `command(step: Step): Issue<P>`; `src/core/step.ts:17-20` `Step { does; command?: string }` | 1 method `command`, 1 parameter `step` (sig) | naming.md:391, no answer. The JSON word of the issue is `command` | it stays: the method has the name of the JSON word it fills (2026-12-07) |
| A1-12 | Where an issue stands | "field" / `path` | author | the signature of `atField` | `src/core/issue.ts:132` `atField(issue: Issue, path: Path<P>)` | `atField(` F: src 13, docs 2 | naming.md:264 notes it, no answer. See A2-2 | it stays: `path` is the way to the field, and the word of Zod (2026-12-07) |
| A1-13 | The name of a listed entry | key named after the thing / `name` | caller | the JSON answer of `schema` | `src/tool/schema.ts:204` `command:`, `:214` `root:`, `:79` `limit:`; `src/remote/address.ts:123` `variable:`; `src/program/declared.ts:87` `program:`; `src/core/code.ts:44` `code:`; against `src/tool/schema.ts:226` `stored.map(({ name, version }) => ({ name, version }))` | lists keyed by their singular 7, by `name` 1 (sig) | In the start answer `name` is the tool's name (`src/tool/start.ts:33`) | it stays: "stored" has no singular, so its entries say `name` (2026-12-07) |
| A1-14 | One listed value of a field | `Choice`, "choices" / `value`, `values` | author | the type `Choice` with the option `values` | `src/core/source.ts:22` `Choice = { value: string; does?: string }`; `src/command/types.ts:89` `values?: Values`; guide:257 "A source is a function that answers choices. Each choice has a `value`"; JSON `{ option, values }` at `src/command/listed.ts:33` | Choice: src 22, docs 0; choices: src 18, docs 2, proto 9; values: src 177, docs 46, proto 52 | naming.md:247 and :249, no answer | the word "choice" goes: the option is `values` and an entry has a `value`. The examples say `languageValues` in place of `languageChoices`, and the guide says "values". The type `Choice` becomes `PossibleValue`, the name clap has for it (2026-12-07) |

### A2: two words for one thing, same reader, different containers (12)

| # | The thing | The words | Reader | Container | Places | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| A2-1 | The most bytes to read | `limit` / `bytes` | author | methods of `File` and `Files`; options of `remote` and `program` | `src/core/files.ts:37-40` `text(limit)`, `bytes(limit)`, `json(limit, ...)`; `:92` `update(file, limit, change)`; `src/remote/remote.ts:23` `bytes?: number`; `src/program/program.ts:26` `bytes: number` | `limit` in 5 signatures, `bytes` in 2 option objects (sig) | naming.md:405 notes it, no answer; `bytes` stays (decision 7). For the caller `limit` is the name of a limit and `most` its number (`src/tool/schema.ts:79-80`) | both stay: `limit` is a parameter the author never writes, and `bytes(bytes)` would read worse (2026-12-07) |
| A2-2 | The field or root a refusal stands at | `at` / `path` | author | options of `root.file`, `root.list`, public `get`, `program.run`; `Issue`, `Code.at`, `check` | `at`: `src/core/files.ts:56`, `:60`, `src/core/remote.ts:40`, `src/core/program.ts:96`; `path`: `src/core/issue.ts:63`, `src/core/code.ts:21`, `src/shapes/check.ts:32` | `at:` F: src 52, docs 15, proto 32; `.at(` F: src 54, docs 22, proto 36 | naming.md:282, no answer. `Code.at(path, ...)` joins both | `at` stays: the author writes it as option and as method, the caller reads `path`; `field` does not fit a root (2026-12-07) |
| A2-3 | The words a sentence for the caller names a thing by | `as` / `label` | author | options of `dir`, `inFile`, `outFile`, `root.file`, `root.list`, `remote`, `program`; signature of `act.send` | `as`: `src/files/schemas.ts:47`, `:60`, `:70`, `src/core/files.ts:56`, `src/remote/remote.ts:27`, `src/program/program.ts:23`; `label`: `src/core/remote.ts:68`; guide:779 "`as`, the word for the file in a sentence"; guide:1070 "The label you gave `act.send` ... is how `state` names the request" | `as` in 8 signatures, `label` in 1 (sig); `as:` F: src 25, docs 24, proto 49 | `check(..., { as })` is another thing (see list 4b) | `as` becomes `label` everywhere, the word `act.send` already has. The `as` of `check` means another thing and stays for now (2026-12-07) |
| A2-4 | The value used when the variable is not set | `fallback` / `location` | author | signatures of `envUrl` and `envDir` | `src/remote/address.ts:85` `envUrl(variable, fallback, hosts)`; `src/files/roots.ts:56` `envDir(variable, location?)` | fallback: src 14, docs 3; location: src 27, docs 6 | | both stay: one is a URL, the other a place on disk, and `location` is the word of the JSON too (2026-12-07) |
| A2-5 | The address of a server | `url` / `address` | author | options of `remote`, `envUrl`; signature of public `get` | `src/remote/remote.ts:28` `url: string`; `src/remote/address.ts:85` `envUrl`; `src/core/remote.ts:40` `(address: string, answer: 'bytes', ...)`; cheatsheet:366 | url: src 62, docs 6, proto 18; address: src 162, docs 17, proto 6 | Caller side: A1-3 | "URL" everywhere, with row A1-3: the parameter `address` of `get` becomes `url` (2026-12-07) |
| A2-6 | A path relative to a root | `rel` / `folder` (argument) / `file` (member) | author | `File`, `Dir`, `Root`; `Written` | `src/core/files.ts:35` `File.rel`, `:44` `Dir.rel`, `:56` `file(rel, ...)`, `:63` `dir(rel)`; `:58` `list(folder, suffix, ...)`; `:83` `Written.file: string`, set from `to.rel` at `src/files/staging.ts:151` | rel: src 212, docs 7 | In `write(file: File, ...)` (`:91`) `file` is the handle; in `Written` it is the path. `folder` becomes "directory" (decision 10) | `rel` becomes `path`, on `File`, `Dir` and as a parameter: no project shortens to `rel`, and `issue.path` is another context. The argument `folder` of `root.list` becomes `dir`, with decision 10. `Written.file` stays (2026-12-07) |
| A2-7 | The object a declaration takes (parameter name) | `spec` / `declared` / `at` / `options` | author | signatures of `tool`, `read`, `list`, `effect`, `global`; `program`; `remote`; `root` | `src/tool/tool.ts:96` `spec`; `src/command/global.ts:32` `spec`; `src/command/kinds.ts:38`, `:46`, `:55` `spec`; `src/program/program.ts:22` `declared`; `src/remote/remote.ts:35` `at`; `src/files/roots.ts:91` `options` | `spec` 5, `declared` 1, `at` 1, `options` 1 (sig) | Parameter names only. In `remote(name, at)` the word `at` is not the `at` of A2-2 | the parameters `declared` of `program` and `at` of `remote` become `spec`, as the five others say; `options` of `root` stays (2026-12-07) |
| A2-8 | The exit code of a process | `exit` / `code` | author (test kit) | `Ran`; `Exit`, `exit()` | `src/core/types.ts:125` `Ran.exit`; `src/program/fake.ts:19-21` `Exit { code }`, `:34` `exit(code, text)`; caller JSON `exit` at `src/tool/schema.ts:209` | `exit(` F: src 7, docs 3, proto 2 | Elsewhere `code` is a refusal code. naming.md:141, no answer | `Ran.exit` becomes `exitCode`, its type `ExitCode`, and the JSON word `exit` of `schema` follows. `exit()`, `Exit` and `Exit.code` stay for a mocked run (2026-12-07) |
| A2-9 | A tool as `tool()` made it | `Tool` / `Checked` | author | exports of the package; exports of the test kit | `src/tool/tool.ts:30` `interface Tool<N>`; `src/test/run.ts:21` `interface Checked<N> extends Tool<N> {}`; `src/test/conformance.ts:27` | Tool: src 14; Checked: src 11 | `Checked` adds no member. naming.md:421, no answer | the type `Checked` goes; the test kit says `Tool` (2026-12-07) |
| A2-10 | A field may be given more than once | `repeats` / "again for more" | caller | the JSON of `--help`; the text of `--help` | `src/command/help.ts:54` `{ repeats: true }`; `:72` `'again for more'` | repeats: src 23, docs 2; "again for more" F: src 1 | `required` and `default` are the same word in both forms (`:52-53`, `:70-71`). naming.md:350, no answer | the text of the help says `repeats`, as the JSON does (2026-12-07) |
| A2-11 | Where a root lies | `place` / "folder" | caller | the JSON answer of `schema`; the hint of `ROOT_NOT_FOUND` | `src/tool/schema.ts:216` `place: shownPlace(...)`; `src/core/codes.ts:123` "Ask the person for the folder"; `src/files/roots.ts:189` | place: src 268, docs 42 (many are other uses) | Author side: `location` (`src/files/roots.ts:56`), `from` (`:90`). naming.md:98 has the candidate `location`, no answer | `place` becomes `location`, the word of `envDir` and of 5 of 8 projects; the hint of `ROOT_NOT_FOUND` says "directory", with decision 10 (2026-12-07) |
| A2-12 | A rule that is not met | `failed` / `NOT_MET` / "broke" | caller of adxcheck | the report of `adxcheck report`; the code of `adxcheck run`; the start answer | `src/test/rules.ts:35` status `'met' \| 'failed' \| 'not probed' \| ...`; `src/test/adxcheck.ts:53` `RULE_NOT_MET`; `:81` "one issue per rule a probe broke" | `RULE_NOT_MET` F: src 1, docs 3; "not probed" F: src 15, docs 16 | `failed` is also an exported function and a code of `program` | the status `failed` becomes `not met`, beside `met`, `not probed` and the code `RULE_NOT_MET`; the prose follows (2026-12-07) |

### B: one word for two things in one container (5)

| # | The thing | The words | Reader | Container | Places | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| B-1 | A list command, and an array in the answer of a read | "list" | caller | the JSON answer of `schema` | list command: `src/command/runner.ts:186` `for: 'every list'`, `:194`, `src/tool/schema.ts:88` "one page of a list"; array: `src/tool/schema.ts:91-94` `limit: 'list'`, "one array in the answer of a read without output" | 3 lines for the command, 1 limit for the array (sig) | A third use in the same list: `:106` "each list of changes" | the limit `list` becomes `array`, the word of its own description (2026-12-07) |
| B-2 | The fields of the input, and the fields of the answer | `fields` | caller | the JSON of `--help` and of `schema <command>` | input: `src/command/help.ts:39` `fields: help.fields.map(fieldFacts)`; answer: `src/command/runner.ts:191-193` `--fields`, "the fields of the answer, each whole" | `--fields` F: src 23, docs 11 | A list command shows both in one answer | both stay: each means a field, once of the input and once of the answer; `--fields` is the word of gh and JSON:API (2026-12-07) |
| B-3 | The JSON piped into stdin, and a file a path field names | `INPUT` | caller | the refusal codes with their hints | stdin: `src/command/json.ts:58` `inputTooLarge.at('json', 'stdin holds more than ...')`; file: `src/files/handle.ts:352-354` "A file the caller named is the caller's input" `kind === 'in' ? inputTooLarge.issue(message)`; `src/core/codes.ts:66` hint "Pass a smaller input" | `INPUT_TOO_LARGE` raised at 2 places (sig) | `MISSING_INPUT` (`src/core/codes.ts:60`) means stdin only. See D-2 | it stays: stdin and a file the caller names are both the caller's input, and the message says which (2026-12-07) |
| B-4 | The exit code of a call (`0 \| 1 \| 2`), and a faked run (`{ code }`) | `Exit` | author (test kit) | the exports of `src/test/index.ts` | `src/core/answer.ts:29` `type Exit = 0 \| 1 \| 2`, the type of `Ran.exit` (`src/core/types.ts:125`); `src/program/fake.ts:19` `interface Exit { readonly code: number }`; `src/test/index.ts:12` exports `Ran`, `:14` exports the second `Exit` | Exit: src 17, docs 7 | naming.md:419 notes the two types, no answer | solved with row A2-8: the exit code of a call is `ExitCode`, the mocked run keeps `Exit` (2026-12-07) |
| B-5 | An option given without its value, and a field that was not given and that the list of another field needs | `MISSING_VALUE` | caller | the refusal codes with their hints | option without value: `src/command/argv.ts:120`, `:124`; field a list needs: `src/values/missing.ts:34-35` "the values of ... need ..."; hint `src/core/codes.ts:48` "Give the option a value"; guide:2150 names both cases | raised at 2 kinds of place (sig) | A required field that is missing is `SCHEMA` (`tests/api/argv.api.spec.ts:138`), not a `MISSING_` code | it stays: in both cases an option lacks its value, and the same hint helps (2026-12-07) |

### D: created by the decisions (15)

| # | The thing | The words | Reader | Container | Places | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| D-1 | Decision 3, class B: the built-in command, and the list of registered schemas | `schema` / `schemas` | caller | the JSON answer of `schema` | `src/tool/schema.ts:228` `Object.keys(shell.shapes)`, `:231` key `shapes` (becomes `schemas`); the same answer holds a JSON Schema per command under `commands[].input` (`:206`); `:180` `{ shape: ... }` | 1 key for the registered ones; 1 `input` per command (sig) | `schemas` would list only the registered ones, while `schema <command>` prints a schema too | it stays: both words mean a schema (2026-12-07) |
| D-2 | Decisions 4 and 17, class B: what "input" means in the codes | `INPUT` | caller | the refusal codes with their hints | `src/core/codes.ts:40` `SCHEMA` (becomes `INVALID_INPUT`), `:58` `INVALID_JSON`, `:60` `MISSING_INPUT`, `:66` `INPUT_TOO_LARGE`; `src/command/json.ts:66`, `:70` | 3 codes with INPUT after the decisions, 1 with JSON (sig) | A value of `--input` that is no JSON object is `INVALID_JSON`, not `INVALID_INPUT`; a missing required field is `INVALID_INPUT`, not `MISSING_INPUT` | the four codes stay: each names another fault of the same input. The two hints that name `--json` follow decision 17 (2026-12-07) |
| D-3 | Decision 17, class B: the whole input, and the one option that carries it or a part of it | `input` / `--input` | caller | one command line with its help | `src/command/runner.ts:143-145` "the whole input as one JSON object"; cheatsheet:511 `--name Ada --json '{"lang":"de"}'`; cheatsheet:672 "Options and `--json` fill one object"; `src/tool/schema.ts:206`, `:258` key `input` | `--json` F: src 43, docs 21, proto 1 | The type value `json` (`src/command/input.ts:35`) and the note `only in --json` (`src/command/help.ts:73`) keep the old word beside `--input` | the note `only in --json` becomes `only in --input`, with decision 17 (2026-12-07). The type value `json` stays: it names the format of the field, `--input` the way to it |
| D-4 | Decision 7, class A1: a time limit | `server timeout` / `seconds` | caller | the JSON answer of `schema` | `src/tool/schema.ts:127-129` `limit: 'server time'` (becomes `server timeout`), `unit: 'milliseconds'`; `src/program/declared.ts:86-92` `shownOf` answers `{ program, as, paths, seconds, bytes }` | 1 limit entry, 1 key `seconds` (sig) | The decision names the option of `remote` and `program`, not this JSON word. The same split for bytes: `{ limit, most, unit }` against the key `bytes` | yes: the JSON word becomes `timeout`, with decision 7 (2026-12-07) |
| D-5 | Decision 11, class A2: the cursor of the next page | `nextCursor` / `--page`, "page" | caller | the JSON of a list answer; the command line | `src/core/listing.ts:19` `next?: string` (becomes `nextCursor`); `src/command/runner.ts:183-185` `--page`, "the page the previous answer named"; `src/list/paged.ts:35` "is no page this list names"; `src/list/steps.ts:58`; author `Page.cursor` at `src/core/listing.ts:12` | `--page` F: src 3, docs 7, proto 3; cursor: src 28, docs 4 | The caller reads `nextCursor` and types it after `--page`; guide:2053 writes `--page <cursor>` | `--page` stays: the person finds it the more common word. `nextCursor` stays too; a list answer names the command of the following page itself, and the help writes `--page <cursor>` (2026-12-07) |
| D-6 | Decision 12, class A2: what a server sends back | `response` / `reply`, `Reply` | author | signatures of `get` and `act.send`; the test kit | `src/core/remote.ts:35`, `:68` argument `answer` (becomes `response`); `src/remote/fake.ts:24` `Reply`, `:36` `reply(status, body?, headers)`; `src/test/index.ts:16-17` | reply: src 8, docs 5, proto 2; response: src 23, all inside `src/node/` | naming.md:312, no answer. The cheat sheet names the argument `schema` (cheatsheet:173, :368) | both stay: `response` in the code of a tool, `reply` in a test, the word of nock and undici (2026-12-07) |
| D-7 | Decision 12, class A1: what a server sends back, in the texts | `server response` / "answer" | caller | the JSON answer of `schema`; the messages of refusals | `src/tool/schema.ts:121-124` `limit: 'server answer'` with "the answer adx reads from a server"; `:130`; `src/core/unmapped.ts:72`, `:76` "the server answered ${status}"; `src/remote/line.ts:74` "Sent without an answer, may have taken effect"; `src/remote/exchange.ts:223`, `:338`, `:347`, `:355` | answer: src 470, docs 92, proto 27 | The decision names the two limit names and the argument | yes: the texts say "response" and "the server responded", with decision 12 (2026-12-07) |
| D-8 | Decision 12, class A1: what the tool itself writes | `output` / "answer" | caller | the JSON answer of `schema` | `src/tool/schema.ts:97-100` `limit: 'answer'` (becomes `output`) with "the answer of a read without output"; `src/command/runner.ts:153` "the form of the answer"; `:193` "the fields of the answer" | output: src 105, docs 24; answer: as D-7 | In that description "output" would stand twice: the limit and the option `output` of `read`. `Answer` and `issueAnswer` are kept by the decision | yes: the descriptions say "output", with decision 12 (2026-12-07) |
| D-9 | Decision 14, class B: what an option takes, and the JSON Schema type of the field | `type` | caller | the JSON answer of `schema <command>` | `src/command/help.ts:50` `takes: field.takes` (becomes `type`); `src/tool/schema.ts:258` `input: jsonSchemaOf(...)`, whose properties hold JSON Schema's `type`; `src/command/input.ts:93-97` | 1 key per field, 1 per property of `input` (sig) | For an array of strings the two differ: `string` with `repeats` against `array`; for an object `json` against `object` | both stay: the `type` inside `input` is the word of JSON Schema, and the two stand in different objects of the answer (2026-12-07) |
| D-10 | Decision 14, class A2: an option without a value | `boolean` / "switch" | caller | the JSON of `--help`; the message and hint of `UNEXPECTED_VALUE` | `src/command/input.ts:35` `'switch'` (becomes `boolean`); `src/command/argv.ts:84` "is a switch and takes no value"; `src/core/codes.ts:50` "Give the switch without a value"; guide:2063, cheatsheet:673 | switch: src 24, docs 3 | naming.md:96 names the hint; the message at `argv.ts:84` is not named there | yes: the message and the hint say "boolean", with decision 14 (2026-12-07) |
| D-11 | Decision 16, class A1: the writes of a plan | `files` / `FileWriter` | author | the `ctx` of `plan` | `src/command/types.ts:144` `ctx: { files: Files; ... }`; `src/core/files.ts:90` `interface Files` (becomes `FileWriter`) | 1 member, 1 type (sig) | Beside it `act: Act` (`:152`) and `page: Page` (`:122`). naming.md:389, no answer | the member `files` stays; only its type is `FileWriter` (2026-12-07) |
| D-12 | Decision 19, class A1: who acts next | `action` / `kinds` | caller | the JSON answer of `schema` | `src/tool/schema.ts:208-210`, `:238` key `kinds`; `src/core/code.ts:44` `{ code, kind, hint }` (becomes `action`) | `kinds` F: src 42, docs 16, proto 2 | The decision names `kind`, the argument, the type and the text head; `kinds` stands in naming.md:439, no answer | yes: the key becomes `actions`, with decision 19 (2026-12-07) |
| D-13 | Decision 19, class B: who acts next, and the commands of a group | `action` / "actions" | author (docs) | the guide and the cheat sheet | guide:478, guide:2037, cheatsheet:626 "lists its actions"; the JSON says `commands` (`src/command/route.ts:231`) | actions: src 0, docs 3; commands: src 102, docs 52 | Named in decision 19, as are `Act` and `act` (`src/core/remote.ts:67`, `src/command/types.ts:152`) | yes: the docs say "commands", with decision 19 (2026-12-07) |
| D-14 | Decision 10, class A2: a directory | `dir`, "directory" / "folder" | author | the API; the guide and the cheat sheet | guide:2054 `--home <folder>`, guide:2018 `--seed ROOT=folder`, cheatsheet:305 `dir(root, { as: 'folder' })` | in docs: folder(s) 124 lines, directory/directories 9, `dir` 25 | The decision names the code, the argument names and the texts a caller reads; the prose of the guide is not named | yes: the prose of the guide and the cheat sheet says "directory", with decision 10 (2026-12-07) |
| D-15 | Decision 15, class A2: what a process wrote to stderr | `stderr` / `text`, "error output" | author (test kit) | `Ran`; the signature of `exit` | `src/core/types.ts:129` `err` (becomes `stderr`); `src/program/fake.ts:33-34` "wrote the text as its error output", `exit(code, text = '')`; cheatsheet:386 "the error output first" | 1 member, 1 parameter (sig) | Parameter name and prose only | yes: the parameter becomes `stderr`, with decision 15 (2026-12-07) |

No new class A or B place was found for decisions 1, 2, 5, 6, 8, 9 and 13.

### Checked, not a finding

**4a. The same idea in several contexts**

- `timeout`: limit of `remote` and `program`, code in `codes`, value `'timeout'` of a fake (decided).
- `description` (today `does`): tool, command, root, step, choice, and the JSON of each.
- `hint`: argument of `code()`, JSON word, text label (decided).
- `command`, `commands`: table of the tool, `Step.command`, JSON of start answer, help, step and issue.
- `values`, `value`: option of a command, JSON and text label of an option given alone.
- `next`: option of a command and of the tool, JSON word, label `Next:`.
- `needs`: function for a source, method of a step, JSON word, text `; needs`.
- `input`, `output`: options of a command (schemas), keys of `schema <command>`, `--input`, `--output`.
- `page`, `pageSize`: `ctx.page`, `--page`, limit `page`, JSON `pageSize`.
- `replace`, `replaces`, `--replace`: option of `effect`, of `invoke`, member of `Written`, flag.
- `dryRun`, `--dry-run`, `applied`: the request and its outcome.
- `stdin`: option of `run`, limit name, source of `--input -`.
- `env`: option of `program.run`, `run`, `invoke`, and `--env` of adxcheck.
- `cwd`: root source and option of `run`.
- `seed`, `skillFile`: options and `--seed`, `--skill-file`.
- `name`: of tool, root, stored kind, command; limit `name`.
- `key`, `outline`, `item`, `items`, `total`: author option and JSON word.
- `stored`: function, option of the tool, JSON key, `STORED_INVALID`.
- `fresh` for the author, `taken` for the caller.
- `auth` and `bearer` for the author, "token" in the caller's texts.
- `check()` answers `data`, an answer holds `result` (decision 5): two things, two words.
- `kind` of `RefusalError` in `@honeyglass/utils` (guide:318): follows by the rule "these decisions come first".

**4b. One word for two things, same reader, but different containers (not class B by the definition)**

- `hint`: the sentence of `code()`, and `hint()` / `hints`, which give an issue its command (naming.md:374).
- `check`: option of a command, and the exported function (naming.md:251).
- `run`: handler of `read` and `list`, `program.run`, `run()` of the test kit, `adxcheck run` (decision 18: it stays).
- `dir`: `dir()` answers a `Dir`; `root.dir()` and `program.dir()` answer a `LinkedDir` (decision 18: it stays).
- `list`: `list()`, `root.list()`, `step.lists()`.
- `as`: the word in a message, and in `check(..., { as })` the schema whose command the issues show.
- `at`: option of a file or run, method `Code.at`, parameter of `remote(name, at)`.
- `from`: second argument of `root`, and `stored.from(version, schema, up)`.
- `put`: option of `program.run`, and `remote.put`.
- `text`: option of a command, `file.text()`, `'text'` of a public `get`, `exit(code, text)`, `--output text`.
- `bytes`: limit of `remote` and `program`, `file.bytes()`, `Written.bytes`, `'bytes'` of a public `get`.
- `path`, `paths`: `Issue.path`, argument of `get` and `post`, `paths` of `program`.
- `version`: of the tool, and the format number of a stored kind (see A1-7).
- `failed`: exported function, code of `program`, status of adxcheck.
- `code`: a refusal code, and `Exit.code` (see A2-8).
- `step`: `command.step()`, `schema.step()`, and the field `step` of a `RefusalError` (guide:319).
- `global`: at the tool the value of `global()`, at a command `false` or the optional fields.
- `Entry`: the public type of a command in the table; in the prose an entry of a folder.
- `programs`: at the tool all declared ones, in `RunOptions` those that really run.
- `applied`: the JSON word, and in cheatsheet:174 what `apply` returned (`{ ...planned, ...applied }`).

**4c. Beside the two classes: the same word in two forms**

- `option` holds `lang` in the answer of an option given alone (`src/command/listed.ts:19`, `:33`) and `--lang` in help and `schema` (`src/command/help.ts:49`, `:87`; `src/tool/schema.ts:217`).
- The word stands first or last in a code name: `INVALID_JSON` and `STORED_INVALID`; `MISSING_VALUE`, `MISSING_INPUT` and `ENV_MISSING` (`src/core/codes.ts:58`, `:132`, `:48`, `:60`, `:126`).
- The start answer holds `hello greet` in the JSON and `greet` in the text (`src/tool/start.ts:37`, `:39`).

### Not checked

- `docs/guide.md` lines 660 to 1813 (data folder, remote API, checker, files, program, parts, stored data) were searched by word, not read line by line. Lines 100 to 660 and 1814 to 2242 were read.
- `proto/` was counted, not read.
- The message texts of `src/files/`, `src/remote/exchange.ts`, `src/program/` and `src/test/probes.ts` were searched for the words of the rows above, not read in full.
- `src/node/` was not read; of its exports only the header of `src/node/index.ts`.
- The German docs, the README, `tests/`, `dist/`, the 16 rules and `@honeyglass/utils` were not checked.
- Generic type parameters and the internal types an author sees in a hover (such as `Obj`, `In`, `Given`) were not checked.
- The rows were not compared with the reports of the other agents.

## 10. Needless words, and the words of the examples

Not from the research: the second search of TODO #35, made on 2026-12-07 after the 46 places of
section 9 were answered. It read every file of `proto/`, which the first search only counted, and
the public API for one more class. Three classes: a name that carries a word more than it needs
(strike the word; the name still says the same in its place and is still the only name there),
an example or doc that says another word than the API, and the two classes of section 9 inside
the examples. The names are compared as they will be after sections 1 and 9. The report names
places and counts; for the first class it states the name without the word, and it proposes no
other name. Nine of the 40 places were read again in the files by the coordinator and hold; the
others are as the report states them.

**How the counts were made.** Unless a cell says otherwise, a count is the number of lines that
hold the whole word (`git grep -w -n <word> -- <path> | wc -l`). "occ" marks occurrences
(`git grep -o`). "sig" marks a count made by reading the named lines. `proto` is all of
`proto/`, `guide` is `docs/guide.md`, `cheat` is `docs/cheatsheet.md`, `src` is all of `src/`.

### C: a word more than the name needs (6)

| # | Name | Where it stands (reader, container) | The word that could go, and why the place says it | Name without it | Places | Count | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| C-1 | `keyOf`, `detailOf` | author; a source in `values` of a command, beside `fresh` and `needs` | "Of": the argument in the brackets is what the key or the detail is of | `key`, `detail` | `src/values/ref.ts:30` `export const keyOf = (list: AnyList) => made(list, 'key');`, `:33` `detailOf`; `src/api.ts:32` `export { detailOf, fresh, keyOf, needs }`; use: `proto/tracker/tickets/close.ts:17` `values: { id: keyOf(tickets) },` | keyOf: proto 16, guide 6, cheat 4, src 14. detailOf: proto 19, guide 9, cheat 5, src 16 | The two siblings `fresh` and `needs` carry no "Of". The brand already says `'key'` or `'detail'` (`src/core/source.ts:41`). `key` is also an option of `list` (`src/command/types.ts:117`) and an input field in `proto/ship/env/vars/set.ts:17`, where the handler destructures `key` (`:23`), so `key` would not be the only name in that file. In the Node entry `tokensOf` and `digestOf` have the same form (`src/node/index.ts:28`, `:41`); guide:76 calls that entry internal. 76 exported names of `src/` end in "Of" (pattern `export (const or function) ...Of`, these four included) | both stay: the "Of" keeps the function apart from the field `key` that many commands have (2026-12-07) |
| C-2 | `UNKNOWN_ERROR` | caller; the refusal codes | "ERROR": every refusal code names an error | `UNKNOWN` | `src/core/codes.ts:168-169` `export const unknownError = code('UNKNOWN_ERROR', 'bug', ...`; default of `Issue` at `src/core/issue.ts:65` | F: src 9, guide 5, cheat 0, proto 0 | It is the only code with "ERROR" (sig, `src/core/codes.ts`). Two other codes start with the same word: `UNKNOWN_COMMAND` (`:30`), `UNKNOWN_OPTION` (`:38`). naming.md:153 lists the code as undecided with the candidate `INTERNAL_ERROR`, no answer yet | `UNKNOWN_ERROR` becomes `INTERNAL_ERROR`, the word of MCP and JSON-RPC (2026-12-07) |
| C-3 | `FriendIn` | author; the example file `proto/examples/datafolder.ts` | "In": the place says it, `input: FriendIn`; the file has no other `Friend` | `Friend` | `proto/examples/datafolder.ts:18` `const FriendIn = z.object({`, `:26` `input: FriendIn,`, `:49` `run: ({ name }) => friendFile(name).json(LIMIT, FriendIn),`; guide:704, :713, :776; cheat:333 | proto 9, guide 3, cheat 1. In guide and proto, counted once | At `:49` the name is the schema of the stored file, not an input. `proto/examples/check.ts:37` names the same kind of schema `Friend` and uses it as `input: Friend` (`:127`) and for the file (`:46`). `NoteIn` (`proto/notes.ts:37`) is no finding: `type Note` with other members stands at `proto/notes.ts:29` | yes: `Friend` (2026-12-07) |
| C-4 | `languageChoices`, `friendChoices`, `appChoices`, `envChoices`, `draftChoices` (after A1-14: `...Values`) | author; the function given under `values:` | "Choices" or "Values": the key `values:` in front of it says it | `languages`, `friends`, `apps`, `envs`, `drafts` | `proto/examples/datafolder.ts:37` `values: { name: friendChoices },`; `proto/ship/core/app.ts:9` `values: { app: appChoices },`; definitions: `proto/hello2.ts:29`, `proto/examples/refuse.ts:15`, `proto/examples/check.ts:30`, `proto/examples/datafolder.ts:15`, `proto/examples/stored.ts:18`, `proto/ship/core/sources.ts:10`, `:15`, `proto/ship/releases/notes/drafts.ts:13` | 8 definitions with the suffix (sig); 5 definitions without one: `projects` (`proto/tracker/core/tracker.ts:13`), `teams`, `milestones` (`proto/tracker/tickets/schedule.ts:12`, `:19`), `milestones`, `sprints` (`proto/needs.ts:18`, `:26`); 1 with "Of": `friendsOf` (`proto/examples/check.ts:43`) | Where the bare plural is taken, the suffix tells two things apart: `languages` is the list command (`proto/hello2.ts:84`), `apps` (`proto/ship/apps/list.ts:12`), `envs` (`proto/ship/env/list.ts:7`). It is free in `datafolder.ts`, `stored.ts`, `refuse.ts` and `drafts.ts`. `check.ts` has two forms for a source of the same field `name`: `friendChoices` (`:68`) and `friendsOf` (`:104`). The function `fresh` takes is `friendNames`, `draftNames` | a function under `values:` has the plural of what it lists as its name (`friends`, `drafts`); it takes the suffix `Values` only where the plural is taken in the same example (`languageValues`, `appValues`, `envValues`) (2026-12-07) |
| C-5 | `FILE_LIMITS` | author; `proto/ship/core/files.limits.ts` | "FILE": the file name `files.limits.ts` says it, and ship has one limits object | `LIMITS` | `proto/ship/core/files.limits.ts:1` `export const FILE_LIMITS = {`; `proto/ship/releases/create.ts:23`; `proto/ship/releases/notes/show.ts:18`; README:34, :198 | proto 7 | Only in ship. The other examples say `LIMIT` (6 files) and `SOURCE_BYTES` (`proto/lintkit.ts:31`) | yes: `LIMITS` (2026-12-07) |
| C-6 | "issue codes" | author; `proto/ship/README.md` | "issue": the same file says "codes" for the same thing | "codes" | README:196 "Shared issue codes. `core/issues.ts` holds `frozen`", README:225 "Issue codes follow the same rule"; without the word: README:203-204 "an `issues.ts` with the codes it raises" | "issue codes" F: proto 2, guide 0, cheat 0, src 0 | See E-6 for the word "issue" beside `code` | yes: "codes" (2026-12-07) |

### E: an example or doc says another word than the API (12)

| # | The thing | Word of the example or doc | Word of the API | Places of each | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| E-1 | The values a source answers | "choices" | `values`, `value` | Example: `proto/examples/check.ts:30` `const friendChoices = async () => (await friendNames()).map(name => ({ value: name }));` (also `datafolder.ts:15`, `stored.ts:18`; guide:698, :715; cheat:335); `proto/needs.ts:12` `const choices = (names: string[]) => names.map(value => ({ value }));`; `proto/ship/core/sources.ts:10` `appChoices`, `:15` `envChoices`; `proto/ship/releases/notes/drafts.ts:13` `draftChoices`; prose guide:852 "It asks the server and answers choices". API: `src/command/types.ts:89` `values?: Values<I, G, L>;`, `src/core/source.ts:22` | occ: friendChoices proto 11, docs 3; `choices` (needs.ts) 9; appChoices proto 3, README 5; envChoices proto 15, README 6; draftChoices proto 5, README 2. For comparison, the decided `languageChoices`: proto 8, docs 4 | These are the further places of row A1-14. README:193 has three words in one sentence: "Shared sources. `core/sources.ts` holds `appChoices` and `envChoices`, which ask the server for the possible values". No example names one entry; the word for an entry stands only in guide:257 ("Each choice has a `value`"), which A1-14 names. See X-10 for what the rename does in `needs.ts` | with row C-4: a function under `values:` has the plural of what it lists as its name (`friends`, `drafts`); it takes the suffix `Values` only where the plural is taken in the same example (`languageValues`, `appValues`, `envValues`) (2026-12-07) |
| E-2 | The example input of a command | `sample` | `example` | Example: `proto/notes.ts:42` `const sample = {`, `:52` and `:72` `example: sample,`; guide:1347, :1358. API: `src/command/types.ts:86` `example?: Given<I>;` | sample: proto 4, guide 2 (one of the 4 is `proto/examples/parts.types.ts:31` "not a sample of the data") | In guide and proto, counted once. `samples` and `Samples` are the test kit's word for another thing (`src/test/run.ts:23`): `samples` proto 28, guide 21, cheat 7 | yes: the constant is `example` (2026-12-07) |
| E-3 | The JSON body of a request | `data` | `body` | Example: `proto/tracker/tickets/create.ts:26` `const data = { title, body, labels: label };`, `:27` `api.post(['projects', project, 'tickets'], data);`; `proto/ship/releases/create.ts:26-27`; guide:952-953; cheat:167-168. API: `src/core/remote.ts:59` `post: Send<Public, [path: Path, body: unknown]>;`; cheat:370 "`api.post(path, body)`" | 2 example files (sig); the tracker block also in guide and cheat, counted once | In `tracker/tickets/create.ts` the word `body` is an input field (`:12`), so it is taken there; in `ship/releases/create.ts` it is free. In the API `data` is the content of `files.write(file, data, ...)` (`src/core/files.ts:91`) and what `check()` answers (`src/shapes/check.ts:34`) | yes: `body`, the word of the API, where the word is free; in the tracker example `body` is a field of the input, so `data` stays there (2026-12-07) |
| E-4 | The function that makes the new text of a file | `next` | `change` | Example: `proto/examples/datafolder.ts:60` `const next = (old: string) => JSON.stringify({ ...JSON.parse(old), lang });`, `:61` `files.update(friendFile(name), LIMIT, next);`; guide:2132. API: `src/core/files.ts:92` `update(file: File, limit: number, change: (old: string) => string): Promise<Written>;` | 1 place (sig), in guide and proto | `next` is an option of the same `effect` spec (`src/command/types.ts:91`). The same function holds `changes` (`datafolder.ts:62`), and the command constant is `change` (`:53`) | yes: the function is written in place, so no name stands beside the option `next` (2026-12-07) |
| E-5 | The page a list handler answers | `Page`, `TicketPage` | `Listing` (`Page` is the page asked for) | Example: `proto/ship/releases/list.ts:6` `const Page = z.object({ items: z.array(Release), next: z.string().optional(), total: z.number() });`; `proto/tracker/tickets/list.ts:5` `const TicketPage = z.object({`; guide:881, :899; README:218. API: `src/core/listing.ts:11-14` `interface Page { cursor; size }`, `:17-21` `interface Listing<T> { items; next?; total? }` | Page (as a name) proto 3; TicketPage proto 2, guide 2; Listing proto 0, guide 1, cheat 0, src 15 | Class B in the same file too: in `proto/ship/releases/list.ts` `Page` (`:6`) is the answered page and `page` (`:16-17`, `cursor: page.cursor, limit: page.size`) is the asked one. Decision 11 renames `Listing.next` to `nextCursor`; both schemas hold `next` and are returned as the listing | yes: `ReleaseListing` and `TicketListing`; `Page` is the page asked for (2026-12-07) |
| E-6 | A code a tool declares | `issues.ts`, `issue.<name>`, "issue codes" | `code`, `Code` | Example: `proto/ship/env/issues.ts:3` `export const noVar = code('VAR_NOT_FOUND', ...`; `proto/ship/releases/promote.ts:8` `import * as issue from './issues.ts';`, `:30` `issues.push(issue.noRelease.at('release'));`; `proto/ship/core/issues.ts:1` "The refusals two features raise." API: `src/core/code.ts:33` `export function code(name: string, kind: Kind, hint: string): Code`; an `Issue` is what `.at()` and `.issue()` answer (`src/core/code.ts:20-27`) | 3 files `issues.ts` (sig); `import * as issue` 6 lines, `import * as shared` 2 lines; `issue.<name>.at(` 9 lines in code, 1 in README | Class B in one file too: in `promote.ts` `issue` (`:8`) is the namespace of codes and `issues` (`:28`) the array of issues. Only in ship; tracker and hello keep each code in the file that raises it | yes: the namespace is `codes`; the file name `issues.ts` stays (2026-12-07) |
| E-7 | The command that shows one item of a list | "one-item command", "one-item step", "detail command" | `detailOf` | Docs: guide:2078 "the one-item command of a list", guide:1313 "The one-item step still needs the id", `proto/global.ts:120` "nor the one-item command of one"; `proto/ship/README.md:318` "there is no detail command", README:289 "From list to detail to effect". API: `src/values/ref.ts:33` `export const detailOf = (list: AnyList) => made(list, 'detail');` | "one-item" F: guide 3, proto 1, src 2; "detail command" F: proto 1; detailOf proto 19, guide 9, cheat 5 | Two doc words beside the API word | yes: the docs say "detail command", as `detailOf` does (2026-12-07) |
| E-8 | A server a tool talks to, for the author | `api`, "server" | `remote`, `Remote`, `remotes` | Example: `proto/tracker/core/tracker.ts:5` `export const api = remote('tracker', {` (guide:830); `proto/ship/core/server.ts:1` "The server every feature talks to.", `:4` `export const api = remote('ship', {`. API: `src/remote/remote.ts:35`; `src/tool/tool.ts` `remotes?: Remote[];` | api: proto 83, guide 25, cheat 7; server: proto 41, guide 29, cheat 2; remote: proto 32, guide 27, cheat 8 | Rows A1-1 and A1-2 decided the caller's side ("server" in texts, key `remotes`). The same remote has two constants: `api` (`proto/tracker/core/tracker.ts:5`) and `tracker` (`proto/notes.types.ts:27`). Other remotes: `web` (`proto/notes.ts:99`) | it stays: `api` is a name of the example, and `api.get(...)` reads well (2026-12-07) |
| E-9 | The error `failed` keeps | `error` | `cause` | Docs: cheat:229 "`failed(state, error)`: thrown in `apply`", guide:2191 "throw `failed(state, error)`". API: `src/core/failed.ts:30` `export function failed(state: string, cause: unknown): Refused` | 2 doc lines (sig) | A parameter name | yes: the docs say `failed(state, cause)` (2026-12-07) |
| E-10 | The function a declaration takes | `fn`; `steps` | `next`, `step`, `taken` | Docs: cheat:277 "`after(command, fn)`", guide:1188 "`after([create, close], fn)`", cheat:278 "`hint(code, fn)`", cheat:199 "`fresh(fn)`"; `proto/ship/README.md:13` "`after(command, steps)`", `:15` "`hint(code, step)`". API: `src/command/after.ts:36-38` `after(command, next)`, `src/steps/hint.ts:31` `hint(code: Code, step: ...)`, `src/values/fresh.ts:26` `fresh<I>(taken: ...)` | `fn` in 4 doc signatures; `steps` in 1; README and API agree on `step` for `hint` (sig) | Parameter names. For `after` there are three words: `fn`, `steps`, `next` | yes: the docs take the parameter names of the API: `after(command, next)`, `hint(code, step)`, `fresh(taken)` (2026-12-07) |
| E-11 | What a server sends back, as an argument | `schema` | `response` (today `answer`, decision 12) | Docs: cheat:173 "`act.send(label, request, schema)`", cheat:368 "`api.get(path, schema, { query, on })`", `proto/ship/README.md:188` "`api.get(path, schema)`". API: `src/core/remote.ts:35` `answer: S,`, `:68` `send<S extends z.ZodType>(label: string, request: Request, answer: S)` | 3 doc lines (sig) | The note of row D-6 mentions the two cheat sheet lines; no row answers them | yes: the docs say `response`, with decision 12 (2026-12-07) |
| E-12 | The words a message names a thing by | "word", "its word" | `label` (today `as`, row A2-3) | Docs: guide:779 "`as`, the word for the file in a sentence", guide:1233 "`as` is the word for the folder in a message", `proto/hello2.types.ts:134` "a file names its field or its root, and its word", `:136`, `:138`; guide:827 and `proto/notes.types.ts:42` "the words a message names it by" | 7 lines (sig) | The guide uses "word" for a second thing, the key of a command in the table: guide:904 "The table of the tool gives the command its word, `list`", guide:1289 | yes: the docs explain `label`, with row A2-3 (2026-12-07) |

### X: two words for one thing (A), or one word for two things (B), inside the examples (22)

Reader is the author unless the cell says otherwise.

| # | Class | The thing | The words | Container | Places | Count per word | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| X-1 | A | The language code | `lang` / `code` | file `proto/hello2.ts` | `:49` `lang: z.string().default('en').describe('the language code'),`; `:95` `input: z.object({ code: id().describe('the language code') }),`; `:69` `language.step({ code: l.code })`; `:110` `greet.step({ lang: friend.lang })`; guide:266, :411 | fields named `lang`: 2 (`:49`, `:105`); named `code`: 2 (`:78`, `:95`) (sig) | The caller types `greet --lang de` and `language --code de`. In guide and proto, counted once | yes: the field of `language` is `lang`, as `greet` says (2026-12-07) |
| X-2 | B | adx's `code()`, and the language code | `code` | files `proto/hello2.ts`, `proto/examples/refuse.ts` | `hello2.ts:4` import `code`; `:27` `const byCode = (code: string) => LANGUAGES.find(l => l.code === code);`; `:43` `const unknownLanguage = code('UNKNOWN_LANGUAGE', 'fix', 'Use a code the list answers');`; `:98` `run: ({ code }, { refuse }) => byCode(code) ?? refuse(unknownLanguage.at('code')),`; `refuse.ts:3`, `:13`; guide:254, :405 | code: hello2.ts 20 lines, refuse.ts 10 lines | At `:27` and `:98` the parameter hides the imported function. In `:43` both meanings stand in one line. The caller reads `code` in every issue and types `--code` | solved with row X-1: no field `code` hides the function `code()` (2026-12-07) |
| X-3 | B | The text of a file, and the lines around a finding | `source` | signature `check` in `proto/rules.ts`; file `proto/lintkit.ts` | `rules.ts:4` `source: string,` (parameter), `:6` `...; message: string; source: string }[]` (result); `lintkit.ts:28` `source: multiline().describe('the lines around the finding'),`, `:36` `const source = await file.text(SOURCE_BYTES);`; guide:1247 | 5 lines in the two files (sig) | `Source` is also adx's type of a values function (`src/core/source.ts:31`), not used in this file | yes: the parameter becomes `text`; the name is the coordinator's, not from research (2026-12-07) |
| X-4 | B | The check of the Go files, and adx's option for a rule across fields | `check` | file `proto/lintkit.ts` | `:18` `import { check, RULES } from './rules.ts';`, `:37` `all.push(...check(file.rel, source, only));`; `:56` `check: ({ rule, strict }) => (strict && rule.length === 0 ? [noRule.at('rule')] : []),`; `:80` `commands: { check: findings, finding },`; `:83` "A typo in a list's check does not compile." | check: 12 lines in the file | adx also exports a function `check` (`src/api.ts:28`), a third thing. Row 4b of the first search has `check` as option and function | yes: the function of `rules.ts` becomes `lint`; the name is the coordinator's, not from research (2026-12-07) |
| X-5 | B | The card schemas by kind of friend, and the card schema the tool lists | `CARD` / `Card` | file `proto/examples/check.ts` | `:52` `const CARD = {`, `:57` `const Card = z.object({`, `:90` `const said = check(CARD[friend.kind], card, ['card'], { as: Card });`; guide:1718; cheat:262 | 2 constants (sig) | Equal but for the case. The same file has the command `card` (`:80`) and the field `card` (`:84`) | yes: `CARD` becomes `CARD_BY_KIND`; the name is the coordinator's, not from research (2026-12-07) |
| X-6 | B | A path on the fake server, and the key of the project or app | `project`; `app` | files `proto/tracker/tests/tracker.test.ts`, `proto/ship/tests/ship.test.ts` | `tracker.test.ts:16` `const project = '/projects/checkout-web';`, `:47` `tickets.invoke({ project: 'checkout-web' }, options);`; guide:1837; `ship.test.ts:9` `const app = '/apps/shop-web';`, `:57` `const input = { app: 'shop-web', release: 'r214', env: 'staging' };` | 2 files (sig) | The tracker block also in the guide | yes: the constants become `projectPath` and `appPath` (2026-12-07) |
| X-7 | B | A deploy environment of ship, and the environment variables of a call | `env`, `ENV_` | file `proto/ship/tests/ship.test.ts`; for the caller of ship, the refusal codes | `ship.test.ts:12` `const env = {`, `:46` `env: { SHIP_TOKEN: 'test-token' },`; codes: `proto/ship/core/issues.ts:4` `code('ENV_FROZEN', 'ask', ...`, `src/core/codes.ts:127` `'ENV_MISSING'` | ENV_FROZEN: proto 10 (occ); ENV_MISSING F: src 3, docs 4 (count of the first search) | ship declares `bearer('SHIP_TOKEN')` (`proto/ship/core/server.ts:7`), so its callers can meet both codes. Row A1-4 kept `env` for the whole environment of a process | it stays: "env" is the word of ship's own subject, and the two codes differ (2026-12-07) |
| X-8 | B | The new value of a variable, and the sources of the fields | `value` / `values` | the spec of `set`, `proto/ship/env/vars/set.ts` | `:18` `value: z.string().describe('the new value'),`; `:21` `values: { env: envChoices, key: keyOf(vars) },`; README:238, :245 | 1 spec (sig) | In the same spec `key` is an input field (`:17`), part of `keyOf` (`:21`), and `key: 'key'` in `proto/ship/env/vars/list.ts:14` | it stays: a field and an option are two things, and the plural tells them apart (2026-12-07) |
| X-9 | B | No `--replace` for the command, and the release a promotion takes the place of | `replace` / `replaces` | the spec of `promote`, `proto/ship/releases/promote.ts` | `:22` `replace: false,`; `:34` `return { app, release, env, replaces: target.release ?? null };` | 1 spec (sig) | For the caller `result.replaces` is `true` or `false` after a write (`src/core/files.ts:85`; `proto/examples/hello.test.ts:17`) and a release key or `null` here | yes: the field of ship becomes `previous`, so `replaces` keeps the one meaning adx gives it; the name is the coordinator's, not from research (2026-12-07) |
| X-10 | B, created by row A1-14 | The option of a command, and a helper that makes entries | `values` | the spec of `schedule`, `proto/needs.ts` | `:12` `const choices = (names: string[]) => names.map(value => ({ value }));`; `:42-43` `values: {` / `team: () => choices(['web']),` | `choices` 9 lines in the file | With "choice" replaced by "value" the helper is `values`, inside the option `values` | the helper `choices` becomes `toValues`, with row C-4 (2026-12-07) |
| X-11 | B | The name of a notes draft, and the text of the notes | `notes` | file `proto/ship/releases/create.ts` | `:16` `notes: id().optional().describe('a notes draft to attach'),`; `:22` `draftFile(app, notes, 'notes')`; `:23` `return { app, commit, notes: (await draft?.text(FILE_LIMITS.noteBytes)) ?? '' };` | 1 file (sig) | The input field is a name, the planned field of the same name a text | it stays: a word of the example's own subject (2026-12-07) |
| X-12 | B | A release as an object, and the key of a release | `release` | file `proto/ship/releases/create.ts`; ship as a whole | `create.ts:28` `return { release: await act.send('the new release', request, Release) };`; `:32` `show.step({ release: release.id }),`; `proto/ship/releases/promote.ts:17` `release: id().describe('the release key'),` | 1 line holds both (sig) | | it stays: a word of the example's own subject (2026-12-07) |
| X-13 | B | An input field, and the adx function that makes its schema | `id`; `dir` | one line each | `proto/tracker/tickets/show.ts:11` `input: z.object({ id: id().describe('the ticket key') }),`; `proto/lintkit.ts:48` `dir: dir(gomod, { as: 'folder' }).describe('the folder to check'),` | `id: id()` proto 7 lines, guide 2; `dir: dir(` proto 3 lines, guide 1 (pattern count) | The handler then destructures the field and hides the import: `proto/lintkit.ts:57` `run: async ({ dir, rule }, { page })`, `:69` `({ dir, id }, { refuse })` | it stays: a field named as the function that makes its schema reads most naturally (2026-12-07) |
| X-14 | A | The field that names one item of a list | `id` / "key" | one schema line | `proto/tracker/tickets/ticket.schema.ts:6` `id: id().describe('the ticket key, such as CW-112'),`; `proto/ship/releases/release.schema.ts:6` `id: id().describe('the release key, such as r214'),`; guide:870, :915 | field `id` described as "key": proto 5 lines (close.ts:15, schedule.ts:30, show.ts:11, ticket.schema.ts:6, release.schema.ts:6), guide 2 | The list option says `key: 'id'` (`proto/tracker/tickets/list.ts:17`). Other examples name the field `key` (`proto/ship/apps/list.ts:7`, `proto/ship/env/vars/var.schema.ts:6`), and the hint says "Use a key the list command answers" (`proto/tracker/tickets/show.ts:7`). naming.md:403 has `id()` as an open row | yes: the description says "id", as the field does (2026-12-07) |
| X-15 | A | A host name of an environment | `domain` / `host`, "host name" | reader: caller of ship; the command line and codes of ship | `proto/ship/env/domains/add.ts:10` `does: 'serves an environment under one more host name',`, `:13` `host: z.string()...`, `:27` `return { domain: await act.send('the new host name', request, Domain) };`; `proto/ship/env/issues.ts:4-5` `BAD_HOST`, `HOST_TAKEN`; `proto/ship/env/domains/list.ts:9`, `:14` `key: 'host',` | in `proto/ship`: domain 19, domains 21, Domain 9; host 21, "host name" 6, "host names" 3 | The caller types `ship env domain add --host ...` | it stays: a domain has a host name, as a ticket has an id (2026-12-07) |
| X-16 | A | The directory of the seed of a test | `test/seed` / `tests/seed` | the test files | `proto/examples/hello.test.ts:7` `const samples = { seed: { home: 'test/seed' }, skillFile: 'SKILL.md' };` (guide:1948); `proto/examples/program.test.ts:9` `seed: { here: 'tests/seed' },` (guide:1890); `proto/ship/tests/ship.test.ts:48` | occ: `test/seed` proto 4, guide 1; `tests/seed` proto 3, guide 2; `tests/seed/home` and `tests/seed/files` guide 2, cheat 1 | The guide and cheat sheet also show one directory per root below it (guide:1945, cheat:459) | yes: `tests/seed` everywhere (2026-12-07) |
| X-17 | A | A root: its constant, and its declared name | `gomod` / `module`; `named` / `files` | one line each | `proto/lintkit.ts:20` `const gomod = root('module', marker('go.mod'), {...});` (guide:1236); `proto/notes.ts:24` `const named = root('files', envDir('NOTES_FILES', '~'), {` (guide:1396); the same root as `files`: `proto/notes.types.ts:7` `const files = root('files', ...` | 18 root declarations in proto, 2 with another word (sig) | In `notes.ts` `files` is also the name of `ctx.files` | it stays: the names of the roots, `module` and `files`, would mislead as constants in these files (2026-12-07) |
| X-18 | A | A key that names no item | `UNKNOWN_<X>` / `<X>_NOT_FOUND` | the codes of the example tools | `proto/hello2.ts:43` `code('UNKNOWN_LANGUAGE', 'fix', 'Use a code the list answers')` (guide:405); `proto/tracker/tickets/show.ts:7` `code('TICKET_NOT_FOUND', ...` (guide:909); `proto/ship/env/issues.ts:3` `VAR_NOT_FOUND`; `proto/ship/releases/issues.ts:3` `RELEASE_NOT_FOUND`; `proto/lintkit.ts:43` `FINDING_NOT_FOUND` | UNKNOWN_ 1, _NOT_FOUND 4 (sig) | All five are raised by the command that `detailOf` names. adx has both forms itself: `UNKNOWN_COMMAND`, `UNKNOWN_OPTION` and `FILE_NOT_FOUND`, `ROOT_NOT_FOUND`. The four constants of the `_NOT_FOUND` codes are `noTicket`, `noVar`, `noRelease`, `noFinding` | yes: `LANGUAGE_NOT_FOUND`, as the four other examples say (2026-12-07) |
| X-19 | A | What a command answers on success | `out` / `result` / "answer" / `output` | handler, test, comment, option of `read` | `proto/examples/read.ts:15` `text: out => out.greeting,`; `proto/lintkit.ts:58` `next: out => (...)`; `proto/examples/hello.test.ts:17` `assert.equal(replaced.result?.replaces, true);`; `proto/tracker/tests/types.ts:57` "`after` gets the answer of the real run"; `proto/tracker/tickets/show.ts:14` `output: Ticket,` | `out` as that parameter: proto 6 lines, guide 2; `.result` F: proto 6 lines | The parameter name `out` is the API's own: `src/command/types.ts:91`, `:107`, `:156`, `src/command/after.ts:38`. Decision 5 kept `result`, decision 12 says "output". Same reader, different containers | the parameter `out` of `text`, `next` and `after` becomes `result`, the word of the JSON; `output` stays the schema of the answer (2026-12-07) |
| X-20 | B | The text of a note, the option that renders a result, the read of a file, and a kind of response | `text` | file `proto/notes.ts` | `:40` `text: multiline().describe('the note itself, Markdown'),`; `:82` `text: out => ...`; `:95` `await from.text(LIMIT)`; `:116` `web.get(url, 'text', { at: 'url' })` | 4 meanings in one file (sig) | Three are words of the API, which row 4b of the first search lists; the example adds the field. guide:1345 | it stays: three meanings are words of the API in different contexts, the fourth is a field of the note (2026-12-07) |
| X-21 | B | The tool, and the casual greeting of a language | `hello` | file `proto/hello2.ts` | `:21` `{ code: 'ar', name: 'Arabic', hello: 'Marhaba', ...}`; `:80` `hello: z.string().describe('the casual greeting'),`; `:126` `export const hello = tool({` | 2 meanings (sig) | A word of the example only. guide:370 | it stays: a word of the example's own subject (2026-12-07) |
| X-22 | B | A group of commands, the names of the friends, and their count | `friends` | file `proto/hello2.ts` | `:136` `friends: { add, count },`; `:139` `const friends = await friendNames();`; `:121` `: { friends: names.length };` | 3 meanings (sig) | A word of the example only. guide:571, :618; cheat:89 | it stays: a word of the example's own subject (2026-12-07) |

### Checked, not a finding

- The constant of a list command differs from its command word (`tickets` under `list`, `findings` under `check`): the guide states this as the rule (guide:904, guide:1289; README:116).
- `LANGUAGES`, `Language`, `languages`, `language` in `hello2.ts`: one word in four roles, told apart by case and number.
- Group names are plural in hello (`friends`) and singular in tracker and ship (`ticket`, `app`, `release`, `env var`): a plural beside its singular is one word by the rule.
- `var` and `variable` in ship: short and long form are one word by the rule; README:108 gives the reason (`var` is reserved).
- `change` under `switch`, `exportNames` under `export` (`datafolder.ts:86`): `switch` and `export` are reserved words.
- `LIMIT`, `SOURCE_BYTES`, `FILE_LIMITS.noteBytes` for the most bytes to read: the same pair as row A2-1, which is answered.
- `NoteIn`: see C-3. `Friend3` beside `FriendV3` (`stored.ts:58-59`): two different names for two things.
- `inFile`, `outFile`, `envDir`, `envUrl`, `runDir`: each word tells two exports apart.
- `skillFile`: "File" tells the path from `skill`, the name of the skill at `tool`.
- `pageSize`: in the spec of `list` no other word says what the size is of.
- `ListCommand`, `CommandStep`, `RootSource`, `GlobalUse`, `InvokeOptions`, `RunOptions`, `ReadSpec`, `ListSpec`, `EffectSpec`, `ToolSpec`: each first word tells the type from a sibling.
- `issueAnswer`, `atField`: kept by decision 12 and row A1-12.
- `NOT_A_FILE`, `NOT_A_DIRECTORY`: the article could go by the test, but decision 10 set `NOT_A_DIRECTORY`. `ALREADY_EXISTS`: a confirmed row.
- The codes on `_REFUSED`, `_FAILED`, `_NOT_FOUND`: without the word the name no longer says the fault.
- The limit names with "server": the list `limits` does not say "server" itself.
- A code constant shorter than its code (`noFormal` for `NO_FORMAL_GREETING`, `tooSlow` for `CONVERSION_TOO_SLOW`, `frozen` for `ENV_FROZEN`): the caller reads the code without the file around it.
- `answer` as the constant of an `invoke` result (4 test lines): the type is `Answer`, which decision 12 kept.
- `samples`, `routes`, `options`, `request`, `path`, `planned`, `at` in the examples: each is the API's own word.
- `status` (command of ship, `proto/ship/apps/status.ts:5`) and adx's `status()`: different files, never both in one.
- `describe` (command in `check.ts:61`) beside Zod's `.describe()`: a constant and a method.
- `kind` of a friend in `check.ts`: free once decision 19 is built.
- `label` as an input field of tracker (`create.ts:13`) and, after row A2-3, as the option of `remote` in `core/tracker.ts`: same reader, different files, so not class B.
- Old words that the decisions already rename, in proto: `does`, `shapes` and "shape", `fake`, `as`, `rel`, `kind`, `--json`, `out` and `exit` of `Ran`, `seconds`, "folder", "address", "format number", "The server answers 409". Not reported again.
- guide:567 says "`start`, a property of the tool" once; elsewhere "option".

### Not checked

- The prose of `docs/guide.md` and `docs/cheatsheet.md` was searched by word and by signature pattern, not read line by line. Only the `ts` blocks are covered in full, through the files of `proto/`. That each block stands line for line in `proto/` was taken from the rule of the repository, not compared.
- `docs/guide.de.md`, `docs/cheatsheet.de.md`, the README of the repository, `tests/`, `dist/`, `design/code-mode/`.
- For class C the public API was read in `src/api.ts`, `src/types.ts`, `src/node/index.ts`, `src/test/index.ts`, `src/core/codes.ts`, `src/command/types.ts`, `src/core/files.ts`, `src/core/remote.ts`, `src/core/step.ts`, `src/core/source.ts`, `src/core/listing.ts`, `src/tool/tool.ts`, `src/test/run.ts`, and the head of `src/core/program.ts` (lines 1 to 130). Other signatures were read by their `export` line only. The functions of `src/node/` were checked by name only.
- The words of the JSON a caller reads (the keys of `schema`, of help, the limit names) were not searched for class C beyond the limit names.
- Generic type parameters and message texts of `src/` were not checked.
- The rows were not compared with the reports of the other agents.

**Files of `proto/` read in full (all 84):** `SKILL.md`, `hello.ts`, `hello2.ts`, `hello2.types.ts`, `global.ts`, `lintkit.ts`, `needs.ts`, `notes.ts`, `notes.types.ts`, `rules.ts`, `tsconfig.json`; `examples/`: `assets.ts`, `assets.types.ts`, `check.ts`, `check.types.ts`, `datafolder.ts`, `datafolder.types.ts`, `effect.ts`, `hello.test.ts`, `hello.test.types.ts`, `parts.ts`, `parts.types.ts`, `program.ts`, `program.test.ts`, `program.types.ts`, `read.ts`, `refuse.ts`, `stored.ts`, `stored.types.ts`; `tracker/`: all 13 files; `ship/`: `README.md` and all 41 other files.
