# Contributing

Ideas and pull requests are welcome. Before you change how adx behaves,
[open an issue](https://github.com/honeyglass/adx/issues/new) so we can talk it through first.
Everyone here follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Prerequisites

- **Node 24.2** or later.
- **pnpm**, in the version `packageManager` in [package.json](package.json) pins.

```sh
pnpm install --frozen-lockfile
```

## How the repository is laid out

adx is in development and not on npm yet. The repository holds:

- The toolkit, one directory per feature at the root, as [tsconfig.json](tsconfig.json) names
  them, and [dist/](dist/), its build, checked in so a tool installs adx from GitHub without a
  build step.
- [tests/](tests/): the api, internals and e2e tests.

- [docs/](docs/): the user guide in English and German and the German cheat sheet.
- [design/](design/): the sketches of the code-mode study.
- [proto/](proto/): type-only examples, which compile against [dist/](dist/); every `ts` block of
  the guide stands in one of its files and compiles there.

A change to the API changes the toolkit with its tests first, then both guides, the cheat sheet
and the examples in [proto/](proto/), so they never disagree. The reason of a change stands in
its commit message.

## Before you open a pull request

Make sure these pass:

```sh
pnpm run build
pnpm run typecheck
pnpm test
pnpm run format:check
```

Commit [dist/](dist/) as the build leaves it: CI fails when it differs from the build of the toolkit.

Write each commit message as a [Conventional Commit](https://www.conventionalcommits.org), such as
`docs(guide): show a refusal at the terminal`. The description of a pull request is its commit
message, so it says what changes and why.

## License

By contributing, you agree that your contribution is licensed under the [AGPL-3.0](LICENSE), the
license of adx. The files in [brand/](brand/) are the project's identity and stay outside that
license.
