# adx

A TypeScript toolkit for command-line tools that AI agents drive, with the Agent DX rules built in.
It is being built from its design: the repository holds its design notes, the examples, and the
code with its tests. The docs are being rewritten, so docs/ holds no page today.

## Directories

- docs/: `.vitepress/`, the settings of the docs site: `config.ts` with the nav and the sidebar,
  which lists every page; `theme/`, VitePress's default theme without its font, with the colors of
  brand/ and two hover steps of its violet; and `tsconfig.json`, which brings them into the
  typecheck.
- design/: `code-mode/`, the sketches of the code-mode study.
- proto/: the examples. `@honeyglass/adx` resolves to dist/, the build, through the
  exports of package.json, and the example files use it as an author would.
- tsconfig.json: names the code at the root; `pnpm run build` builds it, with each file it
  imports, into dist/, which is checked in, so a tool installs adx from GitHub with no build step.
- tests/: `api/` checks the layout of the code and that dist/ is its build; in the
  typecheck, every file of `proto/` compiles against dist/;
  `e2e/` runs the proto tools as programs against dist/, and the tests inside `proto/`, each
  from the directory above its own but never above `proto/`, with their skips and todos,
  and runs `adxcheck` over the examples no conformance test covers;
  `fixtures/` holds the tools the api test of `conformance` probes, and the Go module lintkit
  checks.
- mocks/: the fakes of the tests, each `<name>.mock.ts`: `server.mock.ts`, a server on 127.0.0.1
  for a tool with a remote. The tests typecheck it; the build leaves it out of dist/.
- tsconfig.base.json: the base a tool extends as `@honeyglass/adx/tsconfig.json`.
- .claude/skills/adx/: the skill that leads a developer's agent through building a tool with adx.
  Each state names the page that teaches it by its path in the installed package,
  `node_modules/@honeyglass/adx/docs/<page>`. It is written and tested with Anthropic's
  skill-creator; its test prompts lie in `evals/evals.json`.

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

- A change starts in the code with its tests, then the examples in `proto/`, in the same change.
- The reason of a change stands in its commit message.
- A case that must not compile stands behind `@ts-expect-error`, in a file `<name>.types.ts`
  beside the file it checks: the typecheck reads it, and nothing runs it.
- The 16 Agent DX rules are defined in honeyglass/skills, `adx/cli/references/rules.md`; read them
  there. The README lists each in one line, with its source; a change of a rule there changes that
  line too. Copy nothing more of them here.

## Docs workflow

- A new page or a rewrite is written in English with the skill `doc-coauthoring`, as a file
  `docs/<topic>.md`, or `docs/guides/<topic>.md` for a use case, with its entry in the sidebar; a
  small change is made by hand. If the skill is missing, stop and ask the person; CONTRIBUTING.md
  says how to fetch it. Leave out its stage 3, the test with a reader: the person judges whether
  a page is clear.
- A page opens with a frontmatter. Its `description: "<line>"`, in double quotes, is one line on
  what a reader finds on the page, which `llms.txt` shows beside the page's link.
- After a page changed: `pnpm run docs:build`, which fails on a dead link, and without a
  `docs/index.md`, the overview.
- Then stop: the person reads the diff, and commits.

## Checks

Run `pnpm run build`, `pnpm run typecheck`, `pnpm test` and `pnpm run format:check` before a
commit. `pnpm test` fails when dist/ is not the build of the code.
