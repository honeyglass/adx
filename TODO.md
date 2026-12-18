# TODO

Open work on adx, the toolkit for command-line tools that AI agents drive.
<!-- last item number: 90 -->

## Next

## Files and storage

- [ ] #2 Delete a stored file through adx with `files.remove`, with its check in plan, a dry run and all or none with the other files; until then the guide names the gap under Known limits (added 2026-11-21)

- [ ] #3 Coordinate two calls that write the same file at the same moment, as the removed design/concurrency.md recommends; tracked as honeyglass/skills #12; also: a path is checked in the plan but not again when the commit writes, so a folder swapped for a link between plan and commit writes outside the root (files/staging.ts:97-129) (added 2026-11-21)
      Plan: 'https://github.com/honeyglass/adx/blob/62c6d64/design/concurrency.md'
      'https://github.com/honeyglass/adx/tree/62c6d64/design/adx-write'

- [ ] #9 Decide where the fingerprint file adx.stored.json lies (decision 37); it covers the fingerprint of a tool's stored formats and the case that adx itself changes its own format; until then the conformance probe "stored data" stays a todo and packageDirectory() in kit/checks.package.ts answers undefined (added 2026-11-24)
      'kit/checks.package.ts', 'kit/conformance.ts'

## Programs and remotes

- [ ] #5 Prove the remote side of adx (`remote`, `act.send`, `look`, retries) with a second tool that talks to a JSON server; oriko proves only the file side, as it has no server (added 2026-11-22)

- [ ] #21 Give every tool a command `doctor` from adx, as it gives `schema`, with no work of the author: it checks the surroundings of the tool from what the tool declares (the folder of each root is there and takes a write, the stored files read and pass their check, a declared program is installed) and answers one line per check with what to do, in the form the checks of `conformance` and `adxcheck` have inside adx. The name `doctor` and what it checks wait for the person's word; discuss after the gaps of the oriko migration, with gap 7 (a declared program) (added 2026-11-28)

- [ ] #23 Find out whether the outcomes of a program, and of a remote, read better declared as events than as one option per outcome: one way to say "when this happens, answer that" for a missing program, a failed run and a run past its time, such as `on('missing', ...)`, or as observables (RxJS, which adx runs on inside) or streams. The person's sketch, an example only: `program('pdftotext', on('seconds', timeout(1000)), on('missing', () => notInstalled()))`. adx has the word `on` already, on `get` for a status. Not now; after the gaps of the oriko migration are built (added 2026-11-28)

- [ ] #24 Build `change` for a declared program when the first tool runs a program that changes something outside its folder, such as `git push`: `git.change({ at, args })` only builds the run and `act.send('the push', run)` runs it, never on a dry run (oriko `adx-gaps.md`, gap 7c and "point 4"). Missing for it: a second form of `act.send`, which takes only a request to a remote today, and a way to pass the person's access (home, the SSH agent) through the closed environment of a run. With the same tool: a run that answers text and leaves no file, such as `git rev-parse HEAD`, for which `take` may then be left out, with `bytes` as the limit of the text, and an exit code that is an answer and no failure, such as that of `git diff --quiet` (added 2026-11-28)

- [ ] #33 Give `started` an `error` listener on the program's stdin, so a caller that hands a text to a program that ends without reading it meets no unhandled `EPIPE`; every run passes `stdin: null` today, so nothing reaches it yet (added 2026-12-01)
      'node/run.started.ts'

- [ ] #38 After the naming rename, as its own change: refuse an unknown key of a declaration, such as the old `seconds` of `remote` or `program`, as a `DECLARATION` issue at startup, through an allow-list of the known keys; today a non-literal object with an unknown key is ignored and the limit falls back to adx's highest value without a word (the review of the timeout rename; the person, 2026-12-07) (added 2026-12-07)
      'remote/address.ts', 'remote/remote.ts', 'program/declared.ts'

- [ ] #39 Give a program's `timeout` an upper bound: above 2^31-1 ms `setTimeout` overflows and fires at once; the bound was the same before the rename (added 2026-12-07)
      'node/run.started.ts', 'program/declared.ts'

- [ ] #88 Let an author bring an HTTP client of their own to a remote (fetch, ky, axios, RxJS), with adx's network as the default: decide between the client above adx's network, which keeps every guarantee and leaves the transport adx's, and the author's `fetch` as the transport, which hands five guarantees to the author and changes what the guide promises on the proxy of the environment and on a send that is never tried again; decide with it how the names of build and send read together (`api.patch` builds, `act.send` sends), whether adx's type `Request` keeps its name beside the WHATWG one, and whether `on` of `act.send` holds as decided on 2026-12-17; the research ends with 10 open questions (the person, 2026-12-17) (added 2026-12-17)
      '~/.claude/notes/adx-mcp-code-mode/2026-12-17-http-client-research.md'

## Commands and input

- [ ] #40 After the naming rename, as its own change: refuse a global field named like an option of adx, such as `input` or `output`, at runtime too; today only the type refuses it ('command/global.ts:33'), and a tool declared without the literal type runs with it (the review of the `--input` rename; the person, 2026-12-07) (added 2026-12-07)
      'command/global.ts', 'command/runner.ts'
- [x] #70 Let `--fields` cut the answer of a read whose `output` ends in a pipe into a second object, such as `z.object({ first, last }).transform(…).pipe(z.object({ name }))`: since #60 a layer of `output` that may change the value (a pipe, a transform) has no fields to cut, so `--fields` offers none there and `answer` shows `output` whole (the person, 2026-12-15), where before the option offered the fields of the side that goes in; what is left is to read the side that comes out, where it is an object again, for the option and for the cut of the answer schema alike (added 2026-12-15, done 2026-12-16)
      'core/schema.schema.ts', 'command/runner.schema.ts'
- [x] #71 Close the dry run of an effect whose `output` takes other fields: its plan may answer a field that `applied` names, with another type, such as `id: 5` beside `applied: z.object({ id: z.string() })`; adx answers exit 0, and `answer` refuses that dry run (`result.id: expected string, received number`), while the real run fits, since `apply` replaces the field; either refuse an `output` that takes other fields beside `apply` at startup, as #60 does for `applied`, or check a planned field against `applied` at the run; the person decides which (the re-review of #60 stage I, 2026-12-15) (added 2026-12-15, done 2026-12-16)
      'tool/call.setup.ts', 'command/runner.ts', 'command/runner.schema.ts'
- [ ] #73 Weigh one schema for the answer of an effect instead of two: today `output` declares what `plan` answers and `applied` what `apply` adds, and the real run answers `{ ...planned, ...applied }`; the person dislikes two properties for one answer and asks whether `output` can declare the whole answer of the real run; adx must still know, without running `apply`, which fields only the real run has, to check the dry run and to show them optional in `schema`, so a unified form needs another mark of those fields (on the field, or a list of names) or checks the dry run more weakly; a change of decision 2 of #60 stage I, with a plan of its own; if `applied` stays, its compiler message changes too: an effect with `apply` and no `applied` reads "required in type '{ applied: never; apply: object; }'", which sounds as if `applied` must be empty, and a message type as `Free` uses would read "not assignable to type '{ readonly 'an effect with apply declares applied': never; }'" at `apply` (tested in #60 stage III; `applied: Obj` moved the error to "not assignable to type 'undefined'"), so the type cases move from `effect({` to `apply:` (the person, 2026-12-16) (added 2026-12-16)
      'command/kinds.ts', 'command/types.ts', 'tool/call.setup.ts', 'command/runner.schema.ts'
- [x] #74 Give a command no tool lists a name in its messages: such a command has no name, so its messages read with a gap, as "the plan of  answered no object" with two spaces, and since #60 stage III " has no output, the schema of what it answers" with a leading space (seen with `invoke` on such a command; the plan and the pre-flight of #60 stage III, 2026-12-16); that text, "has no …, the schema of what it answers", stands twice, in `#checked` (`command/runner.ts:453`) and in the guard of `#effect` (:643), and the rewording makes it one place (the final review of #60 stage III, 2026-12-16) (added 2026-12-16, done 2026-12-16)
      'command/runner.ts'
- [x] #75 Decide what the handler of an `output` without fields may answer in the types: for `output: z.object({})` its run may answer any value, even `5`, since the given type of an object without fields is `unknown` (`core/command.schema.ts:19`), while the run-time check refuses it; the twin on the input side of #60 stage III, open point 6, which kept `ResultOf` reading such a result as `{}` (the pre-flight of #60 stage III, 2026-12-16) (added 2026-12-16, done 2026-12-17)
      'core/command.schema.ts', 'command/types.ts'
- [ ] #77 Refuse in the types a field a handler answers that its schema does not take: with `output: z.object({ code, name })` a run that answers `({ code, name, more: 1 })` compiles, and only the run-time check of undeclared keys refuses it; an object without fields refuses it in the types since #75 (Task 4 of the follow-ups of #60 stage III, 2026-12-17) (added 2026-12-17)
      'command/types.ts', 'core/command.schema.ts'
- [ ] #78 Read the layers of an `output` once: `answerFieldsOf` and `resultOf` compute the same three lines, the layers, their base and `along` (`command/runner.schema.ts:260-263` and `:304-307`); a shared function needs a name, which the person agrees to (the reviews of the follow-ups of #60 stage III, 2026-12-16) (added 2026-12-17)
      'command/runner.schema.ts'
- [ ] #79 Word one fact once: a command without `output` reads "has no output, the schema of its answer" at startup (`tool/call.setup.ts:400`) and "has no output, the schema of what it answers" in the runner (`command/runner.ts:466`) (the plan of the follow-ups of #60 stage III, 2026-12-16) (added 2026-12-17)
      'tool/call.setup.ts', 'command/runner.ts'
- [ ] #80 Name a field that a transform inside a pipe of `output` returns and the object behind it does not declare: Zod drops it without a word, since a plain `z.object` strips, and adx's check of undeclared fields walks the side that goes in, so it does not see it; the answer still fits `answer`; near #64's check of undeclared keys (the plan of the follow-ups of #60 stage III, 2026-12-16) (added 2026-12-17)
      'command/runner.schema.ts'
- [ ] #81 Decide what `answer` prints for a result whose fields are all optional: since #76 it shows the whole object and the cut one as `anyOf`, and with no field required both forms are the same object, so an agent reads one choice twice, as `output: z.object({ a: z.string().optional() })` shows; printing one form there changes the shape #76 decided, so the person decides (the final review of the follow-ups of #60 stage III, 2026-12-17) (added 2026-12-17)
      'command/runner.schema.ts', 'tool/schema.ts'
- [ ] #86 Find a way that a literal in a handler's answer compiles without `as const`: `plan: ({ id }) => ({ id, state: 'closed' })` fails today, since the literal widens to `string` against a schema that takes only `'closed'`, in a `read` too; `NoInfer` on the answer and inferring from the schema's input form were tried, and neither keeps the literal while it still refuses a wrong one (proposal 2.14 of the simplification walk-through, 2026-12-17) (added 2026-12-17)
      'proto/tracker/tickets/close.ts', 'core/command.ts'

## Design reviews

- [ ] #8 Security review of adx once the build and the oriko migration are done: every check is an allow-list or a property (~/.claude/rules/security.md), close open flanks; decide whether network fetches (adx remotes, and oriko's `read --posting`) run in a sandbox, and whether lean-code's SandboxManager ('sandbox-manager/') and SyntaxManager ('syntax-manager/') can serve as dependencies there; both are not finished yet; the sandbox also covers the program that adxcheck and conformance start, since the test kit closes the network only for requests through adx remotes, not for a program that calls fetch itself (decision 86); and the checked program gets the kit's token in ADX_FAKES_ONLY, so it can print a lookalike refusal that turns a failure into "not probed" (kit/probing.ts:158-168); and under the kit every address of the form http://127.0.0.1:<port> counts as a fake, so an agent that fakes the kit's variables can send the token to any port on 127.0.0.1 (core/limits.ts KIT_ORIGIN) (added 2026-11-24)
      Plan: '~/src/github.com/honeyglass/lean-code/plannings/plans/security-managers/plan.md'
      '~/.claude/rules/security.md'

- [ ] #19 Review adx after the gaps of the oriko migration are closed: no change weakens one of the 16 rules without the person's word, and every addition uses a name adx already has; a new name only as a last resort and agreed with the person (~/.claude/rules/no-assumptions.md "Rules Stay as Written"). Every name of the API, old and new, is the word developers commonly use for the thing, such as `paths` for a list of file paths in place of `places`; list each name that is not, with the common word, and put the list to the person. Open question from the gaps: text on stdin that no option reads passes without a word, against the sense of rule 15; find out whether adx can report it without ever waiting on an empty pipe; before that check, a deep research on how to name variables, functions, properties and types, from which a naming rule follows, as layout.md is for the layout (#29); the rule is not written up front: it comes out of the research and of what the renaming of adx shows, in these steps (the person, 2026-12-07): first, the research looks up, for every name of the API surface of adx (about 400: functions, options, methods, types, codes, command-line options, words of the answer JSON and text labels), how a fixed list of well-known projects names the same thing, each with a fetched source; the word most of them use wins, and with no majority the name stays; second, one Markdown list shows each name, what it means or does, and its new name, and the person says yes or no per name; words of adx's own such as `does`, `needs` and `take` are not what developers commonly write; third, adx is renamed after that list, as the blueprint; fourth, the rule is written from the patterns the research and the renaming show, on one short page, and is checked on a second project such as oriko before it holds; it then holds for every project and is read when a project is planned, beside the other rules of lean-code; #19 and #28 then apply it to adx; the person asks, 2026-11-30 (added 2026-11-28)
      '~/src/github.com/honeyglass/oriko/adx-gaps.md'

- [ ] #20 Start a second set of rules, for how the toolkit treats the author of a tool, beside the 16 that say how a tool treats its caller (honeyglass/skills `adx/cli/references/rules.md`); the first rule is self-healing for the agent that builds a tool, and further rules are found later from the use cases of the new oriko and of adx. Self-healing: every message to the author says what to write instead, by ~/.claude/rules/errors.md, at all four places (type errors, `DECLARATION` when the tool loads, the findings of `conformance`, the errors of `run` and the fakes); what a tool must do is required by the types and refused at load, never left to an optional argument, such as `as` on `inFile`, `outFile` and `dir`. Candidate for the second rule, the place: every message to the author names where in the declaration the mistake lies (command, field, code or root) as its `path`, with `.at()`, as an issue names the field of a call; today the hint of `DECLARATION` leaves the place to the text of the message (added 2026-11-28)

- [ ] #22 Review the API of adx, and the decisions of the oriko gaps before they are built, for what is larger than its job needs: a second concept where a setting of an existing one does the job, and a function, option, type or step an author must write or learn although adx could decide it itself or leave it out. List each with the simpler form, and put the list to the person. The case that showed it: the download of an address the call names was proposed as three new things, and one setting of `remote` with its `get` took it (oriko `adx-gaps.md`, "Gap 5, the download") (added 2026-11-28)

- [ ] #26 Check whether the sources of a root (`envDir`, `marker`, `cwd`, and the fixed absolute path decision 96 adds for the files a package ships) can become fewer concepts, such as one source with options; the person asks, from the oriko migration (added 2026-11-29)

- [ ] #28 Analyse the names adx reserves (strings, variables and types), such as its own codes, options and commands, the field and root names it refuses, and its kit variables, to find which can be made simpler, fewer, or merged; list each with the simpler form and put the list to the person. Related: #19 (common words for names), #22 (what is larger than its job) and #26 (the sources of a root); the person asks (added 2026-11-29)

- [ ] #29 Restructure adx by its core parts, so one sees at once what belongs together: the top folders follow the parts of adx (such as commands, files, remotes, programs and the test kit), and a folder with too many files, such as core/ with 30, node/ with 20 and command/ with 18, is cut further; the first case is the test kit, which `@honeyglass/adx/test` exports but whose code lies in kit/, remote/mock.ts (`mock`, `reply`) and tool/scene.ts (`inScratch`), and which should come from one folder or one package inside adx. Ideas, not yet decided: first research how projects of this kind structure their code; after the restructuring, the folder READMEs are built from the structure (#30); the person asks. The rule ~/.claude/rules/ecmascript/layout.md (from lean-code) already asks for a layout by feature; the new structure may mix what fits of it with what the research and the new design bring, and the rule is then updated to that result, so this does not happen again, such as a ceiling for the files of one folder and a feature whose code lies in one folder; #37 answered the rule half, and the counts above are from before it (added 2026-11-30)
      'tsconfig.json', 'kit/', 'remote/mock.ts', 'tool/scene.ts'

- [ ] #41 Name the values sources of the guide without the word `values` twice: `values: { lang: languageValues }` (docs/guide.md:270, its German twin, `proto/` and the hello examples) breaks the naming rule "The Name Carries It", whose own example is `values: { lang: languages }`; the new names wait for the person (found in the morning decisions of the rename, 2026-12-08) (added 2026-12-08)
      'docs/guide.md', 'docs/guide.de.md', 'proto/'

- [ ] #42 Say "response" in the code names that still say "answer" for a server's response: `answer`, `answered` and `answerTo` in node/network.ts, and `answer` in program/served.ts; the test-local `answered`, "the server answered" and "no answer" in tests/api/status.api.spec.ts; and fix the `@param at` of `fetched` in remote/exchange.ts, which names a parameter that is `options`; the new names wait for the person (decision 4.4 of the rename, 2026-12-08) (added 2026-12-08)
      'node/network.ts', 'program/served.ts', 'tests/api/status.api.spec.ts', 'remote/exchange.ts'

- [ ] #45 Learn from the long session of the layout move (adx A1 to A9 and the oriko re-pin, 2026-12-05 to 2026-12-09, 19 compactions): read its raw transcript with the transcripts of its subagents, list what went wrong or needed the person's word, such as gaps of the layout rule that only the checks found, checks that listed forms instead of checking a property, commit messages that stated false facts, a `git stash` that took the person's waiting tests, and agent commands the CC Safety Net hook could not check, which wait for the person (written down for this work only, on the person's word of 2026-12-09, in '~/.claude/notes/honeyglass-layout/commands-brief.md': literal absolute paths, no variable for a path or a command, no `eval`, no loop over commands, script text in a file instead of a heredoc; decide then whether it becomes a rule), and turn each finding into a change of '~/.claude/rules/ecmascript/layout.md' or of another rule, so the next layout move runs with fewer stops; the same findings feed the layout skill that #37 names and the skill and `llms.txt` of #4; every rule change waits for the person (the person, 2026-12-09) (added 2026-12-09)
      '~/.claude/notes/honeyglass-layout/transcript/8e7af5a7-6929-4a36-9daa-fc44c81aa7fe.jsonl', '~/.claude/notes/honeyglass-layout/transcript/8e7af5a7-6929-4a36-9daa-fc44c81aa7fe/subagents/', '~/.claude/notes/honeyglass-layout/night-log.md', '~/.claude/notes/honeyglass-layout/commands-brief.md', '~/.claude/rules/ecmascript/layout.md'

- [ ] #87 List every word of the author API of adx that names different things at different places, even where the naming rule allows it because the places are different contexts, such as `output` of a command (the schema of its answer) against `output` of `program.run` (the file the program writes), which the person renamed to `target` on 2026-12-17 since the same word irritates an author; put the list to the person with a word for each, right after the walk-through of the simpler author API, and ask whether "The same word may stand in several contexts" of '~/.claude/rules/naming.md' then still holds (the person, 2026-12-17) (added 2026-12-17)
      '~/.claude/notes/adx-mcp-code-mode/2026-12-17-api-simplification-proposals.md', '~/.claude/rules/naming.md'

- [ ] #89 After the plan of 2026-12-17 is built: keep the sentences adx lets the compiler say to an author in one place and use them from there, as the codes of a directory stand in its `issues.ts`; today each stands as a property name in the type that refuses the mistake, such as `Free` of `command/types.ts`, and the plan adds one for an issue raised without a message and four for the nested effect; then find out how far the pattern reaches, such as which mistakes adx refuses at the start today could be refused by the compiler with a sentence of its own (the person, 2026-12-18) (added 2026-12-18)
      'command/types.ts', 'core/code.ts'

## Tests and CI

- [ ] #10 Move every type test of adx to tstyche and TypeScript 6, as utils and lean-code do (typescript npm:@typescript/typescript6@6.0.2, tstyche 7.2.5, only tstyche, no own type helpers): the four tests/api/*.api.types.ts, the proto *.types.ts files and proto/tracker tests/types.ts become .tst.ts, with no check lost; CLAUDE.md:30 and the docs follow (added 2026-11-25)
      'tests/api/', 'proto/', 'CLAUDE.md', 'package.json'

- [ ] #11 Make proto/lintkit.ts and the add-indexed command of proto/notes.ts runnable (their helpers are only declared), and run the guide's answers for them as e2e tests (added 2026-11-25)
      'proto/lintkit.ts', 'proto/notes.ts', 'docs/guide.md'

- [ ] #12 Test the guide's Windows statements (docs/guide.md:636, 1831, 1949; node/disk.ts:163) on a Windows runner; the backslash refusal in files/paths.ts was dropped, so Windows paths are not guarded until then (added 2026-11-25)
      'node/disk.ts', '.github/workflows/ci.yml'

- [ ] #15 Add the missing tests from the final audit: `unchanged: true` in a dry run (docs/guide.md:482), `.at(field)` without a message repeats the hint (docs/guide.md:327), a foreign RefusalError gives its reason as the message and its next as the hint (docs/guide.md:1880), and `({ nmae })` in `run` as a `@ts-expect-error` (docs/guide.md:160); not needed for the oriko migration (added 2026-11-25)
      'tests/api/'

- [ ] #16 Bring the doc-block check (blocks.py, today only in the coordinator's scratchpad) into the repository as `pnpm run check:blocks` and run it in CI; plus a test that runs the proto tests, which no run starts today (the tracker test "a busy server is a retry" fails); not needed for the oriko migration (added 2026-11-25)
      'package.json', '.github/workflows/ci.yml', 'proto/'

- [ ] #32 Add the tests decision 99 of the remotes still lacks: the timeout of a hop (the seconds left of the try), every token sign of the version, and an empty `at` (added 2026-12-01)
      'https://github.com/honeyglass/adx/blob/aac7352/design/decisions.md', 'tests/api/'

- [ ] #53 Let the layout test check the part a library enters through, in adx and oriko: LIBRARY_PARTS names only zod (`*.schema.ts`) and rxjs (`*.rxjs.ts`), so unbash or jszip may enter through a file of any name (core/words.unbash.ts renamed to core/words.reader.ts passes), a `*.rxjs.ts` may stand in any folder though RxJS enters only remote/ since #49, and "translates and decides nothing" has no check; this needs a line in layout.md and a list of each library with its part kind and folder that only the person adds to, since oriko names its parts by format (images.png.ts), not by library (the review of #48 and #49, 2026-12-09) (added 2026-12-10)
      'tests/api/layout.api.spec.ts', '~/.claude/rules/ecmascript/layout.md'

- [ ] #56 Test the rendered content of a site through its ARIA tree: build the foundations here in adx, against the built docs site of #31, then move them into a package of their own, in a repository not yet decided, and use that package in honeyglass/blog, which gets content tests through ARIA too, so the same test code serves several content sites; it starts once the docs plan is completely through (the person, 2026-12-11) (added 2026-12-11)
      after:#31
      '~/src/github.com/honeyglass/blog'
- [x] #72 Make the tests of proto/ run in a check: `proto/examples/hello.test.ts` and `program.test.ts` fail at main, since the seed `proto/examples/tests/seed` they name does not exist, and the tests of tracker and ship pass only when run from their own directory; `pnpm test` runs none of them, so nothing noticed (the plan of #60 stage II, 2026-12-15) (added 2026-12-15, done 2026-12-16)
      'proto/examples/hello.test.ts', 'proto/examples/program.test.ts', 'package.json'
- [ ] #82 Keep the api stage of `pnpm test` free of Node's `NODE_TLS_REJECT_UNAUTHORIZED` warning: the test that turns the check off on purpose to show adx checks the certificate anyway prints it (`tests/api/network.api.spec.ts:300`); seen at main before the follow-ups of #60 stage III (2026-12-16) (added 2026-12-17)
      'tests/api/network.api.spec.ts'
- [ ] #83 Test the message of a listed command whose plan answers no object: since #74 it reads "the plan of <tool> <words> answered no object", where it read "the plan of <words>", and only the form of a command no tool lists is tested; the case is reachable through `invoke` (the final review of the follow-ups of #60 stage III, 2026-12-17) (added 2026-12-17)
      'command/runner.ts'
- [ ] #84 Run `proto/examples/assets.ts` in a test, or drop the read: it reads `note.md` from the root `proto/assets`, which holds no such file, and no test runs that tool (the plan of the follow-ups of #60 stage III, 2026-12-16) (added 2026-12-17)
      'proto/examples/assets.ts'

## Install and packaging

- [ ] #7 Once @honeyglass/utils and adx are published to the npm registry, let adx bring utils itself as a registry peerDependency that pnpm installs, so a tool no longer names utils in its own package.json; one shared copy stays required, since `instanceof RefusalError` needs it; revisit decision 75 (added 2026-11-24)

- [ ] #13 Add an e2e test that installs a tool naming only adx and asserts the install stops with ERR_PNPM_PEER_DEP_ISSUES (decision 75) (added 2026-11-25)
      'tests/e2e/'

- [ ] #14 Set the two peer settings of decision 75 in adx's pnpm-workspace.yaml (and oriko's, which lacks them too); today honeyglass/actions supply-check refuses them, since its template and its lockfile schema do not know them, so first change supply-check's template and lockfile schema in honeyglass/actions, then lean-code's template, then re-pin the supply-check action in adx's CI (added 2026-11-25)
      'pnpm-workspace.yaml', '.github/workflows/ci.yml'

## Docs

- [ ] #4 Write the package's README for npm, a skill for building tools with adx, and an `llms.txt` (https://llmstxt.org/) that explain the flow for agents, such as the `ALREADY_EXISTS` refusal with `--replace --dry-run`; it comes before the publication; the docs work for agents of adx and oriko starts here (the person, 2026-12-10), and draws on adx #17 and #43 (fixes of README.md), #30 (a README per folder written by `pnpm readmes`), #31 (a website with VitePress), #45 (the lessons of the layout session), #46 (the features of adx in README.md), #54 (a docs skill that writes the `llms.txt`) and #55 (`pnpm readmes` in every repository), on the roadmap of README.md:183 and :187, which promises the skill, the `llms.txt` and the website, on oriko TODO #3 and #4 (its skill in Codex and Gemini CLI), #15 (a video for the README) and #28 (the readmes tool into @honeyglass/utils), and on honeyglass/skills TODO #1, #2, #3, #8 and #13, whose skill `adx/cli` holds the Agent DX rules for any command-line tool and is no skill for building with adx (added 2026-11-21)
      Plan: '~/.claude/notes/adx-docs/plan.md' the `llms.txt` part
      'README.md', '~/src/github.com/honeyglass/oriko/TODO.md', '~/src/github.com/honeyglass/skills/TODO.md'

- [ ] #17 Set the install line in README.md:45 to the commit of main a tool should install: it names 4c363be, which is behind main and whose dist/ differs; the line keeps the full sha (added 2026-11-26)
      'README.md'

- [ ] #30 Give every folder of adx a README written by `pnpm readmes`, the folder README tool of oriko (oriko TODO #28 moves it into @honeyglass/utils), so the documentation of each folder is built from the structure; it comes after the restructuring of #29; since #37 every folder has a README written by hand, which the tool takes over (added 2026-11-30)

- [ ] #31 Build a website for the docs of adx with VitePress, from docs/guide.md, docs/cheatsheet.md and their German versions (added 2026-11-30)
      Plan: '~/.claude/notes/adx-docs/plan.md'

- [ ] #43 Let the rule lines of README.md (:157, :159, :161) follow the new text of honeyglass/skills `adx/cli/references/rules.md` once skills TODO #13 is merged (theme 7.4 of the rename, 2026-12-07) (added 2026-12-08)
      after:skills#13
      'README.md'

- [ ] #46 Show the features of adx in README.md: the primitives it offers, such as the three kinds of command (`read`, `list`, `effect`), the directories of a tool (`root`), kept data (`stored`), a server (`remote`), a program (`program`) and the test kit, each with what a tool can do with it; today the README shows one whole tool and the 16 rules, but no list of what adx offers; related: #4, the README for npm (the person, 2026-12-09); with it, work out what other command-line tools do, such as the command groups of `gh pr list` and `git remote add`, show how a tool built with adx does the same, and where adx solves it better (the person, 2026-12-10) (added 2026-12-09)
      'README.md'

- [ ] #54 Build a documentation skill or rule that also writes an `llms.txt`, from the docs and the `.spec.ts` files, short but good; the `llms.txt` of #4 is its first use (moved from the home todo file, #41, which took it from a customer project; the person, 2026-12-10); Anthropic's own to start from: the skill doc-coauthoring (https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring), which writes a doc in three stages, gathering the context, refining it section by section and testing it with a reader; the `llms.txt` of the Claude Code docs (https://code.claude.com/docs/llms.txt) and of the platform docs (https://platform.claude.com/llms.txt), each an index of every page as a `.md` link with one line on it; and the best practices for skills (https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices): a SKILL.md under 500 lines, details in files one level below it, and evaluations before long docs (added 2026-12-10)
      Plan: '~/.claude/notes/adx-docs/plan.md' section 4

- [ ] #55 Run `pnpm readmes`, oriko's folder README tool, in every TypeScript repository under honeyglass/, now that adx and oriko follow '~/.claude/rules/ecmascript/layout.md', and make it a must: a CI step in GitHub Actions that fails when a README does not match the code, and a local hook before a commit or a push; #30 is the part of adx (moved from the home todo file, #113 of 2026-12-07; the person, 2026-12-10) (added 2026-12-10)
      after:oriko#28
      '~/src/github.com/honeyglass/oriko/tools/readmes/', '~/src/github.com/honeyglass/utils'

- [ ] #57 Build a docs skill from what building the docs site of #31 found, to serve as the base for the next docs work: the coordinator's decisions on the way, the findings of the reviews and the sentences the cut left loose; it starts only once the docs plan is completely through; related: #54, the docs skill that writes an `llms.txt` (the person, 2026-12-11) (added 2026-12-11)
      after:#31
      Plan: '~/.claude/notes/adx-docs/plan.md'
      '~/.claude/notes/adx-docs/coordinator-decisions.md', '~/.claude/notes/adx-docs/reports/', '~/.claude/notes/adx-docs/loose-sentences.md'

- [ ] #58 Keep the next long multi-agent session from wasting tokens, by what two sessions of the docs build of #31 found; origin: the run had rules for security, quality and checks, all made for thoroughness (a worker per package with its own context, a fresh reviewer per package, the coordinator reruns everything, the plan always current), and no limit for cost, such as a largest number of agents or a new session from a given size; the coordinator ran the rules as written, measured no tokens and never raised the cost until the person asked; and all packages ran as one order in one session, in which the scope kept growing, since the gaps each review found became new packages and nobody proposed a cut; causes: one session over 16 hours with 33 agents and an ever larger context; workers started without a set effort, so they ran at xhigh; a worker that kept its whole context for hours, up to 740,000 tokens per step; every agent result reported two or three times, as a report file, a message with a summary and an idle notice; a watch every 15 minutes instead of only on a stall; the 3000-line plan updated after every step; crossed messages that caused extra rounds; answers of subagents that landed with the coordinator and were relayed word for word; and model runs without a limit, of which one used 2.46 million tokens and four failed on a write rule nobody had tested; avoid, with no loss of quality: a cost limit named at the start, and the tokens measured on the way; one fresh session per topic and a cut after three or four packages, which the run makes itself from a hand-over file that holds the state and every decision, so the person still confirms all decisions once at the end and the run goes on alone; every agent at effort high from its start, and fresh per task; code in place of an agent wherever it works; no planner that runs all the time: the plan updated once at the end, and the coordinator's short log on the way; the watch by script only on a stall; short reports in a fixed form, the file plus one line, with the commits or snapshots, the check results, the new names and the open points; the coordinator reads itself only what changes a check, a rule or a write to GitHub, and the automatic runs prove texts and tests; a worker's open points answered before it builds; the description of an interface read whole before the first write through it, since three refused setup runs each cost a package with its review; subagents that write their answers to files; and for every model run a turn limit and a real write test first; keep: the fresh reviewers, who found real gaps the workers had missed in four of five packages; and adapt the roles scheme the runs worked by, saved word for word in 'roles-scheme.md', and its way of working by all of this, since it is an origin too; related: #57 (the person, 2026-12-11) (added 2026-12-11)
      '~/.claude/notes/adx-docs/roles-scheme.md', '~/.claude/notes/adx-docs/coordinator-decisions.md', '~/.claude/notes/adx-docs/worker-brief.md', '~/.claude/notes/adx-docs/review-brief.md'
- [ ] #85 Say in CONTRIBUTING.md that docs/ holds both cheat sheets: its line on docs/ names "the German cheat sheet" only, while `cheatsheet.md` and `cheatsheet.de.md` stand there (the final review of the follow-ups of #60 stage III, 2026-12-17) (added 2026-12-17)
      'CONTRIBUTING.md'

## MCP and code mode

- [x] #59 Let a call run inside the process for real: a command and an input object in, the answer out, with the person's data and environment; `invoke` runs in a scratch home for a test, and `main()` only reads the arguments and prints; every further way into a tool enters here (added 2026-12-13, done 2026-12-15)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      'tool/through.ts', 'tool/call.ts', 'tool/scene.ts', 'docs/mcp-and-code-mode.md'

- [x] #60 Give every answer a schema, the stage that is left: the type checker requires the schema of the result of every `read` and `effect`, and what it makes obsolete goes, the fallback to any value and the limits on a large output (stage III); until then 14 commands of the tests keep no schema, since each tests a behavior that exists only without one, and stage III removes them with that behavior; stages I and II are in: the shape around the result is one schema, `schema <command>` shows `answer`, an `effect` declares `output` and `applied`, adx checks every result against its declared schema, the kit probes every answer against `answer`, and every other `read` and `effect` of the repository declares its schema; MCP needs it as `outputSchema`, and a typed client for its types (added 2026-12-13, done 2026-12-16)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      Plan: '~/.claude/notes/adx-mcp-code-mode/2026-12-15-answer-schema.md' Later stages
      Plan: '~/.claude/notes/adx-mcp-code-mode/2026-12-15-answer-schema-stage-2.md' Decisions of the person
      'tool/schema.ts', 'kit/answer.schema.ts', 'command/runner.schema.ts', 'command/types.ts'

- [ ] #61 Write a step in a second form beside its command line, as a tool with its arguments, for `next` and for the command of an issue; a step keeps its parts until the answer writes the line, so the second form needs no new input of an author (added 2026-12-13)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      'core/step.ts', 'https://github.com/honeyglass/adx/blob/68881c8/design/code-mode/examples.md'

- [ ] #62 Let the text of a refusal stand alone: its issues, their hints and the next step in the text, which ends after the state today; over MCP and in code mode the text may be all that reaches the model (added 2026-12-13)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      'docs/mcp-and-code-mode.md'

- [x] #63 Take the options of adx (the dry run, `replace`, `fields`, `page`, a moved root) as fields of the input, where a way has no options; the names are reserved already (added 2026-12-13, done 2026-12-15)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'

- [ ] #69 Let a way without options learn the values of a field and the fields of an answer, which an option given alone lists on the command line (`hello greet --lang`, `--fields`): an input object has no field without a value, and the step of a `NOT_IN_LIST` or `MISSING_VALUE` issue to that list is a command line today, so an agent without a shell cannot follow it; two parts: a refusal names the values itself where the source is local (an enum, a function of the author, files), as the study page says for rule 13 over MCP, and a call that lists where the source reads a server, since adx sends no request while it answers a refusal; a key of a list is no gap, since its list command is a tool of its own; the name of the new part of an issue and the form of the listing call wait for the person; found while planning #63, an item of its own and needed by #64 (the person, 2026-12-15) (added 2026-12-15)
      after:#61,#63
      'values/liststep.ts', 'values/missing.ts', 'core/issue.ts', 'docs/mcp-and-code-mode.md'

- [ ] #64 Speak MCP over stdio from the same program, with the official TypeScript SDK (`@modelcontextprotocol/server`, whose zod range adx's fits): one tool per command from the command table with both schemas, the answer as `structuredContent`, a refusal with `isError`, the start answer as the server's `instructions`; how the program knows that an MCP client started it is decided (the person, 2026-12-15): the option `--mcp` of the whole program, as `--version` is, since MCP changes what the program does as a whole and a command would put a mode into the command table that becomes the tools, so no root may be named `mcp`; `--mcp` stands alone, as `--version` does, since over MCP the options of adx are fields of each tool call; at a terminal (stdin is a TTY) it refuses with `fix` and names how to add the tool to an MCP client; a broken setup starts no server and writes its refusal to stderr, exit code 2; the tool called alone names `--mcp` with a short description, in its text and its JSON (the name of that field waits for the person); the name of a tool is decided (the person, 2026-12-14): the words of the command joined by `_`, each as the author writes its key, such as `pulls_mergeQueue`, so a command key follows the rule a field has (`dueDate` is the option `--due-date`): the key is a name of letters and digits, the command line shows it in kebab case (`pulls merge-queue`), two keys of one group that give the same word are refused, and so is a tool name over 64 characters, since Claude Code allows 128 for the whole `mcp__<server>__<tool>` (64 is a bound of adx's own, no source names it); the server of the SDK's v2 checks `structuredContent` with the registered schema, and a plain `z.object` strips a key it does not declare, while the client refuses that key by the JSON Schema it got (`additionalProperties: false`); adx's own check of undeclared keys finds the key before the answer leaves, so the MCP way keeps that check (the review of #76, 2026-12-16); needs #59 to #63 and #69 (added 2026-12-13)
      after:#59,#60,#61,#62,#63,#69
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      'tool/tool.main.ts', 'command/limits.ts', 'command/argv.ts', 'docs/mcp-and-code-mode.md', 'https://github.com/honeyglass/adx/blob/68881c8/design/code-mode/examples.md'

- [ ] #65 Build a typed client for a program that is no agent, such as an interface in the terminal or the server part of a web page: it starts the tool as an MCP server from its own installation, with a closed environment, offers one typed function per command and returns a refusal as a value; first let the type of a tool carry the types of its commands, which `Tool` does not today; decided (the person, 2026-12-14): `connect<Overview>()` from `@honeyglass/adx/client`, with `Overview` the type a tool file exports; the functions have the levels of the commands, `overview.pulls.merge(…)`, and the client gives a step of `next` in that form too, `command: ['pulls', 'merge']` in place of `tool: 'pulls_merge'` (added 2026-12-13)
      after:#64
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'
      'tool/tool.ts'

- [ ] #66 Let adx write the skill of a tool, from the tool's name and description: the pointer to the tool and how every tool built with adx answers, never its commands; ship it from the MCP server through the skills extension; the person decides the new text of rule 6, what the option `skill` means then, and how the file reaches the skill directory for the command line (added 2026-12-13)
      Plan: '~/.claude/notes/adx-mcp-code-mode/skill.md'
      'https://github.com/honeyglass/skills/blob/main/adx/cli/references/rules.md'

- [ ] #67 Test code mode in Claude Code with a tool built with adx, since its docs say none of this: through the shell template, what the model reads on exit code 1; through an MCP entry, how the function of a tool is named, what a call returns and what a refusal with `isError` does to the script; and without code mode, whether the model reads `structuredContent` or the text (added 2026-12-13)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'

- [ ] #68 Decide whether adx may ask the person through the host for the action `ask`, where an MCP client supports it, and whether a real run must name a proof its dry run gave, so the guard holds in a loop of a script (added 2026-12-13)
      Plan: '~/.claude/notes/adx-mcp-code-mode/adx-changes.md'

- [x] #76 Let an agent learn which fields a result always has: since #60 stage III `output` and `item` left `schema <command>`, and `answer` shows each field of the result optional, since `--fields` and the outline of a list may cut it; MCP's `outputSchema` (#64) will carry the same cut form, so weigh a mark of the fields a result always has beside the cut form (decision 9 of #60 stage III, 2026-12-16) (added 2026-12-16, done 2026-12-16)
      'tool/schema.ts', 'command/runner.schema.ts'

## Research

- [ ] #90 After the plan of 2026-12-17 is built: find out how XState can become a core part of adx without showing in its API, since adx becomes more and more of a state machine, and how the advantages of XState and of its model-based testing serve adx (the person, 2026-12-18) (added 2026-12-18)
      'https://stately.ai/docs/xstate/v6/quick-start', 'https://stately.ai/docs/model-based-testing'

- [x] #18 Check whether a tool built with adx can serve agents that work in code mode, where the agent writes JavaScript that bundles several tool calls and runs it in a sandbox instead of calling one tool after another (experimental in Claude Code and at Cloudflare): the toolkit as it is stays the base, MCP and code mode sit on top of it as two more ways out of the same tool, and an author changes nothing in a tool; the tool stays a command-line tool and gets no new command, and the same program also speaks MCP when an MCP client starts it, so a code mode host gets its API from the MCP tools; the behavior stays as close to the command line as each way allows, so the study goes through the rules adx builds in one by one and shows for each how its content holds on every way, and `next`, the hint and the command of an issue reach the agent in a form it can follow there; it also settles how the program tells an MCP start from a call without arguments, which prints the start answer today, without a guess by timing, whether a refusal stops a bundled run and brings its hint back to the model, and how the dry run and `--replace` guard a loop; the shape over MCP is open and not decided: one MCP tool per command, or one guiding tool behind a flag that leads the agent step by step as the command line does (the person, 2026-12-05); it reads the current docs of both hosts first, since both are experimental; a feasibility study first, a rule only after it (the person, 2026-11-26) (added 2026-11-26, done 2026-12-13)
      'https://github.com/honeyglass/adx/blob/68881c8/design/code-mode/examples.md', 'docs/mcp-and-code-mode.md'
