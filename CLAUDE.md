# adx

A TypeScript toolkit for command-line tools that AI agents drive, with the Agent DX rules built in.
It is being built from its design: the repository holds its guide, its design notes, type-only
examples, and the code with its tests.

## Directories

- docs/: the user guide (`guide.md`, and `guide.de.md`, its German translation), the cheat sheet
  (`cheatsheet.md`, and `cheatsheet.de.md`, its German translation), and `mcp-and-code-mode.md`,
  the study of MCP and code mode.
- design/: `code-mode/`, the sketches of the code-mode study.
- proto/: the type-only examples. `@honeyglass/adx` resolves to dist/, the build, through the
  exports of package.json, and the example files use it as an author would.
- tsconfig.json: names the code at the root; `pnpm run build` builds it, with each file it
  imports, into dist/, which is checked in, so a tool installs adx from GitHub with no build step.
- tests/: `api/` checks the import rules of the code and that dist/ is its build; in the typecheck,
  every file of `proto/` compiles against dist/;
  `e2e/` runs the proto tools as programs against dist/; `fixtures/` holds the tools the api
  test of `conformance` probes.
- mocks/: the fakes of the tests, each `<name>.mock.ts`: `server.mock.ts`, a server on 127.0.0.1
  for a tool with a remote. The tests typecheck it; the build leaves it out of dist/.
- tsconfig.base.json: the base a tool extends as `@honeyglass/adx/tsconfig.json`.

## Changing the API

- A change starts in the code with its tests, then `guide.md`, `guide.de.md`, `cheatsheet.md`,
  `cheatsheet.de.md` and the examples in `proto/`, in the same change.
- The reason of a change stands in its commit message.
- Every `ts` block of the guide and of the cheat sheet stands line for line in a file of `proto/`.
  A case that must not compile stands behind `@ts-expect-error`, in a file `<name>.types.ts`
  beside the file it checks: the typecheck reads it, and nothing runs it.
- `guide.de.md` says what `guide.md` says, and `cheatsheet.de.md` what `cheatsheet.md` says, each
  with the same code blocks.
- The 16 Agent DX rules are defined in honeyglass/skills, `adx/cli/references/rules.md`; read them
  there. The README lists each in one line, with its source; a change of a rule there changes that
  line too. Copy nothing more of them here.

## Checks

Run `pnpm run build`, `pnpm run typecheck`, `pnpm test` and `pnpm run format:check` before a
commit. `pnpm test` fails when dist/ is not the build of the code.
