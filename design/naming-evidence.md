# adx names: the research reports with their sources

The three reports behind `naming.md`, as the research returned them on 2026-12-07. Delete this
file together with `naming.md` once the renaming of adx is done (TODO #19).


---

# Report: Commands and what an author declares

Naming research for the slice "commands and declarations" is done: 70 rows, 67 fetched sources, 3 renames by rule, 2 conflicts, the rest keep or no comparison. Nothing changed, no file written in the repository.

Every project name below was read in a file fetched in this session (raw GitHub); the number in brackets is the source. Nothing is cited from memory, so no row carries "(unverified)". adx meanings were checked against `src/` (paths relative to the repository).

Abbreviations: cmdr = commander, clip = clipanion, OAS = OpenAPI 3.1.1, TF = Terraform (CLI docs and plugin framework), JSch = JSON Schema 2020-12, MCP = specification and TypeScript SDK. "#22?" marks a name TODO #22 may merge or drop; that is my guess. TODO #26 (sources of a root) touches no name of this slice.

## Result by rule

| Result | Names |
|---|---|
| rename | `does` to `description` (10 of 14); `Refused` to a class named `<X>Error` (8 of 10); `ctx.refuse` to `error` (the word in 5 of 7, the exact method name in 3 of 7) |
| rename, thin evidence | the `hint` argument of `code()` to `suggestion` (2 of 3 projects that have author-written advice) |
| conflict | `shapes` (common word `schemas`, taken by adx's `schema`); `Answer` (common word `Result`, taken by `Answer.result`) |
| keep or no comparison | everything else |

## Table

| Name today | Kind | What it means or does | How the projects name it | Proposed name | Result | Note |
|---|---|---|---|---|---|---|
| `tool` | function | Declares the whole CLI: name, version, commands | cmdr: `program`, `new Command()` [1]; yargs: `yargs()` [3]; citty: `defineCommand` (root) [15]; clip: `Cli` [18]; cobra: `rootCmd`, a `Command` [21]; clap: `Command::new` [23]; click: `Group` [30]; typer: `typer.Typer()`, "app" [40]; MCP: `McpServer` [52]; OAS: `info` [56] | none | keep | No majority (a root "command" in 4 of 10). MCP's `Tool` is one operation, which adx calls a command |
| `tool.main()` | method | Runs one call from argv | cmdr: `parse`, `parseAsync` [1]; yargs: `parse` [3]; citty: `runMain` [15]; clip: `runExit`, `run` [18]; cobra: `Execute` [20]; clap: `get_matches` [23]; click: `main` [30] | none | keep | No majority |
| `name`, `version` | options of `tool` | Name and version of the tool | cmdr: `.name()`, `.version()` [1]; cobra: `Use`, `Version` [20]; clap: `name`, `version` [23]; citty: `meta.name`, `meta.version` [14]; MCP: `Implementation.name`, `.version` [48]; OAS: `info.title`, `info.version` [56] | none | keep | Same words in 5 of 6 |
| `read`, `list`, `effect` | functions | The three kinds of command: answers data, answers pages, changes something | One declaration, no kinds: cmdr `.command()` [1]; yargs `.command()` [3]; oclif `class extends Command` [6]; citty `defineCommand` [15]; cobra `Command` [20]; clap `Command` [23]; click `Command` [30]; typer `@app.command()` [35]. Kinds: MCP `readOnlyHint`, `destructiveHint`, `resources/read`, `tools/list` [48]; OAS `get`, `post`, `put`, `delete` [56]; TF `Read`, `Create`, `Update`, `Delete` [63] | none | keep | Only 3 projects have kinds, with no shared word. `read` and `list` occur in MCP; `effect` has no counterpart in the list |
| `Kinds` | type | The three makers typed for one global input | none | none | no comparison | #22? |
| `global` | function | Declares the input every command shares | cmdr: "global options", `optsWithGlobals()` [2]; yargs: `.global()`, option key `global` [3]; clap: `Arg::global` [24]; cobra: `PersistentFlags()`, docs say "global flags" [20][21]; oclif: `baseFlags` [8]; typer: `@app.callback()` [36] | none | keep | `global` in 3 of 6 identifiers, and in cobra's prose |
| `global` (`GlobalUse`) | option of a command | `false`, or some global fields made optional | none | none | no comparison | #22? |
| `Global` | type | What `global()` returns | follows `global` | none | keep | |
| `after` | function | Next-step suggestions for a command, declared at the tool | OAS: `links` (Link Object) [56]; others: none | none | no comparison | In 5 projects "post" or "after" names code that runs after a command: cmdr `postAction` [1], cobra `PostRun` [20], oclif `postrun` [12], citty `cleanup` [14], click `result_callback` [30]. #22? |
| `next` | option of a command and of `tool` | The steps after a success | OAS: `links` [56]; others: none | none | no comparison | `next` is also the cursor in `Listing.next` |
| `hint` | function | Names the command that helps with one code | none | none | no comparison | It fills the issue's `command`, not its `hint`. #22? |
| `hints` | option of `tool` | The list of `hint()` values | none | none | no comparison | Follows `hint()` |
| `tell` | function | A step for the person: text, no command | none | none | no comparison | #22? |
| `schema`, `schema.step` | const, method | A step to the built-in `schema` command | No project has such a step. The word: MCP `inputSchema` [48]; OAS `schema` [56]; Zod "schema" [44]; TF `Schema` [63] | none | keep | #22? |
| `start` | option of `tool` | First steps of the answer when the tool is called alone | near: MCP `instructions` [48] | none | no comparison | |
| `skill` | option of `tool` | Name of the agent skill | none | none | no comparison | |
| `commands`, `Commands` | option of `tool`, type | The command table; a nested table is a group | cmdr: `.command()`, `.addCommand()` [1]; yargs: `.command()` [3]; cobra: `AddCommand`, `Commands()` [20]; click: `Group.commands` [30]; typer: `@app.command()` [35]; citty: `subCommands` [14]; clap: `subcommand`, `subcommands` [23]; MCP: `tools` [48] | none | keep | 5 of 8. A group is a "topic" in oclif [11] and a `Group` in click [30] |
| `does` | option of `tool`, `read`, `list`, `effect`; member of `Step`, `Choice`; argument of `tell` | One line that says what the thing does | cmdr: `description`, `summary` [1]; yargs: `desc`, `describe`, `description` [3]; oclif: `summary`, `description` [6]; citty: `meta.description` [14]; clip: `usage.description`, `details` [17]; Zod: `.describe()`, `.meta({ description })` [46]; MCP: `description`, `title` [48]; OAS: `summary`, `description` [56]; TF: `description` [60]; JSch: `description` [66]; cobra: `Short`, `Long` [20]; clap: `about`, arg `help` [23][24]; click: `help`, `short_help` [30]; typer: `help` [35] | `description` | rename | 10 of 14. No project uses a verb. adx fields already use Zod's `.describe()`. `description` is free in adx's API (only the SKILL.md frontmatter check reads the word, src/test/skill.ts:40). For a choice, click and clap say `help` [32][28], cobra "description" [22] |
| `input` | option of commands and of `global` | Zod object of the fields | MCP: `inputSchema` [48]; yargs: `builder` [4]; citty: `args` [14]; oclif: `flags`, `args` [8]; cmdr: `.option()`, `.argument()` [1]; cobra: `Flags()`, `Args` [20]; clap: `arg`, `args` [23]; click: `params` [30]; OAS: `parameters`, `requestBody` [56]; TF: `variable`, "input variables" [60] | none | keep | No majority |
| `output` | option of `read` | Schema of the answer | MCP: `outputSchema` [48]; OAS: `responses` [56] | none | keep | 2 projects, no shared word; MCP agrees |
| `example` | option of commands and of `global` | An example input | yargs: `.example()` [3]; oclif: `examples` [6]; clip: `usage.examples` [17]; cobra: `Example` [20]; OAS: `example`, `examples` [56]; Zod: `.meta({ examples })` [46]; JSch: `examples` [66] | none | keep | 7 of 7 |
| `values`, `Values` | option of commands and of `global`, type | Per field, where its allowed values come from; a value outside is refused | cmdr: `choices` [1]; yargs: `choices` [3]; click: `Choice` [33]; typer: "choices" (Enum) [41]; oclif: `options` [7]; citty: `options` [14]; Zod: `z.enum` [43]; JSch: `enum` [66]; OAS: `enum` [56]; clap: `PossibleValue` [28]; cobra: `ValidArgs` [20]; MCP: `completion.values` [51] | none | keep | No majority (choices 4, enum 3, options 2 of 12) |
| `Source` | type | Function that lists the values of a field, from the input known so far | cobra: `ValidArgsFunction`, `CompletionFunc` [20][22]; clap: `ArgValueCandidates`, `ArgValueCompleter` [29]; click: `shell_complete` [30]; typer: `autocompletion` [37]; yargs: `.completion(fn)` [3]; MCP SDK: `completable(schema, complete)` [55] | none | keep | All 6 say "complete", but for a suggestion that is not enforced; adx refuses a value outside the list (docs/guide.md:232). Whether that is the same concept is the person's call. "source" also names `RootSource` |
| `Choice` (`value`, `does`) | type | One listed value and what it is | cmdr, yargs: `choices` [1][3]; click: `Choice`, `CompletionItem(value, help)` [33][32]; clap: `PossibleValue` (name, help), `CompletionCandidate` [28][29]; cobra: `Completion` [20] | none | keep | No majority. `does` follows the rename to `description` |
| `needs` | function | A source answers: these fields first | none | none | no comparison | `needs` is also a method of `CommandStep` with another meaning |
| `fresh`, `Fresh` | function, type | Source of a new name: answers the names taken | none | none | no comparison | |
| `keyOf`, `detailOf`, `ListRef` | functions, type | The field takes a key of a list command; `detailOf` also marks the one-item command | near: OAS Link `operationId` with `parameters` [56]; MCP completion `ref` [51] | none | no comparison | #22? (one function with a role) |
| `Needs`, `After`, `Hint`, `Tool` | types | What `needs()`, `after()`, `hint()`, `tool()` return | follow their function | none | keep | |
| `check` | option of a command | A rule across fields; answers issues | yargs: `.check(fn)` [3]; Zod: `.refine()`, `.superRefine()`, `.check()` [43]; TF: `validation` block, `ConfigValidators`, `ValidateConfig` [60][63]; click: param `callback` [30]; clip: `static schema` [17]; cobra: `Args`, `ValidateArgs` [20]; oclif: `relationships`, `dependsOn`, `exclusive` [7]; cmdr: `.conflicts()`, `.implies()` [1]; clap: `conflicts_with`, `requires`, `group` [24][23]; JSch: `dependentRequired` [66] | none | keep | No majority (check 2, validate 2, callback 1, refine 1) |
| `check` | function | Checks a part of the input against a schema in the handler; answers `{ data, issues }` | Zod: `safeParse`, answers `{ success, data, error }` [44]; JSch: "validation" (term only) [66] | none | keep | 2 projects, two words. Same word as the option above |
| `run` | option of `read`, `list` | The handler | cmdr: `.action()`, "action handler" [1][2]; yargs: `handler` [4]; oclif: `run()` [6]; citty: `run` [14]; clip: `execute()` [17]; cobra: `Run`, `RunE` [20]; click: `callback` [30]; MCP SDK: "handler", parameter `cb` [53][52] | none | keep | No majority (`run` 3 of 8) |
| handler `ctx` | second argument of a handler | What adx hands a handler beside the input | citty: `CommandContext` [14]; clip: `this.context` [17]; click: `Context`, `ctx` [30]; typer: `typer.Context` [42] | none | keep | A parameter name only; 4 of 4 say "context" |
| `text` | option of commands | Renders the result as text | MCP: `content` (text) beside `structuredContent` [49]; oclif: `this.log` beside the returned JSON [10] | none | keep | 2 projects, no shared word |
| `item`, `ListCommand.item`, `Listing.items` | option of `list`, members | Schema of one item; the items of a page | JSch: `items` [67]; OAS: `items` [56]; Zod: `.unwrap()`, `def.element` [43] | none | keep | 2 of 3 |
| `key` | option of `list` | The field that names an item | none | none | no comparison | |
| `outline` | option of `list` | The fields a page shows by default | none | none | no comparison | #22? |
| `pageSize`, `Page.size` | option of `list`, member | Items per page | MCP: "page size", decided by the server, no field [50] | none | keep | 1 project; same words |
| `Page.cursor`, ctx `page` | member, handler context | The page the call asks for | MCP: `cursor` [48][50] | none | keep | 1 project; same word |
| `Listing.next` | member | Cursor of the following page | MCP: `nextCursor` [48][50] | `nextCursor` | no comparison | Only MCP has pages. The name would end the double use of `next` |
| `Listing.total` | member | Count of all items | MCP: `total` (completion result) [48] | none | keep | |
| `Page`, `Listing` | types | The page asked for; the page answered | MCP: `PaginatedRequest`, `PaginatedResult` [48] | none | keep | 1 project |
| `paged` | function | Cuts one page out of a whole array | MCP: "pagination" (term only) [50] | none | no comparison | #22? |
| `replace` | option of `effect` | `false` or `'always'` for `--replace` | TF: `-replace=ADDRESS`, another meaning (plan a re-creation) [57] | none | no comparison | |
| `plan`, `apply` | options of `effect` | Check and stage; then the send or other effect | TF: `terraform plan`, `terraform apply` [57][58]; `PlanResourceChange`, `ApplyResourceChange` [65] | none | keep | Only TF has the pair, with the same words |
| `look` | option of `effect` | The call that shows whether a send took effect | TF: `refresh`, `-refresh-only`, `ReadResource` [59][65] | none | no comparison | 1 project. #22? |
| ctx `planned` | handler context of `apply` | What `plan` answered | TF: `Plan`, "the planned state" [64] | none | keep | |
| ctx `act` | handler context of `apply` | The sender of `apply` | none | none | no comparison | |
| ctx `files` | handler context of `plan` | The staged writes | none | none | no comparison | Type `Files` is another slice |
| `shapes`, parameter `shape` | option of `tool`, parameter of `check` | Named schemas that `schema <name>` prints | The store: OAS `components.schemas` [56]; JSch `$defs` [67]; Zod `z.registry()` [46]. The thing: "schema" in Zod [44], MCP [48], OAS [56], JSch [67], TF [63] | `schemas` | conflict | `schema` is taken in adx by the built-in command, the exported `schema` and the code `SCHEMA`. In Zod, `.shape` is the field map of an object [43] |
| `code` | function | Declares a code with name, kind and hint | cmdr: `code` in `ErrorOptions`, `CommanderError.code` [1]; oclif: `code` [6]; citty: `CLIError(message, code)` [16]; Zod: issue `code` [47]; MCP: error `code` [48]; clap: `ErrorKind` [25]; click: `exit_code` [31] | none | keep | 5 of 7 |
| `Kind`, argument `kind` of `code` | type | Who acts next: `fix`, `retry`, `ask`, `bug` | TF: `Severity` [61]; clap: `ErrorKind`, which is the category of the error [25]; others: none | none | no comparison | adx uses "kind" for four things, and `Kinds` means command kinds |
| argument `hint` of `code` | argument | A sentence that says how to fix the issue | oclif: `suggestions` [6][9]; clap: `ContextKind::Suggested`, printed as `tip:` [26][27]; TF: `Detail` [61]. Near (generated "did you mean"): cmdr `showSuggestionAfterError` [1]; cobra `SuggestFor` [20]; yargs `recommendCommands` [3] | `suggestion` | rename | Thin: 2 of 3 for author-written advice. In 4 projects "hint" means non-binding metadata: MCP `readOnlyHint` [48], clap `value_hint` [24], citty `valueHint` [14], click `param_hint` [31]. The JSON field `hint` is another slice |
| `Code`, `code.at`, `code.issue` | type, methods | Make an issue at a field, a place below it, a root, or at no field | Zod: `ctx.addIssue({ path, message })` [43]; TF: `AddAttributeError(path, ...)`, `AddError(...)` [62]; click: `BadParameter(param_hint=...)` [31] | none | keep | No majority. `path` matches Zod and TF |
| `Issue` (`code`, `path`) | class | One problem of a refusal | Zod: `$ZodIssue` in `error.issues`, with `code`, `path`, `message` [44][47]; JSch: entries of `errors` [67]; TF: `Diagnostic` [61]; MCP: one `error` object [48] | none | keep | No majority. Members equal Zod's |
| `issue.command(step)` | method | The issue with a step of its own | none | none | no comparison | |
| `Refused` | class | The error a handler returns or throws; carries the issues | Zod: `ZodError` [44]; cmdr: `CommanderError` [1]; yargs: `YError` [5]; oclif: `CLIError` [9]; citty: `CLIError` [16]; clip: `UsageError` [19]; clap: `Error` [26]; MCP SDK: `ProtocolError`, before `McpError` [54]; click: `ClickException` [31]; typer: `typer.Exit` [39] | a class named `<X>Error` | rename | 8 of 10. The exact name is open: `<Lib>Error` in 3, `CLIError` in 2. adx's base class is already `RefusalError` of `@honeyglass/utils`, and "refusal" is the house word |
| ctx `refuse` | handler context | Makes the refusal a handler or a source returns | cmdr: `program.error()` [1][2]; oclif: `this.error()` [6]; clap: `cmd.error()` [23]; TF: `Diagnostics.AddError()` [62]; MCP: `isError: true` [53][54]; click: `ctx.fail()` [30]; Zod: `ctx.addIssue()` [43] | `error` | rename | The word "error" in 5 of 7, the method name `error()` in 3 of 7. One decision with `Refused` |
| `failed` | function | Any error as a refusal with a sentence on the state left | none | none | no comparison | `failed` is also an option of `program` and a status of adxcheck |
| `status` | function | HTTP status of the first HTTP answer in an error chain | OAS: "HTTP Status Code" (term only) [56] | none | no comparison | #22? |
| `issueAnswer` | function | An issue as the answer JSON writes it | Zod: `z.treeifyError`, `z.flattenError`, `z.prettifyError` [45]; oclif: `toErrorJson` [8] | none | keep | 2 projects, no shared word. Depends on `Answer`. #22? |
| `atField` | function | The same issue at another field path | Zod: `path` [43]; TF: `AddAttributeError(path, ...)` [62]; JSch: `instanceLocation` [67]; click: `param_hint` [31] | none | keep | No majority. adx says "field" in the name and `path` in the argument. #22? |
| `command.name` | member | The words that call the command | cmdr: `.name()` [1]; cobra: `Name()`, `CommandPath()` [20]; clap: `name` [23]; click: `name` [30]; MCP: `name` [48]; oclif: `id` [8] | none | keep | 5 of 6 |
| `command.step`, `Step`, `CommandStep`, `step.command` | method, types, member | A suggested next call of a command | OAS: Link Object with `operationId`, `parameters`, `description` [56]; near: MCP `ResourceLink` [48] | none | no comparison | 1 project |
| `step.needs`, `step.carry`, `step.lists` | methods | Fields left open, fields carried over, the field whose values the step lists | OAS: Link `parameters` with runtime expressions [56] | none | no comparison | |
| `command.invoke`, `InvokeOptions` | method, type | Runs the command in the process, for a test | click: `ctx.invoke`, `CliRunner.invoke` [30][34]; typer: `runner.invoke` [38]; oclif: `runCommand` [13]; citty: `runCommand` [15]; clip: `cli.run` [18]; cmdr: `parseAsync` [1]; cobra: `SetArgs` with `Execute` [20]; clap: `try_get_matches_from` [23]; MCP: `tools/call` [49] | none | keep | No majority (run 3, invoke 2 of 9) |
| `Answer` | type | The JSON a call answers | MCP: `CallToolResult` [48]; click: `Result` [34]; typer: `result` [38]; OAS: Response Object [56] | `Result` | conflict | With `Answer.result`, the handler's payload. The fields belong to another slice |
| `Command`, `ListCommand` | types | A command as a value | `Command` in cmdr [1], oclif [8], clip [17], cobra [20], clap [23], click [30]; citty: `CommandDef` [14] | none | keep | 6 of 7 |
| `Entry` | type | A command as the command table sees it | none | none | no comparison | #22? |
| `ReadSpec`, `ListSpec`, `EffectSpec`, `ToolSpec` | types | The object a declaration takes | cmdr: `CommandOptions` [1]; yargs: "command module" [4]; citty: `CommandDef` [14]; clip: `Usage`, `CliOptions` [17][18]; MCP SDK: `config` [52]; OAS: "Operation Object" [56] | none | keep | No majority |
| `Field` | type | The name of one field of the input | option: cmdr [1], yargs [3], click [30]; flag: oclif [7], cobra [20]; arg: citty [14], clap [24]; parameter: click [30], OAS [56]; property: JSch [67], MCP [48]; Zod: `fieldErrors` [45] | none | keep | No majority |

## Sources

All fetched in this session with curl from raw.githubusercontent.com.

1. https://raw.githubusercontent.com/tj/commander.js/master/typings/index.d.ts
2. https://raw.githubusercontent.com/tj/commander.js/master/Readme.md
3. https://raw.githubusercontent.com/yargs/yargs/main/docs/api.md
4. https://raw.githubusercontent.com/yargs/yargs/main/docs/advanced.md
5. https://raw.githubusercontent.com/yargs/yargs/main/lib/yerror.ts
6. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/commands.md
7. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/flags.md
8. https://raw.githubusercontent.com/oclif/core/main/src/command.ts
9. https://raw.githubusercontent.com/oclif/core/main/src/errors/errors/cli.ts
10. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/json.md
11. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/topics.md
12. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/hooks.md
13. https://raw.githubusercontent.com/oclif/oclif.github.io/docs/docs/testing.md
14. https://raw.githubusercontent.com/unjs/citty/main/src/types.ts
15. https://raw.githubusercontent.com/unjs/citty/main/README.md
16. https://raw.githubusercontent.com/unjs/citty/main/src/command.ts
17. https://raw.githubusercontent.com/arcanis/clipanion/master/sources/advanced/Command.ts
18. https://raw.githubusercontent.com/arcanis/clipanion/master/sources/advanced/Cli.ts
19. https://raw.githubusercontent.com/arcanis/clipanion/master/sources/errors.ts
20. https://raw.githubusercontent.com/spf13/cobra/main/command.go
21. https://raw.githubusercontent.com/spf13/cobra/main/site/content/user_guide.md
22. https://raw.githubusercontent.com/spf13/cobra/main/site/content/completions/_index.md
23. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/builder/command.rs
24. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/builder/arg.rs
25. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/error/kind.rs
26. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/error/mod.rs
27. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/error/format.rs
28. https://raw.githubusercontent.com/clap-rs/clap/master/clap_builder/src/builder/possible_value.rs
29. https://raw.githubusercontent.com/clap-rs/clap/master/clap_complete/src/engine/custom.rs
30. https://raw.githubusercontent.com/pallets/click/main/src/click/core.py
31. https://raw.githubusercontent.com/pallets/click/main/src/click/exceptions.py
32. https://raw.githubusercontent.com/pallets/click/main/src/click/shell_completion.py
33. https://raw.githubusercontent.com/pallets/click/main/src/click/types.py
34. https://raw.githubusercontent.com/pallets/click/main/src/click/testing.py
35. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/commands/help.md
36. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/commands/callback.md
37. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/options-autocompletion.md
38. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/testing.md
39. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/terminating.md
40. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/subcommands/add-typer.md
41. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/parameter-types/enum.md
42. https://raw.githubusercontent.com/fastapi/typer/master/docs/tutorial/options/callback-and-context.md
43. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/api.mdx
44. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/basics.mdx
45. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/error-formatting.mdx
46. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/metadata.mdx
47. https://raw.githubusercontent.com/colinhacks/zod/main/packages/zod/src/v4/core/errors.ts
48. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/schema/2025-06-18/schema.ts
49. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/tools.mdx
50. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/utilities/pagination.mdx
51. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/utilities/completion.mdx
52. https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/packages/server/src/server/mcp.ts
53. https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/docs/servers/tools.md
54. https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/docs/servers/errors.md
55. https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/packages/server/src/server/completable.ts
56. https://raw.githubusercontent.com/OAI/OpenAPI-Specification/main/versions/3.1.1.md
57. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.14.x/docs/cli/commands/plan.mdx
58. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.14.x/docs/cli/commands/apply.mdx
59. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.14.x/docs/cli/commands/refresh.mdx
60. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.14.x/docs/language/block/variable.mdx
61. https://raw.githubusercontent.com/hashicorp/terraform-plugin-framework/main/diag/diagnostic.go
62. https://raw.githubusercontent.com/hashicorp/terraform-plugin-framework/main/diag/diagnostics.go
63. https://raw.githubusercontent.com/hashicorp/terraform-plugin-framework/main/resource/resource.go
64. https://raw.githubusercontent.com/hashicorp/terraform-plugin-framework/main/resource/update.go
65. https://raw.githubusercontent.com/hashicorp/terraform-plugin-go/main/tfprotov6/resource.go
66. https://raw.githubusercontent.com/json-schema-org/json-schema-spec/2020-12/jsonschema-validation.xml
67. https://raw.githubusercontent.com/json-schema-org/json-schema-spec/2020-12/jsonschema-core.xml

## Patterns

- A description is a noun: `description` in 10 of 14. Where a shorter second text exists, it is `summary`, `Short`, `about` or `short_help`. No project uses a verb such as `does`.
- A handler is named by what the framework does with it (`run` in oclif, citty, cobra; `action` in commander; `execute` in clipanion) or by its role (`handler` in yargs and MCP, `callback` in click).
- A declaration is the noun of the thing (`command`, `option`, `argument`), with a prefix where it is a function: `define` (citty), `register` (MCP SDK), `add` (cobra, click, commander). None names a command by its kind.
- Errors: the class is `<Lib>Error`, the machine-readable id is `code`, a handler reports with `error()`, and advice is `suggestions` or `tip`.
- Schema words are the same in Zod, JSON Schema, OpenAPI and MCP: `schema`, `enum`, `items`, `examples`, `default`, `required`, `description`.
- CLI libraries name the input by its syntax (options, flags, args); protocol specs name it by its role (`inputSchema`, `parameters`, `outputSchema`, `responses`).
- "hint" means non-binding metadata (MCP `readOnlyHint`, clap `value_hint`, citty `valueHint`); "post" or "after" means code that runs after the command.
- Pages exist only in MCP (`cursor` in, `nextCursor` out), and plan and apply only in Terraform, with adx's words.

## Could not check

- clap: only the builder API was read, not the derive attributes. oclif: the package entry (`run`, `execute` of `@oclif/core`) was not fetched. typer: `short_help` was not looked up.
- Terraform's `data` and `resource` blocks, its `output` block and `terraform providers schema` were not fetched, so no row cites them.
- The MCP SDK was read at `main` (`registerTool`, `ProtocolError`); `McpError` appears only as the older name in [54]. Zod's docs were read at `main`; adx pins zod 4.6.5, and I did not check each cited method against that version.
- Three results touch names of other slices and need to be aligned there: the JSON field `hint`, the fields of `Answer`, and `next` as a cursor.
- The rename of `Refused` and `refuse` crosses the house word "refusal" (`RefusalError` in `@honeyglass/utils`); I counted only the comparison list, not that rule.
- Counts are by project, not by popularity. The German docs were not read, and no test was run.



---

# Report: Files, roots, remotes, programs, stored data, test kit

Naming research for files, roots, remotes, programs, stored data and the test kit is done: 10 renames by rule, 4 conflicts, the rest keep or no comparison.

Nothing in the repository was changed. Every name below was read in a source fetched in this session unless it is marked "(unverified)".

Rule used: the word most projects with the concept use wins; no majority means keep; a common word adx already uses for another thing is a conflict. "#26?" and "#22?" mark names those TODO items may still merge or drop; both marks are my guess.

## Table

| Name today | Kind | What it means or does | How the projects name it | Proposed name | Result | Note |
|---|---|---|---|---|---|---|
| `root` , `Root` | function, type | A named folder the tool may use; every path is checked to stay inside it | Web FS: `FileSystemDirectoryHandle` (`showDirectoryPicker()`, `navigator.storage.getDirectory()`) [10][15]; XDG: "base directory" [22]; env-paths: `paths.data` [21]; Node: `root` is the file system root in `path.parse()` [2]; Deno, Bun, find-up, cosmiconfig: none | | keep | Three projects, three words |
| `name` (of `root`, `stored`, `remote`, `program`) | argument, property | The name the thing is declared under | Web: `File.name` [17]; Node: `dirent.name` [1]; Deno: `DirEntry.name` [5]; env-paths: `envPaths(name)` [21] | | keep | Matches |
| `from` | 2nd argument of `root` | Where the root lies: a `RootSource` or an absolute path | find-up: `cwd` ("the directory to start from") [19]; cosmiconfig: `searchFrom` [20]; others: none | | keep | No majority. #26? |
| `does` | option of `root` | One line on what the root holds | Web FS: `description` (picker types) [13]; Zod: `.describe()`, `.meta({ description })` [44]; Playwright: `title` (fixture) [65]; others: none | `description` | rename | 2 of 3. Must follow the decision on `does` of commands (other slice) |
| `readOnly` | option of `root` | adx stages no write into the root | Web FS: `mode: 'read' \| 'readwrite'` [15]; Deno: `OpenOptions.read`, `.write` [5]; Node: `flag` [1]; others: none | | keep | No majority |
| `envDir(variable, location?)` | function, root source | Folder from `--<root>`, else the variable, else `location`, else `~/.<tool>` | XDG: `$XDG_DATA_HOME`, "base directory", default `$HOME/.local/share` [22]; env-paths: `paths.data` [21]; Node, Deno, Bun, Web FS, find-up, cosmiconfig: none | | keep | No majority. #26? |
| `variable` | argument of `envDir`, `envUrl`, `bearer` | Name of the environment variable | Node: `process.env` [3]; Deno: `Deno.env.get(key)` [5]; vitest: `stubEnv(name, value)` [59]; XDG: "environment variable" [22] | | keep | No majority for a parameter name |
| `marker(file)` | function, root source | Nearest folder upward from the working directory that holds the file | find-up: `findUp(name)` [19]; cosmiconfig: `explorer.search()`, `searchPlaces`, `stopDir` [20]; others: none | | keep | Two projects, two words. #26? |
| `cwd` | constant (root source); option of `run` | The working directory | Node: `process.cwd()`, option `cwd` [3][4]; Deno: `Deno.cwd()`, `cwd` [5]; find-up: `cwd` [19]; execa: `cwd` [36]; Python: `cwd` [41] | | keep | Matches. #26? as a source |
| `RootSource` | type | Brand of what `envDir`, `marker`, `cwd` return | none | | no comparison | #26? |
| `dir(roots, { as })`, `Dir` | field schema, type | Path field of a folder; the handler gets a `Dir` | Node: `fs.Dir`, `opendir()`, `readdir()` [1]; Deno: `readDir()`, `DirEntry` [5]; Web FS: `showDirectoryPicker()`, `FileSystemDirectoryHandle` [15][11] | | keep | Matches. adx's codes and prose say "folder" (`NOT_A_FOLDER`, argument `folder`) |
| `inFile(roots, { as })` | field schema | Path field of a file to read | Web FS: `showOpenFilePicker()` [13]; execa: `inputFile` [36]; Node, Deno, Bun, Zod: none | | keep | No majority |
| `outFile(root, { as })` | field schema | Path field of a file to write | Web FS: `showSaveFilePicker()` [14]; others: none | | keep | One project |
| `as` | option of `dir`, `inFile`, `outFile`, `root.file`, `root.list`, `remote`, `program` | The word a message names the thing by | Playwright: `title` [65]; Zod: `.describe()`, `.meta()` [44]; Web FS: `description` [13]; HTTP and process projects: none | | keep | No majority. `check(..., { as })` means something else in adx. #22? |
| `at` | option of `root.file`, `root.list`, public `get`, `program.run` | The input field (or root) a refusal is reported at | Zod: `path` (`.refine(fn, { path })`) [42]; others: none | | keep | One project; its word `path` is `issue.path` in adx. #22? |
| `id()` | field schema | String of letters, digits, `-`, `_` | Zod: no such schema; nearest `z.nanoid()`, `z.base64url()` [42]; Dexie: `++id` is a primary key [49] | | no comparison | In Dexie `id` is a key; adx's `id()` only limits the characters |
| `multiline()` | field schema | String that may hold line breaks and tabs | Zod: none, `z.string()` takes them [42] | | no comparison | #22? |
| `root.file(rel, { at, as })` | method | A file of the root by its path; nothing is read yet | Bun: `Bun.file(path)` [9]; Web FS: `getFileHandle()` [11]; Node: `fsPromises.open()` gives a `FileHandle` [1]; Deno: `Deno.open()` gives an `FsFile` [5] | | keep | `open` 2 of 4, no majority. Bun's lazy `file` is the same idea |
| `rel` (`file.rel`, `dir.rel`, argument) | property, argument | Path relative to the root | Node: `dir.path`, `path.relative()` [1][2]; Deno std: `WalkEntry.path` [7]; Web FS: `File.webkitRelativePath`, `resolve()` [17][11]; cosmiconfig: `filepath` [20] | | keep | `path` 2 of 4, and `path` is taken (`issue.path`). No project shortens to `rel` |
| `root.list(folder, suffix, { at, as })` | method | The entries of one folder whose names end in the suffix | Node: `readdir()` [1]; Deno: `readDir()` [5]; Web FS: `values()`, `entries()` [11]; Bun: points to `readdir` of `node:fs` [9] | `readDir` | rename | 2 of 3 own APIs. Today `list` is also the command kind `list()` |
| `suffix` | argument of `root.list`, `dir.walk` | The end of the names, such as `.json` | Node: `path.basename(path, suffix)`, and `ext`, `extname()` [2]; Deno std: `exts` [6]; env-paths: `suffix` is something else [21] | | keep | No majority: Node uses both words |
| `file.stem` | property | Name without the suffix | Node: `path.parse().name` [2]; others: none | | keep | One project; `name` is taken |
| `root.dir(rel)` | method | A folder of the root, for a program run to link in | Web FS: `getDirectoryHandle()` [11]; Node: `opendir()` [1]; others: none | | keep | No majority. Answers no `Dir`, unlike `dir()`. #22? |
| `file.exists` | property | Whether the file is there | Node: `fs.existsSync()` [1]; Deno std: `exists()` [8]; Bun: `file.exists()` [9]; Web FS: none | | keep | Matches |
| `file.text(limit)` | method | Reads the file as text | Bun: `file.text()` [9]; Web: `Blob.text()` [16]; Deno: `readTextFile()` [5]; Node: `readFile(path, 'utf8')` [1] | | keep | Matches |
| `file.bytes(limit)` | method | Reads the file as bytes | Bun: `file.bytes()` [9]; Web: `Blob.bytes()` [16]; Node, Deno: `readFile()` [1][5] | | keep | 2 against 2 |
| `file.json(limit, shape)` | method | Reads JSON, checked by a schema | Bun: `file.json()` [9]; Fetch: `Response.json()` [26]; zx: `output.json()` [37]; Node, Deno, Web FS: none | | keep | Matches |
| `limit` | argument of `text`, `bytes`, `json`, `files.update` | Most bytes to read | File projects: none; nearest ky `maxResponseSize` [32], Node `maxBuffer` [4] | | no comparison | The same idea is the option `bytes` on `remote` and `program` |
| `shape` | argument of `file.json`, `stored`, `stored.from` | The Zod schema of the content | Zod: "schema" [43]; Prisma: "Prisma schema" [45]; Dexie: `stores()` [49] | `schema` | conflict | With `schema` (built-in command, `schema.step`, code `SCHEMA`). In Zod `.shape` is the field map of an object [42] |
| `dir.walk(suffix?)` | method | Every entry below the folder | Deno std: `walk()` [6]; Node: `readdir(path, { recursive: true })`, `glob()` [1]; Web FS: none | | keep | 1 against 1 |
| `File` | type | A file as a handler reads it | Web: `File`, `FileSystemFileHandle` [17][12]; Node: `FileHandle` [1]; Deno: `FsFile` [5]; Bun: `BunFile` [9] | | keep | No majority. `File` is also a global type with other members |
| `files.write(file, data, { mode })` | method | Stages the write of a whole file | Node: `writeFile(file, data, { mode })` [1]; Deno: `writeFile()`, `WriteFileOptions.mode` [5]; Bun: `Bun.write(destination, data)` [9]; Web FS: `write()` of the writable [18] | | keep | `write` in all four; `data`, `mode` match |
| `files.update(file, limit, change)` | method | Stages a change of the old text by a function | none | | no comparison | |
| `Files` | type | The writes of a plan (`ctx.files`) | none | | no comparison | |
| `Written` with `file`, `bytes`, `replaces`, `unchanged`, `changes` | type, fields | What a staged write reports | Node: `bytesWritten` [1]; Bun: `Bun.write()` answers a number [9]; Deno, Web FS: nothing | | keep | No majority |
| `Changes` with `added`, `changed`, `removed`, `more` | type, fields | JSON paths or lines a replace changes | none | | no comparison | |
| `stored(name, version, shape)`, `Stored` | function, type | A kind of kept data with the number of its format and its schema | Dexie: `db.version(n).stores({...})` [49][50]; Redux Persist: `persistReducer({ key, version, migrate })` [51]; Prisma: migrations [45]; Zod: none | | keep | No majority for the function |
| `version` (argument, `stored.version`, key in the file) | argument, property | The number of the current format | Dexie: `version()` [50]; Redux Persist: `version` [51]; Prisma: no number, dated folders [45] | | keep | Matches |
| `stored.from(version, shape, up)` | method | Declares an older format and the step that converts it up | Redux Persist: `migrate`, `createMigrate(migrations)` [51]; Prisma: "migration", `prisma migrate` [45]; Dexie: `.upgrade(fn)` [48]; Zod: none | `migrate` | rename | 2 of 3. Argument `up`: Dexie `upgraderFunction` [48], no majority, keep |
| `stored.stringify(value)`, `stored.parse(text)` | methods | Writes one item as JSON text with its version; reads one | got, ky: `stringifyJson`, `parseJson` [34][32]; Zod: `.parse(data)` checks a value, `z.encode()`, `z.decode()` [43][42]; Dexie, Redux Persist, Prisma: none | | keep | Same words as got and ky. Zod's `.parse()` takes a value, not text |
| `remote(name, …)`, `Remote` | function, type | Declares one server (address, token, limits), or the open web | axios: `axios.create()`, "instance" [33]; ky: `ky.create()`, `ky.extend()`, "Ky instance" [32]; got: `got.extend()`, "Got instance" [34]; undici: `new Client(url)` [28]; Fetch: none | | keep | `create` 2 of 4. "instance" means an instance of the library and names no server |
| `url` | option of `remote` | Base address of the server | axios: `baseURL` [33]; ky: `baseUrl`, `prefix` [32]; got: `prefixUrl` [34]; undici: `url`, `origin` [28][27] | | keep | `baseUrl` 2 of 4, no majority. In Fetch, axios and got `url` is the address of one request [24][33][34] |
| `envUrl(variable, fallback, hosts?)` | function | Address from a variable, with a fallback and allowed hosts | none | | no comparison | #22? |
| `auth`, `Auth` | option, type | The token of the remote | axios: `auth` (Basic only) [33]; got: `username`, `password` [34]; ky, undici, Fetch: `headers` [32][27][25] | | keep | No majority. #22? for the type |
| `bearer(variable)` | function | Token from a variable, sent as `Authorization: Bearer` | ky: header `Authorization: Bearer …` [32]; axios: "Bearer tokens" by header [33]; no project has a function | | keep | "Bearer" is the word both use |
| `public` | option of `remote` | The open web: any address a field names, `get` only | none | | no comparison | |
| `redirects` | option of `remote` | Most redirects followed | axios: `maxRedirects` [33]; got: `maxRedirects` [34]; undici: `maxRedirections` [29]; Fetch, ky: `redirect: 'follow' \| 'error' \| 'manual'`, no count [23][32] | `maxRedirects` | rename | 2 of 3 |
| `seconds` | option of `remote`, `program` | Time limit of one try, or of a run | ky, axios, got: `timeout` [32][33][34]; undici: `headersTimeout`, `bodyTimeout` [27]; Node, execa, zx, Python: `timeout` [4][36][39][41]; Deno: `signal` [5] | `timeout` | conflict | With `program › timeout`, a code. Free once that is `timedOut`. Unit there: milliseconds, Python seconds |
| `bytes` | option of `remote` | Largest answer | ky: `maxResponseSize` [32]; undici: `maxResponseSize` [28]; axios: `maxContentLength` [33]; got, Fetch: none | `maxResponseSize` | rename | 2 of 3 |
| `remote.get`, `.post`, `.put`, `.patch`, `.delete` | methods | Read at once, or build a request | ky, axios, got: the same five [32][33][34]; undici, Fetch: `method` [27][25] | | keep | Matches |
| `path` | argument of the five | Path parts below the address | undici: `path` [27]; axios, got: `url` [33][34]; ky: `input` [32] | | keep | No majority |
| `answer` | argument of `get`, `act.send` | Zod schema of the body, or `'bytes'`, `'text'` | axios, got: `responseType` [33][34]; ky, Fetch: `.json()`, `.text()`, `.bytes()` [32][26] | | keep | 2 against 2. All five say "response" where adx says "answer" (other slice) |
| `body` | argument of `post`, `put`, `patch` | The JSON body | Fetch: `body` [25]; undici: `body` [27]; got: `body`, `json` [34]; axios: `data` [33]; ky: `json` [32] | | keep | Matches |
| `query` | option of `get` | Query values | undici: `query` [27]; ky, got: `searchParams` [32][34]; axios: `params` [33] | | keep | `searchParams` 2 of 4 |
| `on` | option of `get` | Maps a status to the value `get` answers instead of failing | ky, got: `throwHttpErrors` [32][34]; axios: `validateStatus` [33]; none maps a status to a value | | no comparison | In got `on` registers a listener (`stream.on('response', …)`) [35] |
| `Request`, `request.method` | type, property | A built request that is not yet sent | Fetch: `Request`, `Request.method` [23][24]; others: plain options | | keep | Matches; hides the global `Request` where imported |
| `act.send(label, request, answer)`, `Act` | method, type | Sends a built request inside `apply` | Fetch: `fetch(request)` [23]; undici: `dispatcher.request()` [27]; axios: `axios.request(config)` [33]; ky, got: call the instance [32][34]; supertest: `.send(data)` sets a body [64] | | keep | `request` 2 of 5. #22? for `Act` |
| `program(name, …)`, `Program`, `tool › programs` | function, type | Declares an external executable the tool runs | Node: `command` (`spawn`), `file` (`execFile`) [4]; Deno: `Deno.Command` [5]; zx: "command" [39]; Python: "command" [41]; execa: `file` [36] | `command` | conflict | With adx's commands (`Command`, `commands`, `step.command`) |
| `paths` | option of `program` | Absolute paths to look at, in order | none; Node and execa search `PATH` [4][36] | | no comparison | |
| `bytes` | option of `program` | Most bytes read back of `take` | nearest: Node, execa `maxBuffer`, a cap on stdout [4][36] | | no comparison | adx caps a file, not stdout |
| `missing` | option of `program` (a code) | Code when the program is at none of its paths | Node, execa: error code `ENOENT` [4][36]; Deno: `Deno.errors.NotFound` [5]; Python: `FileNotFoundError` (unverified) | | keep | No majority. adx's own codes say `…_NOT_FOUND` |
| `failed` | option of `program` (a code) | Code when the run fails | execa: `result.failed` [36]; Python: `CalledProcessError` [41]; Deno: `success` [5]; Node: `error`, `status` [4]; zx: `nothrow` [40] | | keep | No majority. `failed` is also an exported function and an adxcheck status |
| `timeout` | option of `program` (a code) | Code when the run takes too long | Node: `subprocess.timedOut`, `error.timedOut` [4]; execa: `error.timedOut` [36]; Python: `TimeoutExpired` [41] | `timedOut` | rename | 2 of 3. There `timeout` is the limit and `timedOut` the outcome |
| `program.run({ … })` | method | Runs the program in a fresh folder | Python: `subprocess.run()` [41]; Node: `spawn()`, `execFile()` [4]; Deno: `command.output()`, `.spawn()` [5]; execa: `execa()` [36]; zx: `$` [38] | | keep | No majority |
| `args` | option of `program.run` | The arguments | Node, Deno, Python: `args` [4][5][41]; execa: `arguments` [36] | | keep | Matches |
| `env` | option of `program.run`, `run`, `invoke`; `--env` | The only variables the run gets | Node, execa, Deno, Python, zx: `env` [4][36][5][41][39]; vitest: `vi.stubEnv()` [59] | | keep | Matches. "Only these" is execa `extendEnv: false`, Deno `clearEnv` [36][5] |
| `put` | option of `program.run` | Files written and folders linked in before the start | none | | no comparison | |
| `take` | option of `program.run` | The file whose bytes the run answers | none | | no comparison | |
| `program.dir(rel)` | method | A folder beside the program | none | | no comparison | Third meaning of `dir`. #22? |
| `runDir(rel?)` | function | A place inside the fresh folder a run starts in | Node, execa, Deno, Python, zx: `cwd` names that folder [4][36][5][41][39]; none names a place inside it | | no comparison | `cwd` is taken (root source). #22? |
| `run(tool, argv, options)` | function, test kit | One whole call of a tool inside the test process | supertest: `request(app)` [64]; msw, nock, undici, vitest, jest, Playwright: none | | keep | One project. Fifth use of `run` in adx |
| `Ran` | type | What a call left | execa: "Result" [36]; zx: `ProcessOutput` [37]; Deno: `CommandOutput` [5]; Python: `CompletedProcess` [41] | | keep | No majority |
| `Ran.exit` | field | The exit code | Node: `subprocess.exitCode` [4]; execa: `exitCode` [36]; zx: `exitCode` [37]; Deno: `code` [5]; Python: `returncode` [41] | `exitCode` | rename | 3 of 5 |
| `Ran.out` | field | What the call wrote to stdout | Node, execa, zx, Deno, Python: `stdout` [4][36][37][5][41] | `stdout` | rename | 5 of 5 |
| `Ran.err` | field | What the call wrote to stderr | the same five: `stderr` | `stderr` | rename | 5 of 5 |
| `stdin` | option of `run` | The text piped in, or `null` | Node (`spawnSync`), execa, Python: `input` [4][36][41]; `stdin` there sets up the stream; Deno: `stdin: 'piped'` [5] | `input` | conflict | With `input` of a command, its Zod object |
| `tty` | option of `run` | Whether stdout is a terminal | none in the test list | | no comparison | |
| `programs` | option of `run` | Programs that really run instead of their fake | nock: `enableNetConnect(host)` [57]; undici: `enableNetConnect(matcher)` [30]; Playwright: `route.continue()` [66] | | keep | All three are about the network; 2 of 3 share a word that does not fit a program |
| `fake()`, `fakes`, `Fake` | function, option, type | Stands in for a remote or a program in a test | undici: `MockAgent`, `MockPool` [30][31]; vitest: `vi.mock()`, `vi.fn()` [59][60]; jest: `jest.mock()`, `jest.fn()` [63][62]; nock: "mock", "interceptor" [58]; msw: "mock", "request handler" [53]; Playwright: "Mock APIs", `page.route()` [67] | `mock`, `mocks`, `Mock` | rename | 6 of 6. vitest and jest say "fake" only for timers [59][63]. `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` would follow (other slice) |
| `routes` | argument of `fake` | Table `METHOD /path` to an answer | msw: "handlers", `http.get(path, resolver)` [53]; nock: "interceptor", `.get(path)` [56][58]; undici: `intercept({ path, method })` [31]; Playwright: `page.route(url, handler)` [67] | | keep | `intercept` 2 of 4 |
| `reply(status, body?, headers?)`, `Reply`, `Reply.status` | function, type | The answer of a faked route with a status | nock: `.reply(200, body)` [56]; undici: `.reply(statusCode, data, { headers })` [31]; msw: `HttpResponse.json(body, { status })` [55]; Playwright: `route.fulfill({ status, body, headers })` [66] | | keep | `reply` 2 of 4, the others differ |
| `exit(code, text?)`, `Exit`, `Exit.code` | function, type | A faked run that ends with an exit code and an error text | none; no project of the list fakes a program | | no comparison | In Node `process.exit(code)` ends the process [3]. adx has two types `Exit` (src/core/answer.ts:29, src/program/fake.ts:19) |
| `'missing'`, `'timeout'` | values of `fake(program, …)` | How a faked run fails | follow `program › missing` and `program › timeout` | | keep | Change with those two |
| `conformance(t, target, samples)` | function | The checks of the Agent DX rules, one subtest each | none | | no comparison | |
| `Samples` | type | `fakes`, `env`, `seed`, `skillFile` | Playwright: "fixtures", `TestOptions` [65][68]; others: none | | keep | One project. #22? (`Samples` beside `RunOptions`) |
| `RunOptions` | type | What `run` takes | Deno: `CommandOptions` [5]; Deno std: `WalkOptions` [6]; execa: "Options" [36] | | keep | Matches the pattern |
| `Checked` | type | A tool `tool()` made, as `run` takes it | none | | no comparison | #22? |
| `seed`, `--seed ROOT=folder` | option | One folder of files per root, copied in before the call | Prisma: "seeding", `prisma db seed` [47]; Playwright: `storageState` [68]; vitest: `--seed` is a random seed [61] | | keep | No majority |
| `skillFile`, `--skill-file` | option | The SKILL.md to check | none | | no comparison | |
| `dryRun`, `replace` | options of `invoke` | Dry run, and letting a write replace a file | none in my lists | | no comparison | Decide with `--dry-run`, `--replace` (other slice) |
| `adxcheck report`, `adxcheck run` | commands of the bin | One line per rule, exit 0; or a refusal per broken rule | vitest: `vitest run` [61]; Playwright: `playwright test`, `show-report`, `--reporter` [69] | | keep | No majority |

## Sources

1. https://raw.githubusercontent.com/nodejs/node/main/doc/api/fs.md
2. https://raw.githubusercontent.com/nodejs/node/main/doc/api/path.md
3. https://raw.githubusercontent.com/nodejs/node/main/doc/api/process.md
4. https://raw.githubusercontent.com/nodejs/node/main/doc/api/child_process.md
5. https://raw.githubusercontent.com/denoland/deno/main/cli/tsc/dts/lib.deno.ns.d.ts
6. https://raw.githubusercontent.com/denoland/std/main/fs/walk.ts
7. https://raw.githubusercontent.com/denoland/std/main/fs/_create_walk_entry.ts
8. https://raw.githubusercontent.com/denoland/std/main/fs/exists.ts
9. https://raw.githubusercontent.com/oven-sh/bun/main/docs/runtime/file-io.mdx
10. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/file_system_api/index.md
11. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/filesystemdirectoryhandle/index.md
12. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/filesystemfilehandle/index.md
13. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/window/showopenfilepicker/index.md
14. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/window/showsavefilepicker/index.md
15. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/window/showdirectorypicker/index.md
16. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/blob/index.md
17. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/file/index.md
18. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/filesystemwritablefilestream/index.md
19. https://raw.githubusercontent.com/sindresorhus/find-up/main/readme.md
20. https://raw.githubusercontent.com/cosmiconfig/cosmiconfig/main/README.md
21. https://raw.githubusercontent.com/sindresorhus/env-paths/main/readme.md
22. https://specifications.freedesktop.org/basedir-spec/latest/
23. https://fetch.spec.whatwg.org/
24. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/request/index.md
25. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/requestinit/index.md
26. https://raw.githubusercontent.com/mdn/content/main/files/en-us/web/api/response/index.md
27. https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/Dispatcher.md
28. https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/Client.md
29. https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/Interceptors.md
30. https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/MockAgent.md
31. https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/MockPool.md
32. https://raw.githubusercontent.com/sindresorhus/ky/main/readme.md
33. https://raw.githubusercontent.com/axios/axios/v1.x/README.md
34. https://raw.githubusercontent.com/sindresorhus/got/main/documentation/2-options.md
35. https://raw.githubusercontent.com/sindresorhus/got/main/documentation/3-streams.md
36. https://raw.githubusercontent.com/sindresorhus/execa/main/docs/api.md
37. https://raw.githubusercontent.com/google/zx/main/docs/process-output.md
38. https://raw.githubusercontent.com/google/zx/main/docs/process-promise.md
39. https://raw.githubusercontent.com/google/zx/main/docs/configuration.md
40. https://raw.githubusercontent.com/google/zx/main/docs/api.md
41. https://raw.githubusercontent.com/python/cpython/main/Doc/library/subprocess.rst
42. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/api.mdx
43. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/basics.mdx
44. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/metadata.mdx
45. https://www.prisma.io/docs/orm/prisma-migrate/getting-started
46. https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/mental-model
47. https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding
48. https://dexie.org/docs/Version/Version.upgrade()
49. https://dexie.org/docs/Version/Version.stores()
50. https://dexie.org/docs/Dexie/Dexie.version()
51. https://raw.githubusercontent.com/rt2zz/redux-persist/master/docs/migrations.md
52. https://raw.githubusercontent.com/rt2zz/redux-persist/master/README.md
53. https://raw.githubusercontent.com/mswjs/msw/main/README.md
54. https://mswjs.io/docs/api/setup-server
55. https://mswjs.io/docs/api/http-response
56. https://raw.githubusercontent.com/nock/nock/main/README.md
57. https://www.nockjs.dev/api/lifecycle-and-network.html
58. https://www.nockjs.dev/getting-started.html
59. https://raw.githubusercontent.com/vitest-dev/vitest/main/docs/api/vi.md
60. https://raw.githubusercontent.com/vitest-dev/vitest/main/docs/api/mock.md
61. https://raw.githubusercontent.com/vitest-dev/vitest/main/docs/guide/cli.md
62. https://raw.githubusercontent.com/jestjs/jest/main/docs/MockFunctionAPI.md
63. https://raw.githubusercontent.com/jestjs/jest/main/docs/JestObjectAPI.md
64. https://raw.githubusercontent.com/forwardemail/supertest/master/README.md
65. https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/test-fixtures-js.md
66. https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/api/class-route.md
67. https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/mock.md
68. https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/test-api/class-testoptions.md
69. https://raw.githubusercontent.com/microsoft/playwright/main/docs/src/test-cli-js.md

## Patterns

- A limit is `timeout` or `max…` (`maxRedirects`, `maxResponseSize`, `maxBuffer`); adx names the unit instead (`seconds`, `bytes`, `redirects`).
- The setting is `timeout`, the outcome is `timedOut` (Node, execa); adx uses `timeout` for the outcome.
- The result of a program is `stdout`, `stderr` in all five projects, and `exitCode` in three.
- A test double is a "mock" in all six test projects; "fake" appears only for timers.
- A file is either a namespace of verbs (`readFile`, `writeFile`: Node, Deno) or a lazy handle with `text()`, `json()`, `bytes()` (Bun, Web, Fetch); adx follows the handle.
- Text for people is `description` or `title`; adx says `does` and `as`.
- HTTP projects say "request" and "response" throughout; the base address is `baseUrl` or `prefixUrl`, and `url` is one request's address.
- adx reuses short words for different things: `dir` (field schema, `root.dir`, `program.dir`, `runDir`, `envDir`), `bytes` (limit, method, field), `timeout`, `failed`, `exit`, `run`, `at`, `as`.

## Not checked

- Python `FileNotFoundError`: the fetched page did not show it, so it is marked unverified.
- msw's word for letting a request through (`passthrough`, `onUnhandledRequest`): not found in the three fetched msw pages; left out.
- nock's third argument of `.reply()` (headers): the fetched pages show only status and body.
- Prisma's word for a kind of data (`model`): not fetched, left out.
- The "#22?" marks are my guess from the wording of TODO #22; only "#26?" on `envDir`, `marker`, `cwd`, `RootSource`, `from` is named by the TODO itself.
- `does` and "answer" are decided in the commands slice; my rows only add the evidence for `root` and `remote`.
- Fetched but not used, since the project or page is outside the fixed list for that concept: Bun `child-process.mdx`, Node `test.md`, undici `RedirectHandler.md`, got `readme.md`.
- `guide.de.md`, `cheatsheet.md` and the tests were not read; no check was run.


---

# Report: What the caller reads or types

Naming research for the caller slice is done: 83 rows, 16 renames by the majority rule (5 of them narrow or weak), 2 conflicts, the rest keep or no comparison. Nothing changed in the repository.

# What the caller sees: adx names against the fixed project list

All adx facts are checked against `src/` (not run). Every project name has a source fetched on 2026-12-07; "(unverified)" marks the few from memory. A count such as "4 of 7" means: of the projects that have the concept, that many use the word.

| Name today | Kind | What it means or does | How the projects name it | Proposed name | Result | Note |
|---|---|---|---|---|---|---|
| `--json <object>` | option | The whole input of a command as one JSON object | aws: `--cli-input-json` [41,45]; gh api: `--input <file>` [4]; kubectl: `-f, --filename` [13]; git, npm, docker, terraform, cargo, clig.dev: none | | keep | No majority. But `--json` means JSON output in gh [2], npm [22], terraform (`-json`) [32] and clig.dev [1]; no project uses it for input |
| `--json -` | option value | Reads the object from stdin | clig.dev: `-` [1]; kubectl: `-f -` [13]; gh api: `--input -` [4]; git: `--pathspec-from-file=-` [58]; aws: `s3 cp -` [46] | | keep | 5 of 5 |
| `--output text` or `json` | option | Forces the form of the answer | kubectl: `-o, --output` [12]; aws: `--output` [39,40]; docker: `--format json` [26]; git: `--format`, `--porcelain` [63,60]; gh: `--json <fields>`, on some commands `--format json` [2]; npm: `--json` [22]; terraform: `-json` [32]; cargo: `--message-format` [50]; clig.dev: `--json`, `--plain` [1] | | keep | No majority: `--json` as a switch 4 of 9, `--output` 2, `--format` 2. clig.dev lists `-o, --output` as "Output file" |
| `--help` | switch | Shows what the command takes | git `-h, --help` [57]; gh `--help` [10]; kubectl `--help` [18]; docker `--help` [29]; cargo `-h, --help` [54]; terraform `-help` [36]; npm `-h` [24]; clig.dev `-h, --help` [1]; aws: `help` command [49] | | keep | 8 of 9 |
| `--dry-run` | switch | Runs `plan` only, changes nothing | git `-n, --dry-run` [58,60]; npm [22]; kubectl `--dry-run=client` or `server` [13]; cargo [51]; gh [6]; aws `--dry-run`, `--dryrun` [45,46]; clig.dev `-n, --dry-run` [1]; terraform: the `plan` command [32]; docker: none | | keep | 7 of 8 |
| `--replace` | switch | Lets a write replace an existing file | git `-f, --force` [59]; npm `--force` [22]; cargo `-f, --force` [52]; clig.dev `-f, --force` [1]; terraform `-force-copy` [37]; kubectl `--overwrite` (label), `--force` (replace) [15,14]; gh `--clobber` [7,8]; aws `--no-overwrite`, overwrites by default [46]; docker cp: no flag, overwrites [28] | `--force` | rename | Narrow: 4 of 8 exact, 5 with terraform. `--force` is wider in the projects (any safety check). The narrow words are `--overwrite` and `--clobber`. adx has no `force` today. TS `replace` and `replaces` would follow (other slice) |
| `--page <cursor>` | option | The page the previous answer named | aws `--starting-token` [42]; MCP `cursor` [71]; Google `page_token` [89]; GitHub `page` [91]; JSON:API `page[cursor]`, `page[number]` [81]; Stripe `starting_after` [84]; Relay `after` [96]; k8s `continue` [95]; gh: `--limit` only [5] | | keep | No majority ("page" 3 of 8) |
| `--fields a,b` | option | Cuts the answer to fields | gh `--json <fields>`, `--jq` [2]; JSON:API `fields[TYPE]` [81]; aws `--query` [40]; kubectl `-o custom-columns`, `jsonpath` [12]; docker, git: `--format` template [26,63] | | keep | No majority; gh and JSON:API say "fields" |
| `--fields` alone, `--<field>` alone | call | Lists the fields of the answer, or the values of a field | gh: `--json` without a value lists the fields [2,3]; MCP: `completion/complete` answers `values` [74]; others: none | | keep | Only gh has the CLI form, and it works the same way |
| `--<root> <folder>` | option | Moves a root; wins over its variable | git `--git-dir`, `--work-tree`, `-C` [57]; kubectl `--kubeconfig`, `--cache-dir` [17]; docker `--config` [27]; cargo `--root`, `-C` [52,54]; terraform `-chdir` [36]; npm `--prefix` [22] | | keep | Each project names the option after the thing, and pairs it with a variable as adx does (`--git-dir` and `GIT_DIR`) |
| `--version` | option | Answers the version | git `-v, --version` [57]; gh [10]; docker [31]; cargo `-V, --version` [54]; aws [40]; npm [22]; terraform `-version` [36]; kubectl `version` command and `--version` [17]; clig.dev [1] | | keep | 9 of 9 |
| `schema` | built-in command | Overview of the tool as JSON | terraform `providers schema -json` [34]; MCP `inputSchema`, `outputSchema` [70,72]; cargo `metadata` [53]; kubectl `explain`, `api-resources` [16]; aws `--generate-cli-skeleton` [41]; gh, npm, docker, git: none | | keep | No majority; "schema" is the word of terraform and MCP |
| `schema <command>`, `schema <shape>` | built-in command | Input of one command; JSON Schema of one shape | aws `<command> --generate-cli-skeleton` [41,45]; kubectl `explain TYPE.FIELD` [16]; MCP `inputSchema` per tool [72]; terraform `resource_schemas` [34] | | keep | No majority |
| start answer (tool alone), group alone | built-in answer | Name, version, does, commands, first steps | clig.dev "concise help text" [1]; git: common commands [64]; npm "Usage:" [24]; terraform "Usage:" [36]; docker usage template [29]; gh help [9,10] | help | conflict | Projects call it help or usage. In adx `--help` already means "what one command takes". A docs term only; nobody types it |
| `UNKNOWN_COMMAND` | code | A word that is no command | JSON-RPC "Method not found" [69]; MCP `METHOD_NOT_FOUND`, "Unknown tool" [72,70]; Google `UNIMPLEMENTED` [87]; POSIX 127, command not found [97]; aws exit 2 "unknown commands" [43]; git "is not a git command" [64] | | keep | No majority |
| `UNKNOWN_OPTION` | code | An option the command does not take | Node `ERR_PARSE_ARGS_UNKNOWN_OPTION` [82]; Stripe `parameter_unknown` [85]; aws "unknown parameter" [43]; Zod `unrecognized_keys` [76] | | keep | "unknown" 3 of 4 |
| `UNEXPECTED_ARGUMENT`, `UNEXPECTED_VALUE`, `MISSING_VALUE` | codes | A stray word; a switch with a value; an option without one | Node `ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL`, `ERR_PARSE_ARGS_INVALID_OPTION_VALUE` [82]; Stripe `parameter_missing` [85]; GitHub `missing_field` [92] | | keep | Only Node has all three; the words agree |
| `MISSING_INPUT` | code | `--json -` with nothing piped in | sysexits `EX_NOINPUT` [98]; Node `ERR_MISSING_ARGS` [82]; Stripe `parameter_missing` [85]; GitHub `missing` [92] | | keep | "missing" 3 of 4 |
| `INVALID_JSON` | code | `--json` holds no JSON object | JSON-RPC "Parse error", described as "Invalid JSON was received" [69]; MCP `PARSE_ERROR` [72]; Google `INVALID_ARGUMENT` [87] | | keep | No majority |
| `INPUT_TOO_LARGE` | code | stdin or a file past its limit | Node `ERR_FS_FILE_TOO_LARGE`, `ERR_BUFFER_TOO_LARGE` [82]; k8s `RequestEntityTooLarge` [95]; Zod `too_big` [76] | | keep | "too large" 2 of 3 |
| `SCHEMA` | code | The input fails the schema | JSON-RPC "Invalid params" [69]; MCP `INVALID_PARAMS` [72]; Google `INVALID_ARGUMENT` [87]; Stripe `invalid_request_error` [83]; GitHub `invalid`, "Validation Failed" [92]; k8s `Invalid` [95]; Node `ERR_INVALID_ARG_VALUE` [82]; Zod message "Invalid input" [78]; RFC 9457 "validation-error" [75] | `INVALID_INPUT` | rename | 8 of 9 say "invalid"; the noun differs (params, argument, request). "input" is adx's own word (`input`, `MISSING_INPUT`) and Zod's message. `SCHEMA` names the checker; the other codes name the fault |
| `NOT_IN_LIST` | code | A value outside the list of its option | Zod `invalid_value` with `values` [76]; GitHub `invalid` [92]; Google `INVALID_ARGUMENT`, `OUT_OF_RANGE` [87]; RFC 9457: part of the validation errors [75] | | keep | Only Zod has a code of its own; the others fold it into "invalid" |
| `FILE_NOT_FOUND`, `ROOT_NOT_FOUND` | codes | A missing file; a root folder that is not there | Google `NOT_FOUND` [87]; k8s `NotFound` [95]; Node `ENOENT` "No such file or directory" [82]; Stripe `resource_missing`, "Not Found" [85,83]; GitHub `missing` [92] | | keep | "not found" 3 of 5 |
| `NOT_A_FILE` | code | The entry is no regular file | Node `EISDIR` "Is a directory", `ERR_FS_EISDIR` [82] | | keep | One project |
| `NOT_A_FOLDER` | code | The entry is no folder | Node `ENOTDIR` "Not a directory" [82] | `NOT_A_DIRECTORY` | rename | Weak: one project has the code. "directory" is also the word of git, cargo, gh, kubectl and terraform; npm and docker cp say "folder" [22,27]. adx's TS API says `dir`. Decide folder against directory once, across all slices |
| `ALREADY_EXISTS` | code | A write would replace a file | Google `ALREADY_EXISTS` [87]; k8s `AlreadyExists` [95]; GitHub `already_exists` [92]; Stripe `resource_already_exists` [85]; Node `EEXIST` "File exists" [82] | | keep | 4 of 5 |
| `PATH_REFUSED` | code | The system refuses a path the caller chose (EACCES, EPERM, ENOENT, ENOTDIR, EROFS) | Node `EACCES` "Permission denied", `EPERM` [82]; Google `PERMISSION_DENIED` [87]; sysexits `EX_NOPERM`, `EX_CANTCREAT` [98]; k8s `Forbidden` [95] | | keep | The code spans five system errors; no project has one name for that set. For a missing right alone the word is "permission denied" |
| `URL_NOT_ALLOWED` | code | An address adx does not send to | Node `ERR_INVALID_URL`, `ERR_INVALID_URL_SCHEME` [82]; Stripe `url_invalid` [85] | | keep | Projects have "invalid URL" for a malformed one, nothing for an allow-list |
| `ENV_MISSING` | code | A variable the tool reads is not set | aws exit 253 "missing configuration or credentials" [43]; sysexits `EX_CONFIG` [98]; gh exit 4, needs authentication [3] | | keep | No project has a code for it |
| `SYSTEM_REFUSED` | code | A system error at a file of the tool | Node `SystemError`, `ERR_SYSTEM_ERROR` [82]; sysexits `EX_OSERR` "system error", `EX_IOERR` [98]; k8s `StorageReadError` [95] | `SYSTEM_ERROR` | rename | Weak: 2 of 3 |
| `ACCESS_REFUSED` | code | The server answered 401 or 403 | Google `UNAUTHENTICATED`, `PERMISSION_DENIED` [87]; k8s `Unauthorized`, `Forbidden` [95]; Stripe "Unauthorized", "Forbidden" [83]; Node `ERR_ACCESS_DENIED` [82] | | keep | No one word: every project keeps 401 and 403 apart. None says "refused" |
| `STORED_INVALID` | code | A stored file fails its schema | Google `DATA_LOSS` [87]; sysexits `EX_DATAERR` [98]; Node `ERR_INVALID_PACKAGE_CONFIG` [82] | | keep | No majority |
| `NETWORK_FAILED` | code | The server was not reached | Node `ECONNREFUSED`, `ENOTFOUND`, `ETIMEDOUT` [82]; Google `UNAVAILABLE` [87]; sysexits `EX_NOHOST`, `EX_UNAVAILABLE` [98]; gh "error connecting to" [11] | | keep | No majority |
| `SERVER_BUSY` | code | Status 408, 429, 502, 503 or 504 | Google `UNAVAILABLE`, `RESOURCE_EXHAUSTED`, `DEADLINE_EXCEEDED` [87]; k8s `ServiceUnavailable`, `TooManyRequests`, `ServerTimeout` [95]; Stripe `rate_limit`, "Server Errors" [85,83]; sysexits `EX_TEMPFAIL` [98] | | keep | Projects split by status; "unavailable" is the nearest shared word |
| `UNKNOWN_ERROR` | code | Any other error, a bug | JSON-RPC "Internal error" [69]; MCP `INTERNAL_ERROR` [72]; Google `INTERNAL` and `UNKNOWN` [87]; k8s `InternalError` and `Unknown` [95]; sysexits `EX_SOFTWARE` "internal software error" [98]; Stripe `api_error` [83] | `INTERNAL_ERROR` | rename | 5 of 6 have "internal". Google's `UNKNOWN` (an error without enough information) is closer in meaning |
| `OPTION_BEFORE_COMMAND`, `REPEATED_OPTION`, `PATH_OUTSIDE`, `NEWER_VERSION`, `DECLARATION`, `REMOTE_REFUSED`, `RULE_NOT_MET` | codes | adx's own cases | none | | no comparison | Nearest to `DECLARATION`: sysexits `EX_CONFIG`, `EX_SOFTWARE` [98] |
| `fix`, `ask`, `retry`, `bug` | kinds | Who acts next after a refusal | Stripe `type`: `invalid_request_error`, `api_error` and two more [83]; sysexits `EX_USAGE`, `EX_TEMPFAIL` "user is invited to retry", `EX_SOFTWARE` [98]; Google `RetryInfo` [88] | | no comparison | No project names the class by what the caller does next |
| exit 0, 1, 2 | exit codes | Success; refusal; bug | clig.dev: zero and non-zero [1]; kubectl 0, 1 [21]; gh 0, 1, 2 cancelled, 4 authentication [3,11]; aws 0, 1, 2 parse failure, 252 to 255 [43]; terraform 0, 1, 2 changes present [32]; cargo 0, 101 [54]; git 128, 129 [66]; POSIX keeps 126, 127 and above 128 [97]; sysexits 64 to 78 [98] | | keep | 0 and 1 agree everywhere. 2 means something else in each tool; none uses it for a bug |
| `ok` | JSON word | Success or refusal | MCP `isError` [70]; Zod `success` [77]; k8s `status`: Success or Failure [94]; JSON-RPC, GraphQL, JSON:API, Stripe, Google: an `error` or `errors` member is present [69,80,81,83,86] | | keep | No shared word |
| `applied` | JSON word, text line | `false` on a dry run | terraform `operation`: plan or apply [38]; kubectl "(dry run)" [19]; aws `DryRunOperation` [45] | | no comparison | |
| `kind` | JSON word | The class of a refusal | Stripe `type` [83]; RFC 9457 `type`, `status` [75]; Google `code`, beside `reason` [86,88]; k8s `reason`, `code` [94]; JSON:API `status` [81] | | keep | No majority. k8s uses `kind` for the type of an object [94] |
| `state` | JSON word | What a refused call left | none | | no comparison | |
| `result` | JSON word | The payload of a success | GraphQL `data` [80]; JSON:API `data` [81]; Zod `data` [77]; JSON-RPC `result` [69]; MCP `result` with `content`, `structuredContent` [70]; Stripe, Google, k8s: the object itself | `data` | rename | Narrow: 3 of 5. The two agent protocols say `result`. adx's `check()` already answers `data` |
| `issues` | JSON word | The problems of a refusal | GraphQL `errors` [80]; JSON:API `errors` [81]; GitHub `errors` [92]; RFC 9457 `errors` (example) [75]; Zod `issues` [76]; k8s `causes` [94]; Google `details`, `field_violations` [86,88]; JSON-RPC, Stripe: one `error` [69,83] | `errors` | rename | 4 of 7. Zod, which adx builds on, says `issues`. TS `Issue` and `issues` would follow (other slice) |
| `next` (top level); label `Next:` | JSON word, text label | The steps after a success | clig.dev "suggest commands they can run next" [1]; JSON:API `links` [81]; terraform text "Try running" [38] | | no comparison | Same word as the cursor of a list, `result.next` |
| `does` (step, command, option, value, root, kind, limit) | JSON word | What a thing does | MCP `description` [72]; terraform `description` [34]; cargo `description` [53]; Google `description` [88]; npm `description` [22]; docker "Description" [26]; aws "Description" [49]; clig.dev "description" [1]; JSON:API, RFC 9457: `title` [81,75] | `description` | rename | 8 of 10. Zod's `.describe()`, which adx reads, stores `description`. TS `does` would follow (other slice) |
| `command` (step, issue); text label `run` (TODO #34) | JSON word, text label | The command line to run next | JSON: no project has such a field. Text: gh "please run:", "Try authenticating with:" [10,11]; docker "Run '…' for more information" [29]; terraform "Try running" [38]; clig.dev "commands the user should run" [1]; kubectl "Use" [18]; git "See", `hint:` [64,65]; npm "Try creating one first with:" [25] | | no comparison | For #34: 4 of 7 use the verb "run", always inside a sentence, never as a label. No JSON precedent for either word |
| `needs` (step); text `; needs` | JSON word, text label | The fields a step leaves open | none | | no comparison | |
| `code` (issue, `codes`) | JSON word | The name of the code | JSON-RPC [69], Stripe [83], JSON:API [81], Zod [76], Google [86], GitHub [92], Node [82]: `code`; GraphQL `extensions.code` (example) [80]; k8s `reason` [94]; RFC 9457 `type` [75] | | keep | 8 of 10 |
| `path` (issue) | JSON word | Where the issue stands | Zod `path` [76]; GraphQL `path` [80]; JSON:API `source.pointer` [81]; RFC 9457 `pointer` [75]; Google `field` [88]; k8s `field` [95]; Stripe `param` [83] | | keep | No majority. Zod and GraphQL use an array; adx a dotted string, as Google's `field` |
| `message` (issue) | JSON word | What went wrong | JSON-RPC, Stripe, Zod, GraphQL, Google, k8s, Node: `message` [69,83,76,80,86,94,82]; JSON:API, RFC 9457: `detail` [81,75] | | keep | 7 of 9 |
| `hint` (issue, `codes`); text label `hint` | JSON word, text label | What to do about it | Stripe `doc_url` [83]; JSON:API `links.about` [81]; Google `Help.links` [88]; RFC 9457: goes into `detail` [75]; git text `hint:` [65] | | keep | Projects give a link, not a sentence. git is the only one with the label, and it says `hint` |
| `commands`, `command`; label `Commands:` | JSON word, text label | The commands of the tool | docker "Commands:" [29]; terraform "Main commands:" [36]; npm "All commands:" [24]; gh "Core commands" [10]; cargo "COMMANDS" [54]; git "common Git commands" [64]; MCP `tools` [70] | | keep | 6 of 7 |
| `fields`, `field` (help) | JSON word | The named inputs of a command | gh `-F, --field`, "JSON FIELDS" [4,9]; kubectl explain "fields" [16]; Google `field` [88]; JSON-RPC `params` [69]; Stripe `param` [83]; aws "parameters" [41]; MCP `arguments`, `properties` [70,72]; terraform `attributes` [34] | | keep | No majority (field 3, param 3) |
| `option`, `options` | JSON word, text label | The `--name` form | git, cargo "OPTIONS" [57,54]; docker, kubectl "Options:" [29,18]; terraform, aws "options" [36,40]; gh "FLAGS" [9]; clig.dev "flags" [1] | | keep | 6 of 8 |
| `takes` | JSON word | The kind of value an option takes | docker "Type" [26]; npm `type` [22]; terraform `type` [34]; MCP `type` [72] | `type` | rename | 4 of 4 that name it. adx answers have no `type` today |
| `switch` | value of `takes` | An option without a value | docker `bool` [26]; terraform `bool` [34]; npm `Boolean` [22]; aws `(boolean)` [45,47] | `boolean` | rename | 4 of 4. The hint of `UNEXPECTED_VALUE` says "switch" too |
| `text` | value of `takes` | An option with a string value | docker `string` [26]; kubectl `string` [12]; npm `String` [22]; aws `<string>` [40]; terraform `"string"` [34] | `string` | rename | 5 of 5. Also ends the double use with `--output text`. The usage `--name <text>` follows |
| `number`, `json` | values of `takes` | A number; a field of `--json` only | docker, kubectl `int` [26,12]; aws `integer` [40]; npm `Number` [22]; terraform `number` [33]; aws "Document", "Map" [47] | | keep | No majority |
| `required`, `default` | JSON word, text note | A field must be given; its default | terraform `required` [34]; MCP `required` [72]; docker "Default" [26]; kubectl "Default:" [12]; npm `default` [22] | | keep | |
| `repeats`; note `again for more` | JSON word, text note | The option may be given more than once | docker type `list` [30]; kubectl type `strings`, "this flag can be repeated" [12]; cargo "may be specified multiple times" [50]; terraform "Use this option multiple times" [32] | | keep | No shared word for the key. The phrase is "multiple times" in 2 of 3 |
| `values`, `value` (option alone) | JSON word, text label | The values an option takes | MCP completion `values` [74]; Zod `values` [76]; cargo "Valid values:" [50]; kubectl "One of:" [12] | | keep | 3 of 4 |
| `shapes`, `shape` | JSON word | Named schemas that `schema <name>` prints | terraform `provider_schemas`, `resource_schemas` [34]; MCP `inputSchema` [72]; kubectl explain TYPE [16] | schemas | conflict | "schema" is the built-in command, the code `SCHEMA` and the exported `schema`. Zod's `.shape` means the fields of one object schema [79] |
| `roots`, `root` | JSON word | The folders the tool may use | MCP `roots` with `uri`, `name` [73]; cargo `--root` [52]; git "root of the working tree" [57] | | keep | MCP uses the same word for the same idea |
| `place` (of a root) | JSON word | Where the root lies by default | docker "location" [27]; terraform "location" [35]; cargo "Location" [55]; npm "location" [22]; aws "location" [44]; git "path" [57]; gh "directory" [3]; kubectl "Default cache directory" [17] | `location` | rename | 5 of 8. adx's own `envDir(variable, location)` already says `location` |
| `remotes` | JSON word | The servers the tool talks to | git `remote` [68]; kubectl `--server` [17]; aws `--endpoint-url` [40]; docker `DOCKER_HOST` [27]; gh `GH_HOST` [3] | | keep | No majority |
| `variables`, `variable` | JSON word | The environment variables the tool reads | git, gh "ENVIRONMENT VARIABLES" [57,9]; docker, npm, terraform, aws, cargo "environment variables" [27,23,35,44,55] | | keep | adx itself has two words: `variable` here, `ENV_MISSING` and `--env` elsewhere |
| `programs`, `stored`, `skill`, `taken`, `lists`, `key`, `outline`, `global`, `kinds`, `codes`, `limits`, `limit`, `unit` | JSON words | Lists and facts of `schema`, `--help` and the start answer | none with a shared word | | no comparison | Most mirror the author's API (other slices). For `outline`, GitHub says "summary representation" [93] |
| `most` (of a limit) | JSON word | The number of the limit | Zod `maximum` [76]; aws `--max-items` [42]; git `--max-count` [62]; Stripe `limit` [84]; gh `--limit` [5]; JSON:API `page[limit]` [81] | | keep | No majority (max 3, limit 3); `limit` is taken by the name of the limit |
| `answer`, `server answer` | limit names | The tool's own output; what a server sends back | Own output: gh "Output JSON" [2]; kubectl "Output format" [12]; aws "output" [39]; clig.dev "output" [1]. Server: JSON-RPC "Response object" [69]; GraphQL "response" [80]; GitHub "response" [92]; gh api "response" [4]; RFC 9457 [75] | `output`, `server response` | rename | adx already says `--output` and `read({ output })` for the same thing. "answer" is adx's word in docs and types too (other slices) |
| `server time` | limit name | The longest one try may take | kubectl `--request-timeout` [17]; aws `--cli-read-timeout` [40]; npm `fetch-timeout` [22]; cargo `http.timeout` [56]; Node `ETIMEDOUT` [82] | `server timeout` | rename | 5 of 5. adx's `program({ timeout })` already uses the word |
| `server retries`, `server pause`, `server redirects`, `stdin`, `page`, `list`, `changes`, `changes file`, `name` | limit names | The other limits | npm `fetch-retries`, `fetch-retry-mintimeout` [22]; cargo `net.retry` [56]; aws `max_attempts`, "backoff" [48]; Google `retry_delay` [88]; Stripe "exponential backoff" [83] | | keep | "retries" agrees. No majority for "pause" (backoff 2, delay 1) |
| `pageSize` | JSON word | Items per page | Google `page_size` [89]; aws `--page-size` [42]; JSON:API `page[size]` [81]; MCP "page size" [71]; GitHub `per_page` [91]; Stripe `limit` [84]; Relay `first` [96]; kubectl `--chunk-size` [12] | | keep | 4 of 8 |
| `items` (list) | JSON word | The items of one page | k8s `items` [94]; Stripe `data` [84]; JSON:API `data` [81]; Relay `edges` [96]; MCP: by type, `tools` [70] | | keep | No majority |
| `next` (list) | JSON word | The cursor of the next page | MCP `nextCursor` [71]; Google `next_page_token` [89]; aws `NextToken` [42]; JSON:API `links.next` [81]; GitHub `rel="next"` [91]; Relay `endCursor` [96]; Stripe `has_more` [84]; k8s `continue` [95] | | keep | 5 of 8 have "next"; no majority for one longer word. Same word as the steps of the answer |
| `total` (list) | JSON word | The count of all items | GitHub `total_count` [91]; Google `total_size` [89]; MCP `total` [74]; k8s `remainingItemCount` [95] | | keep | 3 of 4 have "total" |
| `file`, `bytes`, `replaces`, `unchanged`, `changes`, `added`, `changed`, `removed`, `more` | JSON words of a write | What a write did | npm `added`, `removed`, `changed` [99]; terraform `add`, `change`, `remove` [38]; git "added", "modified", "deleted" [61]; kubectl "created", "configured", "unchanged" [20] | | keep | added 3 of 4; changed and removed 2 of 4; `unchanged` as kubectl. `more`, `replaces`: no comparison |
| `refused (<kind>): <state>` | text label | The head of a refused call | git `error:`, `fatal:` [66]; kubectl `error:`, "Error from server" [19]; terraform "Error:" [33]; docker "Error response from daemon:" [30]; cargo `error:` (unverified); npm `npm error` (unverified); gh: the message without a label [11] | `error (<kind>): <state>` | rename | 4 of 5 verified. Fits `errors` for `issues`. "refused" is adx's word across the TS API (`Refused`, `refuse`) and four codes |
| `<CODE> at <path>` | text label | The head of an issue | Zod "→ at username" [78] | | keep | One project, same word |
| `example` | text label | The example input in help | gh "EXAMPLES" [9]; kubectl, docker "Examples:" [18,29]; cargo "EXAMPLES" [54]; clig.dev "examples" [1] | | keep | Same word, plural there |
| `only in --json`, `option`, `values`, `taken`, "Nothing was changed." and the other state sentences | text labels, sentences | adx's own notes and sentences | none | | no comparison | Nearest: kubectl "unchanged" [20] |
| `ADX_FAKES_ONLY`, `ADX_FAKE_ORIGINS` | variables | Set by the test kit: close network and programs; the origins of the fakes | git `GIT_*`, in tests `GIT_TEST_*` [57,67]; docker `DOCKER_*` [27]; npm `npm_config_*`, `NPM_CONFIG_*` [23]; also cargo `CARGO_*` [55], terraform `TF_*` [35], aws `AWS_*` [44], gh `GH_*` [3]; clig.dev: uppercase letters, digits, underscores [1] | | keep | Prefix and form match. No project word for "fakes only". git marks test-only variables with `TEST` |

## Sources

1. https://raw.githubusercontent.com/cli-guidelines/cli-guidelines/main/content/_index.md
2. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmdutil/json_flags.go
3. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/root/help_topic.go
4. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/api/api.go
5. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/pr/list/list.go
6. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/pr/create/create.go
7. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/release/upload/upload.go
8. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/release/download/download.go
9. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/root/help.go
10. https://raw.githubusercontent.com/cli/cli/trunk/pkg/cmd/root/root.go
11. https://raw.githubusercontent.com/cli/cli/trunk/internal/ghcmd/cmd.go
12. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_get/_index.md
13. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_apply/_index.md
14. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_replace/_index.md
15. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_label/_index.md
16. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_explain/_index.md
17. https://raw.githubusercontent.com/kubernetes/website/main/content/en/docs/reference/kubectl/generated/kubectl_options/_index.md
18. https://raw.githubusercontent.com/kubernetes/kubectl/master/pkg/util/templates/templates.go
19. https://raw.githubusercontent.com/kubernetes/kubectl/master/pkg/cmd/util/helpers.go
20. https://raw.githubusercontent.com/kubernetes/kubectl/master/pkg/cmd/apply/apply.go
21. https://raw.githubusercontent.com/kubernetes/community/master/contributors/devel/sig-cli/kubectl-conventions.md
22. https://raw.githubusercontent.com/npm/cli/latest/workspaces/config/lib/definitions/definitions.js
23. https://raw.githubusercontent.com/npm/cli/latest/docs/lib/content/using-npm/config.md
24. https://raw.githubusercontent.com/npm/cli/latest/lib/utils/npm-usage.js
25. https://raw.githubusercontent.com/npm/cli/latest/lib/utils/error-message.js
26. https://raw.githubusercontent.com/docker/cli/master/docs/reference/commandline/container_ls.md
27. https://raw.githubusercontent.com/docker/cli/master/docs/reference/commandline/docker.md
28. https://raw.githubusercontent.com/docker/cli/master/docs/reference/commandline/container_cp.md
29. https://raw.githubusercontent.com/docker/cli/master/cli/cobra.go
30. https://raw.githubusercontent.com/docker/cli/master/docs/reference/commandline/container_run.md
31. https://raw.githubusercontent.com/docker/cli/master/docs/reference/commandline/version.md
32. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/commands/plan.mdx
33. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/commands/validate.mdx
34. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/commands/providers/schema.mdx
35. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/config/environment-variables.mdx
36. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/commands/index.mdx
37. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/cli/commands/init.mdx
38. https://raw.githubusercontent.com/hashicorp/web-unified-docs/main/content/terraform/v1.12.x/docs/internals/machine-readable-ui.mdx
39. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-output-format.html
40. https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-options.html
41. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-skeleton.html
42. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-pagination.html
43. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-returncodes.html
44. https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-envvars.html
45. https://docs.aws.amazon.com/cli/latest/reference/ec2/run-instances.html
46. https://docs.aws.amazon.com/cli/latest/reference/s3/cp.html
47. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-parameters-types.html
48. https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-retries.html
49. https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-help.html
50. https://doc.rust-lang.org/cargo/commands/cargo-build.html
51. https://doc.rust-lang.org/cargo/commands/cargo-publish.html
52. https://doc.rust-lang.org/cargo/commands/cargo-install.html
53. https://doc.rust-lang.org/cargo/commands/cargo-metadata.html
54. https://doc.rust-lang.org/cargo/commands/cargo.html
55. https://doc.rust-lang.org/cargo/reference/environment-variables.html
56. https://doc.rust-lang.org/cargo/reference/config.html
57. https://raw.githubusercontent.com/git/git/master/Documentation/git.adoc
58. https://raw.githubusercontent.com/git/git/master/Documentation/git-add.adoc
59. https://raw.githubusercontent.com/git/git/master/Documentation/git-mv.adoc
60. https://raw.githubusercontent.com/git/git/master/Documentation/git-push.adoc
61. https://raw.githubusercontent.com/git/git/master/Documentation/git-status.adoc
62. https://raw.githubusercontent.com/git/git/master/Documentation/rev-list-options.adoc
63. https://raw.githubusercontent.com/git/git/master/Documentation/git-for-each-ref.adoc
64. https://raw.githubusercontent.com/git/git/master/help.c
65. https://raw.githubusercontent.com/git/git/master/advice.c
66. https://raw.githubusercontent.com/git/git/master/usage.c
67. https://raw.githubusercontent.com/git/git/master/t/README
68. https://raw.githubusercontent.com/git/git/master/Documentation/git-remote.adoc
69. https://www.jsonrpc.org/specification
70. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/tools.mdx
71. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/utilities/pagination.mdx
72. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/schema/2025-06-18/schema.ts
73. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/client/roots.mdx
74. https://raw.githubusercontent.com/modelcontextprotocol/modelcontextprotocol/main/docs/specification/2025-06-18/server/utilities/completion.mdx
75. https://www.rfc-editor.org/rfc/rfc9457.txt
76. https://raw.githubusercontent.com/colinhacks/zod/main/packages/zod/src/v4/core/errors.ts
77. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/basics.mdx
78. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/error-formatting.mdx
79. https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/api.mdx
80. https://raw.githubusercontent.com/graphql/graphql-spec/main/spec/Section%207%20--%20Response.md
81. https://jsonapi.org/format/
82. https://raw.githubusercontent.com/nodejs/node/main/doc/api/errors.md
83. https://docs.stripe.com/api/errors.md
84. https://docs.stripe.com/api/pagination.md
85. https://docs.stripe.com/error-codes.md
86. https://raw.githubusercontent.com/googleapis/googleapis/master/google/rpc/status.proto
87. https://raw.githubusercontent.com/googleapis/googleapis/master/google/rpc/code.proto
88. https://raw.githubusercontent.com/googleapis/googleapis/master/google/rpc/error_details.proto
89. https://raw.githubusercontent.com/aip-dev/google.aip.dev/master/aip/general/0158.md
90. https://raw.githubusercontent.com/aip-dev/google.aip.dev/master/aip/general/0193.md
91. https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/using-pagination-in-the-rest-api.md
92. https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/troubleshooting-the-rest-api.md
93. https://raw.githubusercontent.com/github/docs/main/content/rest/using-the-rest-api/getting-started-with-the-rest-api.md
94. https://raw.githubusercontent.com/kubernetes/community/master/contributors/devel/sig-architecture/api-conventions.md
95. https://raw.githubusercontent.com/kubernetes/apimachinery/master/pkg/apis/meta/v1/types.go
96. https://relay.dev/graphql/connections.htm
97. https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html
98. https://raw.githubusercontent.com/freebsd/freebsd-src/main/include/sysexits.h
99. https://raw.githubusercontent.com/npm/cli/latest/lib/utils/reify-output.js

## Patterns

- Codes: one fixed case per project, and the name states the fault as adjective plus noun: UPPER_SNAKE in Google, MCP and Node (`INVALID_ARGUMENT`, `METHOD_NOT_FOUND`, `ERR_MISSING_ARGS`), lower snake in Stripe, GitHub and Zod, CamelCase in k8s. The word order is the same inside each project. adx mixes it (`MISSING_VALUE` and `ENV_MISSING`, `INVALID_JSON` and `STORED_INVALID`), and two codes are bare nouns (`SCHEMA`, `DECLARATION`).
- Failure words: every project says "error" or "errors". "refused" appears only for a connection (`ECONNREFUSED`). A missing right is "denied", "forbidden" or "unauthorized", and 401 and 403 get separate names.
- Two levels are common: a coarse class beside a specific code (Stripe `type` and `code`, Google `code` and `reason`, k8s `code` and `reason`). None names the class by what the caller does next; `fix`, `ask`, `retry`, `bug` is adx's own idea.
- Help for the reader is a link (`doc_url`, `links.about`, `Help.links`), not a sentence. A suggested command stands inside a sentence, mostly with the verb "run". No project has a JSON field for it.
- What a thing does is `description` almost everywhere, and value types are `string`, `bool` or `boolean`, `int` or `number`.
- JSON output is switched on with `--json` (gh, npm, terraform, clig.dev) or picked as a value of `--output` or `--format`. `--json` never means input; input comes through `-f`, `--input` or `--cli-input-json`, with `-` for stdin.
- Pages: the answer names the cursor with "next" (`nextCursor`, `next_page_token`, `NextToken`, `links.next`), and the request takes it back under another name (`cursor`, `page_token`, `--starting-token`, `after`).
- Own variables are the tool prefix plus UPPER_SNAKE (`GIT_`, `DOCKER_`, `CARGO_`, `TF_`, `AWS_`, `GH_`). Exit codes 0 and 1 agree everywhere; 2 means something else in each tool.

## Could not check

- The error prefix of cargo, npm and aws in text output; the kubectl headings for command groups; GitHub's `documentation_url` and the `items` of its search answers; Stripe's connection error type. None of these stood in a fetched source, so they are marked "(unverified)" or left out.
- For gh and kubectl JSON output I read the flag sources and the k8s Status and list types, not sample output.
- JSON Schema, OpenAPI and RFC 9110 are not on the fixed list. They would add weight to `type`, `description`, `required`, `default` and the HTTP status names.
- npm facts come from the npm/cli repository at tag `latest` (npmjs.com was not used). Terraform docs are v1.12.x, the MCP spec is 2025-06-18, the other sources are the default branches of 2026-12-07.
- adx was read, not run. The German docs were not checked. Names of the TypeScript API and the test kit appear only where a rename here would touch them.
