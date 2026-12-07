# adx names: today, meaning, proposed name

Every name an author of a tool writes or a caller of a tool reads, with what it means or does,
and the name the research proposes. The last column is for the person: yes or no per row.

- Source: three research reports of 2026-12-07, one per area, each against a list of well-known
  projects that was fixed before the search. The reports with all sources stand in
  `naming-evidence.md` beside this file. A name the reports mark "(unverified)" does not count.
- Nothing is changed in adx yet.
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
and `look`. They wait for the person's own word.

## 1. Decisions that span more than one row

Each of these is one decision that moves several rows at once.

| # | Decision | What the research found | What follows from a yes | OK? |
| --: | :-- | :-- | :-- | :-- |
| 1 | `does` becomes `description` | Rename: 10 of 13 votes; the two other areas agree (2 of 3, 8 of 10) | The option `does` of `tool`, the commands and `root`, `Step.does`, `Choice.does`, the argument of `tell`, and the JSON word `does` | |
| 2 | The word "refused" becomes "error" | Only the text head `refused (...)` to `error (...)` has a winner (4 of 5). `Refused`, `ctx.refuse`, `issues` and the codes on `_REFUSED` are undecided: the projects share the word "error" as a part, but no one name wins | Crosses the word "refusal" used throughout (`RefusalError` in `@honeyglass/utils`). One decision for the whole family | |
| 3 | `shapes` and `shape` become `schemas` and `schema` | Rename: "schema" in 5 of 5. adx already says `schema` for the same thing (the built-in command, the exported `schema`, the code `SCHEMA`), so the word keeps one meaning | The option `shapes` of `tool`, the argument `shape` of `check`, `file.json` and `stored`, and the words `shapes` and `shape` in the answer of `schema`. Two words for one thing become one | |
| 4 | The code `SCHEMA` gets the name of its fault | Undecided: 8 of 9 say "invalid", but no project has one name. Candidate `INVALID_INPUT` | Stands on its own; row 3 does not need it | |
| 5 | `result` becomes `data` | Rename: 3 of 4 votes. JSON-RPC with MCP, the protocols agents speak, say `result` | The type `Answer` to `Result` is undecided (2 votes) and only free once the field `result` has another name | |
| 6 | `hint` stays, or becomes `suggestion` | Undecided in both places: the argument of `code()` has 2 of 3 for `suggestion`; for the JSON word the projects give a link, not a sentence | One decision for the argument, the JSON word and the text label | |
| 7 | A limit is named as a limit, not by its unit | `seconds` to `timeout` and `server time` to `server timeout` have a winner but are a conflict. `redirects` to `maxRedirects` and `bytes` to `maxResponseSize` are undecided (2 of 3 each) | `timeout` is a code option of `program` today. It is free once that option has another name (candidate `timedOut`, undecided) | |
| 8 | `fake` becomes `mock` | Rename: 5 of 5 votes. The list held mocking libraries only | `fake()`, `fakes`, `Fake`, and the variables `ADX_FAKES_ONLY` and `ADX_FAKE_ORIGINS` | |
| 9 | `--replace` stays, or becomes `--force` | Undecided: 4 of 8, a tie. `--force` is wider in the projects | `effect({ replace })`, `invoke({ replace })`, `Written.replaces` | |
| 10 | "folder" or "directory" | Undecided: one project for `NOT_A_DIRECTORY`, 2 of 3 for `readDir` | The API of adx says `dir`; its codes and its prose say "folder" | |
| 11 | `next` means two things | Undecided: the steps after a success, and the cursor of the next page. A longer word with "next" in 5 of 8, the exact word in 2 | `Listing.next` and the JSON word `next` of a list | |
| 12 | "answer" becomes "output" or "response" | Rename for the two limit names: `output` 4 of 4, `response` 5 of 5 | "answer" is the word of adx in its types (`Answer`, `issueAnswer`) and its docs | |
| 13 | `command` in the JSON, `run` in the text (TODO #34) | No comparison: no project has a JSON field for a command to run. In text, 4 of 7 use the verb "run", inside a sentence | The research decides nothing here | |
| 14 | What an option takes: `takes`, `switch`, `text` become `type`, `boolean`, `string` | Rename: 4 of 4, 4 of 4 and 5 of 5 | Also ends the double use of `text` with `--output text` | |
| 15 | What a call left: `Ran.out` and `Ran.err` become `stdout` and `stderr` | Rename: 3 of 3 votes each | `Ran.exit` to `exitCode` is undecided (1 vote of 3) | |
| 16 | A type stands in the singular; what is made from it is singular for one and plural for several | Not from the research: the person's rule of 2026-12-07. Types in the plural today: `Commands`, `Values`, `Files`, `Changes`, `Kinds`, `Samples`, and inside `Shapes` | Each of these types gets a singular name, or the name of its collection, such as `CommandTable`. A value that holds several stays in the plural, such as `commands` and `issues` | |
| 17 | `--json` means input in adx | Undecided: no word wins for the input (`--cli-input-json` in aws, `--input` in gh api, `-f` in kubectl). But `--json` means JSON output in gh, the npm CLI, terraform and clig.dev, and no project of the list uses it for input | An agent that knows those tools may read `--json` as "answer in JSON". A change touches every call of every tool built with adx | |
| 18 | One word, several meanings inside adx | Not from the research. `run`: the handler of `read` and `list`, `program.run`, `run()` of the test kit, `adxcheck run`, and the text label of an issue's command. `kind`: of a refusal, of a command, of stored data, of the place of a root. `dir`: the field schema `dir()`, `root.dir` and `program.dir`, beside `runDir` and `envDir`. `next`: row 11 | Each meaning but one would need another word. Belongs to the person's line "one word per thing" | |

## 2. Renames

Another word wins, and it is free in adx.

### Commands and what an author declares (2)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `does` | option of `tool`, `read`, `list`, `effect`; member of `Step`, `Choice`; argument of `tell` | One line that says what the thing does | `description` | cmdr: `description`, `summary` [1]; yargs: `desc`, `describe`, `description` [3]; oclif: `summary`, `description` [6]; citty: `meta.description` [14]; clip: `usage.description`, `details` [17]; Zod: `.describe()`, `.meta({ description })` [46]; MCP: `description`, `title` [48]; OAS: `summary`, `description` [56]; TF: `description` [60]; JSch: `description` [66]; cobra: `Short`, `Long` [20]; clap: `about`, arg `help` [23][24]; click: `help`, `short_help` [30]; typer: `help` [35] | 10 of 13 votes (typer builds on click and counts with it). No project uses a verb. adx fields already use Zod's `.describe()` | |
| `shapes`, parameter `shape` | option of `tool`, parameter of `check` | Named schemas that `schema <name>` prints | `schemas` | The store: OAS `components.schemas` [56]; JSch `$defs` [67]; Zod `z.registry()` [46]. The thing: "schema" in Zod [44], MCP [48], OAS [56], JSch [67], TF [63] | The thing is "schema" in 5 of 5. adx already says `schema` for the same thing: the built-in command that prints a schema, the exported `schema` that points to it, and the code `SCHEMA`. So this is no conflict, and one word goes (the person, 2026-12-07). In Zod, `.shape` is the field map of an object | |

### Files, roots, remotes, programs, stored data, test kit (3)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `Ran.out` | field | What the call wrote to stdout | `stdout` | Node, execa, zx, Deno, Python: `stdout` [4][36][37][5][41] | 3 of 3 votes (Node with execa and zx, Deno, Python) | |
| `Ran.err` | field | What the call wrote to stderr | `stderr` | the same five: `stderr` | 3 of 3 votes (Node with execa and zx, Deno, Python) | |
| `fake()`, `fakes`, `Fake` | function, option, type | Stands in for a remote or a program in a test | `mock`, `mocks`, `Mock` | undici: `MockAgent`, `MockPool` [30][31]; vitest: `vi.mock()`, `vi.fn()` [59][60]; jest: `jest.mock()`, `jest.fn()` [63][62]; nock: "mock", "interceptor" [58]; msw: "mock", "request handler" [53]; Playwright: "Mock APIs", `page.route()` [67] | 5 of 5 votes (vitest and jest count once). The list held mocking libraries only; a library that says `fake`, such as Sinon, was not on it. `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` would follow | |

### What the caller reads or types (7)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `result` | JSON word | The payload of a success | `data` | GraphQL `data` [80]; JSON:API `data` [81]; Zod `data` [77]; JSON-RPC `result` [69]; MCP `result` with `content`, `structuredContent` [70]; Stripe, Google, k8s: the object itself | 3 of 4 votes (GraphQL, JSON:API, Zod). JSON-RPC with MCP, the protocols agents speak, say `result`. Stripe, Google and k8s have no wrapper and do not count. adx's `check()` already answers `data` | |
| `takes` | JSON word | The kind of value an option takes | `type` | docker "Type" [26]; npm `type` [22]; terraform `type` [34]; MCP `type` [72] | 4 of 4 (docker, the npm CLI, terraform, MCP). adx answers have no `type` today | |
| `switch` | value of `takes` | An option without a value | `boolean` | docker `bool` [26]; terraform `bool` [34]; npm `Boolean` [22]; aws `(boolean)` [45,47] | 4 of 4: `bool` in 2, `boolean` in 2, one word by the short-form rule; `boolean` is the spelling of TypeScript. The hint of `UNEXPECTED_VALUE` says "switch" too | |
| `text` | value of `takes` | An option with a string value | `string` | docker `string` [26]; kubectl `string` [12]; npm `String` [22]; aws `<string>` [40]; terraform `"string"` [34] | 5 of 5. Also ends the double use with `--output text`. The usage `--name <text>` follows | |
| `place` (of a root) | JSON word | Where the root lies by default | `location` | docker "location" [27]; terraform "location" [35]; cargo "Location" [55]; npm "location" [22]; aws "location" [44]; git "path" [57]; gh "directory" [3]; kubectl "Default cache directory" [17] | 5 of 8. The evidence is the prose of the docs, not a field name. adx's own `envDir(variable, location)` already says `location` | |
| `answer`, `server answer` | limit names | The tool's own output; what a server sends back | `output`, `server response` | Own output: gh "Output JSON" [2]; kubectl "Output format" [12]; aws "output" [39]; clig.dev "output" [1]. Server: JSON-RPC "Response object" [69]; GraphQL "response" [80]; GitHub "response" [92]; gh api "response" [4]; RFC 9457 [75] | `output` 4 of 4 (gh, kubectl, aws, clig.dev), `response` 5 of 5. adx already says `--output` and `read({ output })`. "answer" is adx's word in docs and types too | |
| `refused (<kind>): <state>` | text label | The head of a refused call | `error (<kind>): <state>` | git `error:`, `fatal:` [66]; kubectl `error:`, "Error from server" [19]; terraform "Error:" [33]; docker "Error response from daemon:" [30]; cargo `error:` (unverified); npm `npm error` (unverified); gh: the message without a label [11] | 4 of 5 (two more are unverified and do not count). One decision with the word "refused" elsewhere, which is undecided | |

## 3. Conflicts

Another word wins, but adx already uses it for another thing.

### Files, roots, remotes, programs, stored data, test kit (2)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `seconds` | option of `remote`, `program` | Time limit of one try, or of a run | `timeout` | ky, axios, got: `timeout` [32][33][34]; undici: `headersTimeout`, `bodyTimeout` [27]; Node, execa, zx, Python: `timeout` [4][36][39][41]; Deno: `signal` [5] | 5 of 6 votes (ky, axios, got, Node with execa and zx, Python). With `program › timeout`, a code option. The value there is in milliseconds, in Python in seconds | |
| `program(name, …)`, `Program`, `tool › programs` | function, type | Declares an external executable the tool runs | `command` | Node: `command` (`spawn`), `file` (`execFile`) [4]; Deno: `Deno.Command` [5]; zx: "command" [39]; Python: "command" [41]; execa: `file` [36] | 3 of 3 votes (Node with execa and zx, Deno, Python). With adx's commands (`Command`, `commands`, `step.command`) | |

### What the caller reads or types (1)

| Name today | Kind | What it means or does | Proposed name | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `server time` | limit name | The longest one try may take | `server timeout` | kubectl `--request-timeout` [17]; aws `--cli-read-timeout` [40]; npm `fetch-timeout` [22]; cargo `http.timeout` [56]; Node `ETIMEDOUT` [82] | 5 of 5. `timeout` is an option of `program` today. Decided with `seconds` | |

## 4. Undecided, with a candidate

No word wins, but the research names a candidate. The name stays unless the person says otherwise.

### Commands and what an author declares (4)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| argument `hint` of `code` | argument | A sentence that says how to fix the issue | `suggestion` | oclif: `suggestions` [6][9]; clap: `ContextKind::Suggested`, printed as `tip:` [26][27]; TF: `Detail` [61]. Near (generated "did you mean"): cmdr `showSuggestionAfterError` [1]; cobra `SuggestFor` [20]; yargs `recommendCommands` [3] | 2 of 3: fewer than three votes for the word. In 4 projects "hint" means non-binding metadata. The JSON word `hint` is undecided too | |
| `Refused` | class | The error a handler returns or throws; carries the issues | a class named `<X>Error` | Zod: `ZodError` [44]; cmdr: `CommanderError` [1]; yargs: `YError` [5]; oclif: `CLIError` [9]; citty: `CLIError` [16]; clip: `UsageError` [19]; clap: `Error` [26]; MCP SDK: `ProtocolError`, before `McpError` [54]; click: `ClickException` [31]; typer: `typer.Exit` [39] | 8 of 10 share the ending `Error`, but no one name has a majority (`<Lib>Error` in 3, `CLIError` in 2). A pattern, not a name. Crosses the word "refusal" (`RefusalError` in `@honeyglass/utils`) | |
| ctx `refuse` | handler context | Makes the refusal a handler or a source returns | `error` | cmdr: `program.error()` [1][2]; oclif: `this.error()` [6]; clap: `cmd.error()` [23]; TF: `Diagnostics.AddError()` [62]; MCP: `isError: true` [53][54]; click: `ctx.fail()` [30]; Zod: `ctx.addIssue()` [43] | The method name `error()` in 3 of 7, not more than half; the word "error" in 5 of 7 is a pattern. One decision with `Refused` | |
| `Answer` | type | The JSON a call answers | `Result` | MCP: `CallToolResult` [48]; click: `Result` [34]; typer: `result` [38]; OAS: Response Object [56] | 2 votes (MCP `CallToolResult`, click `Result`; typer builds on click): fewer than three. The word would also collide with `Answer.result` | |

### Files, roots, remotes, programs, stored data, test kit (7)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `root.list(folder, suffix, { at, as })` | method | The entries of one folder whose names end in the suffix | `readDir` | Node: `readdir()` [1]; Deno: `readDir()` [5]; Web FS: `values()`, `entries()` [11]; Bun: points to `readdir` of `node:fs` [9] | 2 of 3 (Node, Deno): fewer than three votes. Bun has no word of its own. Today `list` is also the command kind `list()` | |
| `stored.from(version, shape, up)` | method | Declares an older format and the step that converts it up | `migrate` | Redux Persist: `migrate`, `createMigrate(migrations)` [51]; Prisma: "migration", `prisma migrate` [45]; Dexie: `.upgrade(fn)` [48]; Zod: none | 2 of 3 (Redux Persist, Prisma): fewer than three votes | |
| `redirects` | option of `remote` | Most redirects followed | `maxRedirects` | axios: `maxRedirects` [33]; got: `maxRedirects` [34]; undici: `maxRedirections` [29]; Fetch, ky: `redirect: 'follow' \| 'error' \| 'manual'`, no count [23][32] | 2 of 3 (axios, got; undici says `maxRedirections`): fewer than three votes | |
| `bytes` | option of `remote` | Largest answer | `maxResponseSize` | ky: `maxResponseSize` [32]; undici: `maxResponseSize` [28]; axios: `maxContentLength` [33]; got, Fetch: none | 2 of 3 (ky, undici; axios says `maxContentLength`): fewer than three votes | |
| `timeout` | option of `program` (a code) | Code when the run takes too long | `timedOut` | Node: `subprocess.timedOut`, `error.timedOut` [4]; execa: `error.timedOut` [36]; Python: `TimeoutExpired` [41] | 1 vote of 2: execa builds on Node and counts with it; Python says `TimeoutExpired`. There `timeout` is the limit and `timedOut` the outcome | |
| `Ran.exit` | field | The exit code | `exitCode` | Node: `subprocess.exitCode` [4]; execa: `exitCode` [36]; zx: `exitCode` [37]; Deno: `code` [5]; Python: `returncode` [41] | 1 vote of 3: Node, execa and zx count once; Deno says `code`, Python `returncode` | |
| `stdin` | option of `run` | The text piped in, or `null` | `input` | Node (`spawnSync`), execa, Python: `input` [4][36][41]; `stdin` there sets up the stream; Deno: `stdin: 'piped'` [5] | 2 votes (Node with execa, Python): fewer than three. The word would also collide with `input` of a command | |

### What the caller reads or types (7)

| Name today | Kind | What it means or does | Candidate | How the projects name it | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `--replace` | switch | Lets a write replace an existing file | `--force` | git `-f, --force` [59]; npm `--force` [22]; cargo `-f, --force` [52]; clig.dev `-f, --force` [1]; terraform `-force-copy` [37]; kubectl `--overwrite` (label), `--force` (replace) [15,14]; gh `--clobber` [7,8]; aws `--no-overwrite`, overwrites by default [46]; docker cp: no flag, overwrites [28] | 4 of 8, a tie. `--force` is wider in the projects (any safety check); the narrow words are `--overwrite` and `--clobber` | |
| start answer (tool alone), group alone | built-in answer | Name, version, does, commands, first steps | help | clig.dev "concise help text" [1]; git: common commands [64]; npm "Usage:" [24]; terraform "Usage:" [36]; docker usage template [29]; gh help [9,10] | `help` 3 of 6, `usage` 3 of 6, a tie. A docs term only; nobody types it. In adx `--help` already means "what one command takes" | |
| `SCHEMA` | code | The input fails the schema | `INVALID_INPUT` | JSON-RPC "Invalid params" [69]; MCP `INVALID_PARAMS` [72]; Google `INVALID_ARGUMENT` [87]; Stripe `invalid_request_error` [83]; GitHub `invalid`, "Validation Failed" [92]; k8s `Invalid` [95]; Node `ERR_INVALID_ARG_VALUE` [82]; Zod message "Invalid input" [78]; RFC 9457 "validation-error" [75] | 8 of 9 share the word "invalid", but no project has this name; a pattern, not a name. `SCHEMA` names the checker, the other codes name the fault | |
| `NOT_A_FOLDER` | code | The entry is no folder | `NOT_A_DIRECTORY` | Node `ENOTDIR` "Not a directory" [82] | One project has the code (Node `ENOTDIR`). "directory" is the word of git, cargo, gh, kubectl and terraform; the npm CLI and docker cp say "folder". Decide folder against directory once | |
| `SYSTEM_REFUSED` | code | A system error at a file of the tool | `SYSTEM_ERROR` | Node `SystemError`, `ERR_SYSTEM_ERROR` [82]; sysexits `EX_OSERR` "system error", `EX_IOERR` [98]; k8s `StorageReadError` [95] | 2 of 3: fewer than three votes | |
| `UNKNOWN_ERROR` | code | Any other error, a bug | `INTERNAL_ERROR` | JSON-RPC "Internal error" [69]; MCP `INTERNAL_ERROR` [72]; Google `INTERNAL` and `UNKNOWN` [87]; k8s `InternalError` and `Unknown` [95]; sysexits `EX_SOFTWARE` "internal software error" [98]; Stripe `api_error` [83] | The exact name in 2 of 5 votes (JSON-RPC with MCP, k8s); "internal" as a part in 4 of 5. Google's `UNKNOWN` is closer in meaning | |
| `issues` | JSON word | The problems of a refusal | `errors` | GraphQL `errors` [80]; JSON:API `errors` [81]; GitHub `errors` [92]; RFC 9457 `errors` (example) [75]; Zod `issues` [76]; k8s `causes` [94]; Google `details`, `field_violations` [86,88]; JSON-RPC, Stripe: one `error` [69,83] | 3 of 6 votes, a tie (GraphQL, JSON:API, GitHub). RFC 9457 has `errors` only in an example; JSON-RPC and Stripe have one `error` and no list. Zod, which adx builds on, says `issues` | |

## 5. Rows that follow another row

Each is decided with the row its note names.

### Commands and what an author declares (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `Global` | type | What `global()` returns |  | Follows `global` | |
| `Needs`, `After`, `Hint`, `Tool` | types | What `needs()`, `after()`, `hint()`, `tool()` return |  | Each follows its function | |
| `Listing.next` | member | Cursor of the following page | `nextCursor` | Follows `next` (list) of the caller area, which is undecided. Only MCP has pages here; it says `nextCursor` | |

### Files, roots, remotes, programs, stored data, test kit (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `does` | option of `root` | One line on what the root holds | `description` | Follows `does` of the commands. Here 2 of 3 (Web FS, Zod) | |
| `shape` | argument of `file.json`, `stored`, `stored.from` | The Zod schema of the content | `schema` | Follows `shapes` of the commands (rename). Here 2 of 3 | |
| `'missing'`, `'timeout'` | values of `fake(program, …)` | How a faked run fails |  | Follow `program › missing` and `program › timeout` | |

### What the caller reads or types (3)

| Name today | Kind | What it means or does | Proposed name | Note | OK? |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `does` (step, command, option, value, root, kind, limit) | JSON word | What a thing does | `description` | Follows `does` of the commands. Here 8 of 10 | |
| `shapes`, `shape` | JSON word | Named schemas that `schema <name>` prints | `schemas` | Follows `shapes` of the commands (rename) | |
| `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` | variables | Set by the test kit: close network and programs; the origins of the fakes |  | Follows `fake`. Prefix and form match the projects (`GIT_`, `DOCKER_`, `CARGO_`). git marks test-only variables with `TEST` | |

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
| `--json -` | option value | Reads the object from stdin | 5 of 5 | |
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
| `variables`, `variable` | JSON word | The environment variables the tool reads | adx itself has two words: `variable` here, `ENV_MISSING` and `--env` elsewhere | |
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
| `Choice` (`value`, `does`) | type | One listed value and what it is | No majority. `does` follows the rename to `description` | |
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
| `as` | option of `dir`, `inFile`, `outFile`, `root.file`, `root.list`, `remote`, `program` | The word a message names the thing by | No majority. `check(..., { as })` means something else in adx. #22? | |
| `at` | option of `root.file`, `root.list`, public `get`, `program.run` | The input field (or root) a refusal is reported at | One project; its word `path` is `issue.path` in adx. #22? | |
| `root.file(rel, { at, as })` | method | A file of the root by its path; nothing is read yet | `open` 2 of 4, no majority. Bun's lazy `file` is the same idea | |
| `rel` (`file.rel`, `dir.rel`, argument) | property, argument | Path relative to the root | `path` 2 of 4, and `path` is taken (`issue.path`). No project shortens to `rel` | |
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
| `answer` | argument of `get`, `act.send` | Zod schema of the body, or `'bytes'`, `'text'` | 2 against 2. All five say "response" where adx says "answer" (other slice) | |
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
| `reply(status, body?, headers?)`, `Reply`, `Reply.status` | function, type | The answer of a faked route with a status | `reply` 2 of 4, the others differ | |
| `Samples` | type | `fakes`, `env`, `seed`, `skillFile` | One project. #22? (`Samples` beside `RunOptions`) | |
| `RunOptions` | type | What `run` takes | Matches the pattern | |
| `seed`, `--seed ROOT=folder` | option | One folder of files per root, copied in before the call | No majority | |
| `adxcheck report`, `adxcheck run` | commands of the bin | One line per rule, exit 0; or a refusal per broken rule | No majority | |

### What the caller reads or types (39)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `--json <object>` | option | The whole input of a command as one JSON object | No majority. But `--json` means JSON output in gh [2], npm [22], terraform (`-json`) [32] and clig.dev [1]; no project uses it for input | |
| `--output text` or `json` | option | Forces the form of the answer | No majority: `--json` as a switch 4 of 9, `--output` 2, `--format` 2. clig.dev lists `-o, --output` as "Output file" | |
| `--page <cursor>` | option | The page the previous answer named | No majority ("page" 3 of 8) | |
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
| `kind` | JSON word | The class of a refusal | No majority. k8s uses `kind` for the type of an object [94] | |
| `path` (issue) | JSON word | Where the issue stands | No majority. Zod and GraphQL use an array; adx a dotted string, as Google's `field` | |
| `hint` (issue, `codes`); text label `hint` | JSON word, text label | What to do about it | Projects give a link, not a sentence. git is the only one with the label, and it says `hint` | |
| `fields`, `field` (help) | JSON word | The named inputs of a command | No majority (field 3, param 3) | |
| `number`, `json` | values of `takes` | A number; a field of `--json` only | No majority | |
| `required`, `default` | JSON word, text note | A field must be given; its default |  | |
| `repeats`; note `again for more` | JSON word, text note | The option may be given more than once | No shared word for the key. The phrase is "multiple times" in 2 of 3 | |
| `roots`, `root` | JSON word | The folders the tool may use | MCP uses the same word for the same idea | |
| `remotes` | JSON word | The servers the tool talks to | No majority | |
| `most` (of a limit) | JSON word | The number of the limit | No majority (max 3, limit 3); `limit` is taken by the name of the limit | |
| `server retries`, `server pause`, `server redirects`, `stdin`, `page`, `list`, `changes`, `changes file`, `name` | limit names | The other limits | "retries" agrees. No majority for "pause" (backoff 2, delay 1) | |
| `pageSize` | JSON word | Items per page | 4 of 8 | |
| `items` (list) | JSON word | The items of one page | No majority | |
| `next` (list) | JSON word | The cursor of the next page | 5 of 8 have "next"; no majority for one longer word. Same word as the steps of the answer | |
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
| `next` | option of a command and of `tool` | The steps after a success | `next` is also the cursor in `Listing.next` | |
| `hint` | function | Names the command that helps with one code | It fills the issue's `command`, not its `hint`. #22? | |
| `hints` | option of `tool` | The list of `hint()` values | Follows `hint()` | |
| `tell` | function | A step for the person: text, no command | #22? | |
| `schema`, `schema.step` | const, method | A step to the built-in `schema` command | No project has such a step. The word "schema" itself is that of Zod, MCP, OpenAPI and Terraform. #22? | |
| `start` | option of `tool` | First steps of the answer when the tool is called alone |  | |
| `skill` | option of `tool` | Name of the agent skill |  | |
| `needs` | function | A source answers: these fields first | `needs` is also a method of `CommandStep` with another meaning | |
| `fresh`, `Fresh` | function, type | Source of a new name: answers the names taken |  | |
| `keyOf`, `detailOf`, `ListRef` | functions, type | The field takes a key of a list command; `detailOf` also marks the one-item command | #22? (one function with a role) | |
| `key` | option of `list` | The field that names an item |  | |
| `outline` | option of `list` | The fields a page shows by default | #22? | |
| `paged` | function | Cuts one page out of a whole array | #22? | |
| `replace` | option of `effect` | `false` or `'always'` for `--replace` |  | |
| `look` | option of `effect` | The call that shows whether a send took effect | 1 project. #22? | |
| ctx `act` | handler context of `apply` | The sender of `apply` |  | |
| ctx `files` | handler context of `plan` | The staged writes | Type `Files` is another slice | |
| `Kind`, argument `kind` of `code` | type | Who acts next: `fix`, `retry`, `ask`, `bug` | adx uses "kind" for four things, and `Kinds` means command kinds | |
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
| `limit` | argument of `text`, `bytes`, `json`, `files.update` | Most bytes to read | The same idea is the option `bytes` on `remote` and `program` | |
| `files.update(file, limit, change)` | method | Stages a change of the old text by a function |  | |
| `Files` | type | The writes of a plan (`ctx.files`) |  | |
| `Changes` with `added`, `changed`, `removed`, `more` | type, fields | JSON paths or lines a replace changes |  | |
| `envUrl(variable, fallback, hosts?)` | function | Address from a variable, with a fallback and allowed hosts | #22? | |
| `public` | option of `remote` | The open web: any address a field names, `get` only |  | |
| `on` | option of `get` | Maps a status to the value `get` answers instead of failing | In got `on` registers a listener (`stream.on('response', …)`) [35] | |
| `paths` | option of `program` | Absolute paths to look at, in order |  | |
| `bytes` | option of `program` | Most bytes read back of `take` | adx caps a file, not stdout | |
| `put` | option of `program.run` | Files written and folders linked in before the start |  | |
| `take` | option of `program.run` | The file whose bytes the run answers |  | |
| `program.dir(rel)` | method | A folder beside the program | Third meaning of `dir`. #22? | |
| `runDir(rel?)` | function | A place inside the fresh folder a run starts in | `cwd` is taken (root source). #22? | |
| `tty` | option of `run` | Whether stdout is a terminal |  | |
| `exit(code, text?)`, `Exit`, `Exit.code` | function, type | A faked run that ends with an exit code and an error text | In Node `process.exit(code)` ends the process [3]. adx has two types `Exit` (src/core/answer.ts:29, src/program/fake.ts:19) | |
| `conformance(t, target, samples)` | function | The checks of the Agent DX rules, one subtest each |  | |
| `Checked` | type | A tool `tool()` made, as `run` takes it | #22? | |
| `skillFile`, `--skill-file` | option | The SKILL.md to check |  | |
| `dryRun`, `replace` | options of `invoke` | Dry run, and letting a write replace a file | Decide with `--dry-run`, `--replace` (other slice) | |

### What the caller reads or types (12)

| Name today | Kind | What it means or does | Note | OK? |
| :-- | :-- | :-- | :-- | :-- |
| `PATH_REFUSED` | code | The system refuses a path the caller chose (EACCES, EPERM, ENOENT, ENOTDIR, EROFS) | The code spans five system errors; no project has one name for that set. For a missing right alone the word is "permission denied" | |
| `URL_NOT_ALLOWED` | code | An address adx does not send to | Projects have "invalid URL" for a malformed one, nothing for an allow-list | |
| `ENV_MISSING` | code | A variable the tool reads is not set | No project has a code for it | |
| `OPTION_BEFORE_COMMAND`, `REPEATED_OPTION`, `PATH_OUTSIDE`, `NEWER_VERSION`, `DECLARATION`, `REMOTE_REFUSED`, `RULE_NOT_MET` | codes | adx's own cases | Nearest to `DECLARATION`: sysexits `EX_CONFIG`, `EX_SOFTWARE` [98] | |
| `fix`, `ask`, `retry`, `bug` | kinds | Who acts next after a refusal | No project names the class by what the caller does next | |
| `applied` | JSON word, text line | `false` on a dry run |  | |
| `state` | JSON word | What a refused call left |  | |
| `next` (top level); label `Next:` | JSON word, text label | The steps after a success | Same word as the cursor of a list, `result.next` | |
| `command` (step, issue); text label `run` (TODO #34) | JSON word, text label | The command line to run next | For #34: 4 of 7 use the verb "run", always inside a sentence, never as a label. No JSON precedent for either word | |
| `needs` (step); text `; needs` | JSON word, text label | The fields a step leaves open |  | |
| `programs`, `stored`, `skill`, `taken`, `lists`, `key`, `outline`, `global`, `kinds`, `codes`, `limits`, `limit`, `unit` | JSON words | Lists and facts of `schema`, `--help` and the start answer | Most mirror the author's API (other slices). For `outline`, GitHub says "summary representation" [93] | |
| `only in --json`, `option`, `values`, `taken`, "Nothing was changed." and the other state sentences | text labels, sentences | adx's own notes and sentences | Nearest: kubectl "unchanged" [20] | |
