# adx

A TypeScript toolkit for command-line tools that AI agents drive, with the Agent DX rules built in.
The repository holds its guide, its design notes, examples, and the code with its tests.

## Directories

- docs/: the user guide (`guide.md`, and `guide.de.md`, its German translation), the cheat sheet
  (`cheatsheet.md`, and `cheatsheet.de.md`, its German translation), and `mcp-and-code-mode.md`,
  the study of MCP and code mode. The guide and the cheat sheet wait for their restructure
  (TODO.md #104): until it is done, do not read or change them; the code, its tests and `proto/`
  say what the API is.
- proto/: the examples. `@honeyglass/adx` resolves to dist/, the build, through the
  exports of package.json, and the example files use it as an author would: `z` comes from
  `@honeyglass/adx/zod` and `RefusalError` from `@honeyglass/adx/utils`.
- tsconfig.json: names the code at the root; `pnpm run build` builds it, with each file it
  imports, into dist/, which is checked in, so a tool installs adx from GitHub with no build step.
- tests/: `api/` tests the API of the code and that dist/ is its build; in the typecheck,
  every file of `proto/` compiles against dist/;
  `e2e/` runs the proto tools as programs against dist/, and the tests of `proto/` as their author
  runs them; `fixtures/` holds the tools the api test of `conformance` probes. Each own rule of
  the lint has its api test, `<rule>.api.spec.ts`, which lints its cases with the repository's
  config at files of `fixtures/lint/`, each case in three forms through `utils/forms.ts`.
- mocks/: the fakes of the tests, each `<name>.mock.ts`: `server.mock.ts`, a server on 127.0.0.1
  for a tool with a remote. The tests typecheck it; the build leaves it out of dist/.
- tsconfig.base.json: the base a tool extends as `@honeyglass/adx/tsconfig.json`.
- eslint.config.ts: the rules of the lint. eslint/: `lint.ts`, the runner that `pnpm run lint`
  starts on the TypeScript files git lists, tracked or new and not ignored; `index.ts`, the plugin
  `adx` with the repository's own rules, one file each; `typed.ts`, what the rules that read types
  share; and the tsconfig.json that checks them and the config. Neither is code of the package or
  reaches dist/.

## Layout

- core/ holds what two features share; node/ is the adapter to Node; tool/ and kit/ put the features
  together behind "exports" (`.` and `./test`); utils/ and zod/ are the doors `./utils` and `./zod`
  of "exports"; cli/ is the program that bin/adxcheck.ts calls. Each other directory of the code
  but bin/ is a feature.
- Zod enters through `*.schema.ts`, RxJS through `*.rxjs.ts`.
- `utils/index.ts` hands on `RefusalError` of `@honeyglass/utils`, and `zod/index.ts` hands on `z`
  of Zod.

## Changing the API

- A change starts in the code with its tests, then the examples in `proto/`, in the same change.
- The reason of a change stands in its commit message.
- A case of `proto/` that must not compile stands behind `@ts-expect-error`, in a file
  `<name>.types.ts` beside the file it checks: the typecheck reads it, and nothing runs it.
- The 16 Agent DX rules are defined in honeyglass/skills, `adx/cli/references/rules.md`; read them
  there. The README lists each in one line, with its source; a change of a rule there changes that
  line too. Copy nothing more of them here.

## Checks

Run `pnpm run build`, `pnpm run typecheck`, `pnpm test`, `pnpm run format:check` and
`pnpm run lint` before a commit. `pnpm test` fails when dist/ is not the build of the code. No
comment and no file of suppressions switches a rule of the lint off, only `eslint.config.ts`.
