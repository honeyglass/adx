# adx

A TypeScript toolkit for command-line tools that AI agents drive, with the Agent DX rules built in.
It is being built from its design: the repository holds its guide, its design notes, the
examples, and the code with its tests.

## Directories

- docs/: the user guide, one page per topic, with `index.md` as its overview and the use cases in
  `guides/`; the cheat sheet (`cheatsheet.md`); and `mcp-and-code-mode.md`, the study of MCP and
  code mode. `.vitepress/config.ts` builds them into the site, and its sidebar lists every page;
  after the build, `.vitepress/checks.ts` holds the sidebar and the files for agents against the
  pages; `.vitepress/theme/` is VitePress's default theme without its font, with the colors of
  brand/ and two hover steps of its violet; `.vitepress/tsconfig.json` brings them into the
  typecheck.
- design/: `code-mode/`, the sketches of the code-mode study.
- proto/: the examples. `@honeyglass/adx` resolves to dist/, the build, through the
  exports of package.json, and the example files use it as an author would.
- tsconfig.json: names the code at the root; `pnpm run build` builds it, with each file it
  imports, into dist/, which is checked in, so a tool installs adx from GitHub with no build step.
- tests/: `api/` checks the layout of the code and that dist/ is its build, and in
  `docs.api.spec.ts` the rules that keep the pages plain, which prove no page inert, since a page
  is source; in the typecheck, every file of `proto/` compiles against dist/, and
  `tsconfig.docs.json` checks the tests of docs/ apart, since the declarations of VitePress's
  dependencies fail the others' library check;
  `e2e/` runs the proto tools as programs against dist/, and the tests inside `proto/`, each
  from the directory above its own but never above `proto/`, with their skips and todos,
  builds a copy of docs/ with planted faults that the site's checks must refuse, and in
  `docs.e2e.spec.ts` runs each call of a page's `console` blocks, without a shell, against the
  file of `proto/` the page names before it, or adx's own `adxcheck` over one, from what
  `utils/fixtures.ts` gives the page, and fails where the block differs from what the program
  wrote; it is no sandbox: a call's arguments reach the program (SECURITY.md); `jq` must be
  installed for it; and in `docs.task.e2e.spec.ts` judges each page's example with
  `utils/judge.ts`, the judge of a page's task, whose command line runs a model's answer only in
  macOS's sandbox (`utils/judge.sandbox.ts`);
  `fixtures/` holds the tools the api test of `conformance` probes, and the Go module lintkit
  checks.
- mocks/: the fakes of the tests, each `<name>.mock.ts`: `server.mock.ts`, a server on 127.0.0.1
  for a tool with a remote. The tests typecheck it; the build leaves it out of dist/.
- tsconfig.base.json: the base a tool extends as `@honeyglass/adx/tsconfig.json`.
- .claude/skills/adx/: the skill that leads a developer's agent through building a tool with adx.
  Each state names the page that teaches it by its path in the installed package,
  `node_modules/@honeyglass/adx/docs/<page>`, and `docs.api.spec.ts` holds each such path to a
  page. It is written and tested with Anthropic's skill-creator; its test prompts lie in
  `evals/evals.json`.

## Layout

- The code lies at the root, one directory per feature. core/ holds what two features share; node/
  is the adapter, the only directory that imports a module of Node or uses a name only Node's
  types declare; tool/ and kit/ put the features together behind "exports" (`.` and `./test`);
  cli/ is the program that bin/adxcheck.ts calls.
- Each directory's `index.ts` is its door. Code outside the directory imports it as
  `#<directory>`, through the "imports" line of package.json; files inside it import each other by
  relative path. The root's `index.ts` is the door of `@honeyglass/adx`.
- A file holds one job and is named after it; a part of a job is `<job>.<kind>.ts`, such as
  `runner.schema.ts`. A directory holds at most 15 jobs, its errors in `issues.ts`, its constants
  in `limits.ts`, and a README.md that says what it does, written by hand.
- A library enters a directory through one file: Zod through `*.schema.ts`, RxJS through
  `*.rxjs.ts`; `@honeyglass/utils/ts` enters anywhere.
- `tests/api/layout.api.spec.ts` fails on a break of the imports, the jobs and parts, the
  constants, the error codes, the libraries or the place of Node, and on a test other than an
  internals test that reaches the code past a door.

## Changing the API

- A change starts in the code with its tests, then the pages of the guide, `cheatsheet.md` and the
  examples in `proto/`, in the same change.
- The reason of a change stands in its commit message.
- Every `ts` block of the guide and of the cheat sheet stands line for line in a file of `proto/`;
  `tests/api/docs.api.spec.ts` holds it, and frees only the study, whose blocks are sketches.
  A case that must not compile stands behind `@ts-expect-error`, in a file `<name>.types.ts`
  beside the file it checks: the typecheck reads it, and nothing runs it.
- A `console` block shows calls and what each writes, byte for byte, and
  `tests/e2e/docs.e2e.spec.ts` runs each call: its tool is a file of `proto/` the page names
  before the block, or adx's own `adxcheck` over such a file, the one program outside `proto/`.
  Commands to type, such as the install, stand in an `sh` block, which holds `$` lines only.
- A page renamed changes the skill in `.claude/skills/adx/` in the same change.
- The 16 Agent DX rules are defined in honeyglass/skills, `adx/cli/references/rules.md`; read them
  there. The README lists each in one line, with its source; a change of a rule there changes that
  line too. Copy nothing more of them here.

## Docs workflow

- A new page or a rewrite is written in English with the skill `doc-coauthoring`, as a file
  `docs/<topic>.md`, or `docs/guides/<topic>.md` for a use case, with its entry in the sidebar; a
  small change is made by hand. Writing and the reader test below need the skill: if it is
  missing, stop and ask the person; CONTRIBUTING.md says how to fetch it.
- A page opens with a frontmatter. Its `description: "<line>"`, in double quotes, is one line on
  what a reader finds on the page, which `llms.txt` shows beside the page's link. A page that
  teaches building also names its example, `example: "proto/<file>.ts"`, shows that file whole as
  its first `ts` block with its path in the sentence above, and takes every later `ts` block from
  it or from a file it names before the block. `pnpm test` refuses any other key, names the
  characters a line may hold, and lists the pages that need no example.
- After a page or its line changed: `pnpm test`, `pnpm run docs:build`, then the skill's reader
  test (its stage 3) alone, with `node_modules/.vitepress/dist/llms.txt` as the document: each
  question is written with the page it expects before a reader runs, and its reader names the
  page it would open.
- A wrong page changes that page's line and runs the three again, three rounds at most, then stop;
  a page that lacks the answer goes back to the skill with the person.
- A page that teaches building also names its `task`, one sentence the judge holds an answer to.
  In the skill's reader test it is one question more, on macOS, from an empty folder outside the
  repository, with exactly the options whose preflight on Claude Code 2.1.345 showed no tool and
  no MCP server (CONTRIBUTING.md runs it again): `claude -p --tools "" --strict-mcp-config
  --setting-sources project --no-session-persistence --permission-prompts none --safe-mode
  --output-format stream-json --verbose "<task> Answer with the one TypeScript file alone." <
  <page> > run.jsonl`, then `node tests/utils/judge.ts <page> <its example> run.jsonl`. A page
  whose answer fails goes back to the skill's refinement; after a change by hand, the same before
  the stop. The verdict holds the typecheck and every rule the page's example meets; it cannot see
  whether the tool does what the sentence asks, and in a test file it matches conformance's checks
  by their subtests' names. A reply in another form than one file is the reply's fault: ask again.
  Exit 2 means not judged: the sandbox has no network, so a page whose example talks to the kit's
  server on 127.0.0.1 cannot be judged there; today that is `docs/guides/program.md`, 15 of 16.
- Then stop: the person reads the diff and the reader's report, and commits.

## Checks

Run `pnpm run build`, `pnpm run typecheck`, `pnpm test`, `pnpm run format:check` and
`pnpm run docs:build` before a commit. `pnpm test` fails when dist/ is not the build of the code;
`pnpm run docs:build` fails on a dead link, on a page the sidebar lacks, and when a file for agents
does not hold each page or is too large; its refusal names the pages.
