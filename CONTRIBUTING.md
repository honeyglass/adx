# Contributing

Ideas and pull requests are welcome. Before you change how adx behaves,
[open an issue](https://github.com/honeyglass/adx/issues/new) so we can talk it through first.
Everyone here follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Prerequisites

- **Node 24.2** or later.
- **pnpm**, in the version `packageManager` in [package.json](package.json) pins.
- **jq** 1.7 or later: `pnpm test` runs it for the calls of the docs that pipe into it.

```sh
pnpm install --frozen-lockfile
```

## How the repository is laid out

adx is in development and not on npm yet. The repository holds:

- The toolkit, one directory per feature at the root, as [tsconfig.json](tsconfig.json) names
  them, and [dist/](dist/), its build, checked in so a tool installs adx from GitHub without a
  build step.
- [tests/](tests/): the api, internals and e2e tests.
- [mocks/](mocks/): the fakes the tests use, each `<name>.mock.ts`.

- [docs/](docs/): the pages of the site, one per topic: the user guide, the cheat sheet and the
  study of MCP and code mode. [docs/.vitepress/config.ts](docs/.vitepress/config.ts) builds them
  all into the site, and its sidebar lists each of them.
  [tests/api/docs.api.spec.ts](tests/api/docs.api.spec.ts) holds the rules of a page: its
  frontmatter, the labels of its blocks, the HTML and Markdown it may hold, each `ts` block in a
  file of [proto/](proto/), and the whole example a page that teaches building opens with.
  [tests/e2e/docs.e2e.spec.ts](tests/e2e/docs.e2e.spec.ts) runs each call of a `console` block,
  a tool of [proto/](proto/) the page names or adx's own `adxcheck` over one, and fails where the
  block differs from what the program wrote, and prints that answer. It is no sandbox: a call's
  arguments reach the program, as [SECURITY.md](SECURITY.md) says.
- [design/](design/): the sketches of the code-mode study.
- [proto/](proto/): the examples, which compile against [dist/](dist/) and run in the tests; every
  `ts` block of the guide stands in one of its files and compiles there, which the test of the
  pages holds.
- [.claude/skills/adx/](.claude/skills/adx/): the skill that leads a developer's agent through
  building a tool with adx, each step on its page; the test of the pages holds every Markdown
  file it names to a page of the installed adx, or to a list only the person adds to. It is written and tested with Anthropic's plugin skill-creator, which you install
  yourself; its test prompts lie in `evals/evals.json`. Its test runs start a model that writes
  and runs code, so run them in a project outside the repository. skill-creator's scripts need
  Python 3.10 or later.

Inside the toolkit, [core/](core/) holds what two features share, [node/](node/) is the one
directory that imports Node or uses a name only Node's types declare, [tool/](tool/) and [kit/](kit/)
put the features together behind `@honeyglass/adx` and `@honeyglass/adx/test`, and [cli/](cli/)
is the program adxcheck. Each directory has an `index.ts`, its door: code outside the directory
imports it as `#<directory>`, which the "imports" line of [package.json](package.json) resolves,
and the files inside import each other by relative path. A file holds one job; a part of a job is
named `<job>.<kind>.ts`, so the files of a job sort side by side. A directory keeps its errors in
`issues.ts`, its constants in `limits.ts`, and says in its README.md what it does. The layout
test, [tests/api/layout.api.spec.ts](tests/api/layout.api.spec.ts), checks the imports, the jobs
and parts, the constants, the error codes, where each library enters and where Node is used.

A change to the API changes the toolkit with its tests first, then the guide, the cheat sheet
and the examples in [proto/](proto/), so they never disagree. The reason of a change stands in
its commit message.

## Writing the docs

A page is one file in [docs/](docs/), listed in the sidebar of
[docs/.vitepress/config.ts](docs/.vitepress/config.ts). It opens with a frontmatter. Its
`description: "<line>"`, in double quotes, is one line on what a reader finds on the page, the
line `llms.txt` shows beside the page's link. A page that teaches building also names its
example, `example: "proto/<file>.ts"`, shows that file whole as its first `ts` block with its path
in the sentence above, and takes every later `ts` block from it or from a file it names before the
block. `pnpm test` refuses any other key, names the characters a line may hold, and lists the
pages that need no example.

New pages and rewrites are written with Anthropic's skill doc-coauthoring, in a Claude Code session
that follows [CLAUDE.md](CLAUDE.md). The repository does not ship it, since its folder upstream
holds no license file. From the repository's root, keep it out of git first, then fetch its one
file at the commit the docs use, and read it:

```sh
# The docs workflow uses a skill the repository does not hold (SECURITY.md): fetched at a commit id, kept out of git
echo .claude/skills/doc-coauthoring/ >> "$(git rev-parse --git-path info/exclude)" &&
  mkdir -p .claude/skills/doc-coauthoring &&
  curl -fsSL -o .claude/skills/doc-coauthoring/SKILL.md https://raw.githubusercontent.com/anthropics/skills/00756142ab04c82a447693cf373c4e0c554d1005/skills/doc-coauthoring/SKILL.md
```

Without the skill, or without Claude, write or change the page by hand, with its line. The checks
below hold it as any other change; say in the pull request that the reader test was left out, in
which a reader given only the built `llms.txt` names the page it would open for each question.

A page that teaches building also names its task, `task: "<one sentence>"`, which a reader of the
page alone can build. In the reader test a fresh Claude gets the page and the task and answers
with one file, and [tests/utils/judge.ts](tests/utils/judge.ts) judges it: the typecheck, then
`adxcheck run` with the samples [tests/utils/fixtures.ts](tests/utils/fixtures.ts) gives the page,
where the answer must meet every rule the page's example meets (for a test file: its tests pass,
and conformance's checks ran in it, by their names). It runs a file a model wrote only on macOS,
inside `sandbox-exec` ([SECURITY.md](SECURITY.md)). From an empty folder outside the repository:

```sh
claude -p --tools "" --strict-mcp-config --setting-sources project --no-session-persistence --permission-prompts none --safe-mode --output-format stream-json --verbose "<task> Answer with the one TypeScript file alone." < <repository>/docs/<page>.md > run.jsonl
node <repository>/tests/utils/judge.ts docs/<page>.md <the page's example> run.jsonl
```

These options were measured on Claude Code 2.1.345. After an update, run the same command once
with the prompt "Reply with OK and do nothing else": the first line it writes, the init event, must
show `"tools":[]` and `"mcp_servers":[]`, and the judge refuses a transcript whose run shows either
or calls a tool. The measured init with `--safe-mode` showed no tool and no MCP server, and still
listed skills, slash commands, plugins and agents, which nothing can invoke without a tool; it
named no memory path, and the run read about 1,200 tokens fewer than one without `--safe-mode`.
The reply must be the file alone, or the file in one block fenced `ts` or `typescript`; the judge
refuses any other form as the reply's fault.

The judge exits 0 when the answer passes, 1 when it was judged and fails, and 2 when it was not
judged. It judges an answer only when the page's own example passes in the same sandbox, which has
no network: a page whose example talks to the kit's server on 127.0.0.1 cannot be judged there.
Today that is `docs/guides/program.md`, so 15 of the 16 pages that teach building can be.

## Before you open a pull request

Make sure these pass:

```sh
pnpm run build
pnpm run typecheck
pnpm test
pnpm run format:check
pnpm run docs:build
```

Commit [dist/](dist/) as the build leaves it: CI fails when it differs from the build of the toolkit.

Write each commit message as a [Conventional Commit](https://www.conventionalcommits.org), such as
`docs(guide): show a refusal at the terminal`. The description of a pull request is its commit
message, so it says what changes and why.

## License

By contributing, you agree that your contribution is licensed under the [AGPL-3.0](LICENSE), the
license of adx. The files in [brand/](brand/) are the project's identity and stay outside that
license.
