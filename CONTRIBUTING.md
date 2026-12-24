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
  frontmatter, the labels of its blocks, and the HTML and Markdown it may hold.
- [design/](design/): the sketches of the code-mode study.
- [proto/](proto/): the examples, which compile against [dist/](dist/) and run in the tests; every
  `ts` block of the guide stands in one of its files and compiles there.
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
line `llms.txt` shows beside the page's link. `pnpm test` refuses any other key and names the
characters a line may hold.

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

Leave out the skill's stage 3, the test with a reader: a person judges whether a page is clear.
Without the skill, or without Claude, write or change the page by hand, with its line. The checks
below hold it as any other change.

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
