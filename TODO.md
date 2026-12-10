# TODO

Open work on adx, the toolkit for command-line tools that AI agents drive.
<!-- last item number: 53 -->

## Next

## Core build

- [x] #47 Rename the internal type `Shell` (tool/tool.ts), what one call reads of a tool, to `ResolvedSpec`, as Vite names a config with its defaults filled in `ResolvedConfig`; the layout uses the word shell for cli/, tool/ and kit/; the local names follow (the person, 2026-12-09) (added 2026-12-09, done 2026-12-10)
      'tool/tool.ts', 'tool/call.setup.ts', 'tool/call.ts', 'kit/'

- [x] #48 Split core/words.ts into core/words.unbash.ts, which brings `unbash` in, translates its parse into adx's own words and decides nothing, and core/words.ts, which decides on those words what a plain call is; today the one file that imports `unbash` also decides, against layout.md "Boundaries" (the person, 2026-12-09) (added 2026-12-09, done 2026-12-10)
      'core/words.ts'

## Files and storage

- [x] #52 Let `root` take a file URL for a fixed directory, such as `root('assets', new URL('../assets', import.meta.url), { … })`, and turn it into a path in node/; the guide, the cheat sheet and files/roots.ts teach `join(import.meta.dirname, '../assets')` today, which a tool that follows layout.md may not write outside its adapter, and oriko turns the URL into a path by hand (core/home.ts:38); a path as text stays allowed (the person, 2026-12-10) (added 2026-12-10, done 2026-12-10)
      'files/roots.ts', 'docs/guide.md', 'docs/guide.de.md', 'docs/cheatsheet.md', 'docs/cheatsheet.de.md', 'proto/examples/assets.ts'

- [ ] #2 Delete a stored file through adx with `files.remove`, with its check in plan, a dry run and all or none with the other files; until then the guide names the gap under Known limits (added 2026-11-21)

- [ ] #3 Coordinate two calls that write the same file at the same moment, as the removed design/concurrency.md recommends; tracked as honeyglass/skills #12; also: a path is checked in the plan but not again when the commit writes, so a folder swapped for a link between plan and commit writes outside the root (files/staging.ts:97-129) (added 2026-11-21)
      Plan: 'https://github.com/honeyglass/adx/blob/62c6d64/design/concurrency.md'
      'https://github.com/honeyglass/adx/tree/62c6d64/design/adx-write'

- [x] #6 Decide how adx reads a file the person names and an https address the person names, which `oriko read --posting` needs and adx cannot do today; oriko migrates `read` last and keeps its own code for it until then (added 2026-11-22, done 2026-12-08)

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

- [x] #49 Give the network port the form of fetch, `send(request, signal)` answering a promise, so RxJS enters adx at remote/ only, where the retries are built; today the port answers an Observable, and RxJS enters core/, node/ and remote/, against layout.md "Boundaries" (a library enters at one place); the change reaches line 1252 and the uses of `of` in tests/api/remote.api.spec.ts, which holds the person's uncommitted work (the person, 2026-12-09) (added 2026-12-09, done 2026-12-10)
      'core/remote.ts', 'core/remote.rxjs.ts', 'node/network.ts', 'node/network.rxjs.ts', 'program/served.ts', 'remote/line.ts', 'tests/api/network.api.spec.ts', 'tests/api/remote.api.spec.ts'

## Commands and input

- [ ] #40 After the naming rename, as its own change: refuse a global field named like an option of adx, such as `input` or `output`, at runtime too; today only the type refuses it ('command/global.ts:33'), and a tool declared without the literal type runs with it (the review of the `--input` rename; the person, 2026-12-07) (added 2026-12-07)
      'command/global.ts', 'command/runner.ts'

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
- [x] #37 Bring adx in line with the new layout rule '~/.claude/rules/ecmascript/layout.md' (rewritten 2026-12-07 with oriko as its base): no 'src/', so the folders move to the package root; an `index.ts` per folder, imported as `#<folder>` through `"imports": { "#*": "./*/index.ts" }` in 'package.json'; `<job>.<kind>.ts`, `issues.ts` and `limits.ts` per folder, a README per folder. This answers the rule half of #29. The restructuring may later be done by a skill that takes layout.md as its base, so wait for that skill or ask the person before moving files by hand. Order (the person, 2026-12-07): this comes right after the migration of oriko to the renamed adx and its follow-up work; oriko then follows layout.md too where it still differs (added 2026-12-07, done 2026-12-09)
      Plan: 'plannings/architecture/layout-merge.md' in the person's private planning repository, section "Decided by the person"
      'tsconfig.json', 'package.json'

- [ ] #41 Name the values sources of the guide without the word `values` twice: `values: { lang: languageValues }` (docs/guide.md:270, its German twin, `proto/` and the hello examples) breaks the naming rule "The Name Carries It", whose own example is `values: { lang: languages }`; the new names wait for the person (found in the morning decisions of the rename, 2026-12-08) (added 2026-12-08)
      'docs/guide.md', 'docs/guide.de.md', 'proto/'

- [ ] #42 Say "response" in the code names that still say "answer" for a server's response: `answer`, `answered` and `answerTo` in node/network.ts, and `answer` in program/served.ts; the test-local `answered`, "the server answered" and "no answer" in tests/api/status.api.spec.ts; and fix the `@param at` of `fetched` in remote/exchange.ts, which names a parameter that is `options`; the new names wait for the person (decision 4.4 of the rename, 2026-12-08) (added 2026-12-08)
      'node/network.ts', 'program/served.ts', 'tests/api/status.api.spec.ts', 'remote/exchange.ts'

- [ ] #36 When the naming rule of #19 is written on its one page: it must hold every line under "Candidates for the naming rule" in `design/naming-method.md`, and first of all how a type is named, which the person calls very important (2026-12-07): a type for one thing stands in the singular (`Command`); a type with methods takes the Go form, the method name plus "-er" (`Files` with `write` and `update` becomes `FileWriter`; Effective Go, "Interface names"); a type that holds several data entries stays in the plural (`Commands`, `Values`, `Changes`, `Schemas`). Check the written rule against that section, and the skill against the section "What the decision round showed", before `design/naming-method.md` is deleted (added 2026-12-07)
      'design/naming-method.md'

- [ ] #45 Learn from the long session of the layout move (adx A1 to A9 and the oriko re-pin, 2026-12-05 to 2026-12-09, 19 compactions): read its raw transcript with the transcripts of its subagents, list what went wrong or needed the person's word, such as gaps of the layout rule that only the checks found, checks that listed forms instead of checking a property, commit messages that stated false facts, a `git stash` that took the person's waiting tests, and agent commands the CC Safety Net hook could not check, which wait for the person (written down for this work only, on the person's word of 2026-12-09, in '~/.claude/notes/honeyglass-layout/commands-brief.md': literal absolute paths, no variable for a path or a command, no `eval`, no loop over commands, script text in a file instead of a heredoc; decide then whether it becomes a rule), and turn each finding into a change of '~/.claude/rules/ecmascript/layout.md' or of another rule, so the next layout move runs with fewer stops; the same findings feed the layout skill that #37 names and the skill and `llms.txt` of #4; every rule change waits for the person (the person, 2026-12-09) (added 2026-12-09)
      '~/.claude/notes/honeyglass-layout/transcript/8e7af5a7-6929-4a36-9daa-fc44c81aa7fe.jsonl', '~/.claude/notes/honeyglass-layout/transcript/8e7af5a7-6929-4a36-9daa-fc44c81aa7fe/subagents/', '~/.claude/notes/honeyglass-layout/night-log.md', '~/.claude/notes/honeyglass-layout/commands-brief.md', '~/.claude/rules/ecmascript/layout.md'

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

- [x] #50 Let the layout test refuse four more breaches of layout.md (the person, 2026-12-09): `typeof` of a library value as an alias in a `*.schema.ts` or `*.rxjs.ts`, such as `export type Zod = typeof z`; a fixed value made by `new Map`, `String.raw`, `void 0`, `Number.MAX_SAFE_INTEGER`, `globalThis.undefined` or an `enum` outside limits.ts, by adding them to PURE; a `code(...)` outside the issues.ts of its folder; and a global only Node's types declare, such as `Buffer`, `process` or `import.meta.dirname`, outside node/, while the globals of the WinterTC Minimum Common Web Platform API stay open to every folder; layout.md gets the matching lines: a folder keeps its errors in one issues.ts and its constants in one limits.ts, a folder with none has neither, and only the adapter uses a global of the platform (added 2026-12-09, done 2026-12-10)
      'tests/api/layout.api.spec.ts', '~/.claude/rules/ecmascript/layout.md'

- [ ] #53 Let the layout test check the part a library enters through, in adx and oriko: LIBRARY_PARTS names only zod (`*.schema.ts`) and rxjs (`*.rxjs.ts`), so unbash or jszip may enter through a file of any name (core/words.unbash.ts renamed to core/words.reader.ts passes), a `*.rxjs.ts` may stand in any folder though RxJS enters only remote/ since #49, and "translates and decides nothing" has no check; this needs a line in layout.md and a list of each library with its part kind and folder that only the person adds to, since oriko names its parts by format (images.png.ts), not by library (the review of #48 and #49, 2026-12-09) (added 2026-12-10)
      'tests/api/layout.api.spec.ts', '~/.claude/rules/ecmascript/layout.md'

## Install and packaging

- [ ] #7 Once @honeyglass/utils and adx are published to the npm registry, let adx bring utils itself as a registry peerDependency that pnpm installs, so a tool no longer names utils in its own package.json; one shared copy stays required, since `instanceof RefusalError` needs it; revisit decision 75 (added 2026-11-24)

- [ ] #13 Add an e2e test that installs a tool naming only adx and asserts the install stops with ERR_PNPM_PEER_DEP_ISSUES (decision 75) (added 2026-11-25)
      'tests/e2e/'

- [ ] #14 Set the two peer settings of decision 75 in adx's pnpm-workspace.yaml (and oriko's, which lacks them too); today honeyglass/actions supply-check refuses them, since its template and its lockfile schema do not know them, so first change supply-check's template and lockfile schema in honeyglass/actions, then lean-code's template, then re-pin the supply-check action in adx's CI (added 2026-11-25)
      'pnpm-workspace.yaml', '.github/workflows/ci.yml'

## Docs

- [ ] #4 Write the package's README for npm, a skill for building tools with adx, and an `llms.txt` (https://llmstxt.org/) that explain the flow for agents, such as the `ALREADY_EXISTS` refusal with `--replace --dry-run`; it comes before the publication (added 2026-11-21)

- [ ] #17 Set the install line in README.md:45 to the commit of main a tool should install: it names 4c363be, which is behind main and whose dist/ differs; the line keeps the full sha (added 2026-11-26)
      'README.md'

- [ ] #30 Give every folder of adx a README written by `pnpm readmes`, the folder README tool of oriko (oriko TODO #28 moves it into @honeyglass/utils), so the documentation of each folder is built from the structure; it comes after the restructuring of #29; since #37 every folder has a README written by hand, which the tool takes over (added 2026-11-30)

- [ ] #31 Build a website for the docs of adx with VitePress, from docs/guide.md, docs/cheatsheet.md and their German versions (added 2026-11-30)

- [ ] #43 Let the rule lines of README.md (:157, :159, :161) follow the new text of honeyglass/skills `adx/cli/references/rules.md` once skills TODO #13 is merged (theme 7.4 of the rename, 2026-12-07) (added 2026-12-08)
      after:skills#13
      'README.md'

- [ ] #44 Delete design/ once its last two files have served: design/naming-method.md when #36 is done and the naming skill it feeds exists (its header keeps it until then), design/code-mode/examples.md when the study of #18 is done; the lines that name design/ in CLAUDE.md:12 and CONTRIBUTING.md:27 go with it (added 2026-12-09)
      after:#18,#36
      'design/naming-method.md', 'design/code-mode/examples.md', 'CLAUDE.md', 'CONTRIBUTING.md'

- [ ] #46 Show the features of adx in README.md: the primitives it offers, such as the three kinds of command (`read`, `list`, `effect`), the directories of a tool (`root`), kept data (`stored`), a server (`remote`), a program (`program`) and the test kit, each with what a tool can do with it; today the README shows one whole tool and the 16 rules, but no list of what adx offers; related: #4, the README for npm (the person, 2026-12-09) (added 2026-12-09)
      'README.md'

- [x] #51 Bring every file header of adx under 20 lines, as '~/.claude/rules/progressive-comments.md' asks: 29 files have 20 or more today, core/index.ts 70; exports that serve together share one line; comments only (the person, 2026-12-09) (added 2026-12-09, done 2026-12-10)
      'core/index.ts'

## Research

- [ ] #18 Check whether a tool built with adx can serve agents that work in code mode, where the agent writes JavaScript that bundles several tool calls and runs it in a sandbox instead of calling one tool after another (experimental in Claude Code and at Cloudflare): the toolkit as it is stays the base, MCP and code mode sit on top of it as two more ways out of the same tool, and an author changes nothing in a tool; the tool stays a command-line tool and gets no new command, and the same program also speaks MCP when an MCP client starts it, so a code mode host gets its API from the MCP tools; the behavior stays as close to the command line as each way allows, so the study goes through the rules adx builds in one by one and shows for each how its content holds on every way, and `next`, the hint and the command of an issue reach the agent in a form it can follow there; it also settles how the program tells an MCP start from a call without arguments, which prints the start answer today, without a guess by timing, whether a refusal stops a bundled run and brings its hint back to the model, and how the dry run and `--replace` guard a loop; the shape over MCP is open and not decided: one MCP tool per command, or one guiding tool behind a flag that leads the agent step by step as the command line does (the person, 2026-12-05); it reads the current docs of both hosts first, since both are experimental; a feasibility study first, a rule only after it (the person, 2026-11-26) (added 2026-11-26)
      'design/code-mode/examples.md', 'docs/mcp-and-code-mode.md'
