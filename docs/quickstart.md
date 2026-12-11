---
description: "Install adx from GitHub, write a first tool in one file, and run it at a terminal, piped as JSON, and with a call that has two mistakes."
example: "proto/hello.ts"
task: "Build a tool hello whose one command greet takes a name and answers a greeting."
---

# Quickstart

## Install

adx needs Node 24.2 or later, which runs `.ts` files directly.

```sh
$ mkdir hello && cd hello
$ pnpm init && pnpm pkg set type=module
$ printf 'autoInstallPeers: false\nstrictPeerDependencies: true\n' >> pnpm-workspace.yaml
$ pnpm add github:honeyglass/adx#<sha> github:honeyglass/utils#<sha> zod
$ pnpm add -D typescript @types/node
```

adx is in development and comes from GitHub until it is published to npm. Name it and `@honeyglass/utils` each by the full sha of a commit. adx needs utils and `zod` beside it. The two settings make the install stop with "missing peer @honeyglass/utils" when utils is left out, instead of fetching it from GitHub on its own.

Node strips the types and runs the file. It does not check them. The compiler does that, and it needs a `tsconfig.json`. One line is enough, because adx ships the base:

```json
{ "extends": "@honeyglass/adx/tsconfig.json" }
```

A tool imports from `@honeyglass/adx` and, in its tests, from `@honeyglass/adx/test`. The package also exports `@honeyglass/adx/node`, adx's internal adapter to Node, which its own tests use. It is not part of the API and can change without notice.

## One tool, one file

The whole tool is one file, `proto/hello.ts` in adx's repository; save it as `hello.ts`. Its one command stands in `commands`, the table of the tool's commands, and its last line runs a call:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: {
    greet: read({
      description: 'greets one person',
      input: z.object({ name: z.string().describe('who to greet') }),
      example: { name: 'Ada' },
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
    }),
  },
});

if (import.meta.main) await hello.main();
```

Beside `package.json`, these two files are the whole tool: `hello.ts` and `tsconfig.json`.

## Run it

At a terminal:

```console
$ node hello.ts greet --name Ada
greeting  Hello, Ada!
```

Piped into another program, the same call answers JSON:

```console
$ node hello.ts greet --name Ada | cat
{"ok":true,"result":{"greeting":"Hello, Ada!"}}
```

The call with two mistakes is refused with both. This is the refusal as a person sees it:

```console
$ node hello.ts greet --nmae Ada again
refused (fix): Nothing was changed.

UNKNOWN_OPTION at nmae
  greet has no option --nmae (its value was Ada)
  hint     Use an option the command lists
  command  hello schema greet

UNEXPECTED_ARGUMENT at again
  greet takes no argument after its options
  hint     Remove the argument, or pass it as the value of an option
  command  hello schema greet
$ echo $?
1
```

The tool alone tells a newcomer where to start:

```console
$ node hello.ts
hello 0.1.0: greets people

Commands:
  greet   greets one person

Next:
  hello schema   shows every command and its input
```

The rest of the docs write `hello` for `node hello.ts`. [How is a tool shipped and run?](faq.md) shows how to put it on the path.

## What just happened

1. `read` made a command that only reads, and the key `greet` in `commands` is the word that calls it. Its input is a Zod schema. `.describe()` gives each field the text that `schema` and `--help` print.
2. `run` receives the parsed input. Its type, `{ name: string }`, comes from the schema. You never write it. Write `({ nmae })` and the compiler refuses it.
3. adx made the option `--name` from the field `name`. A field without `.optional()` or `.default()` is required. The same input also goes in whole as `--input '{"name":"Ada"}'`.
4. Your function returned a value. adx wrote it: text at a terminal, one JSON document when piped. Your code never writes to stdout itself.
5. The bad call never reached your function. adx read every argument, collected every mistake, and answered them together with exit code 1.
6. `example` is a valid input, typed by the same schema. adx checks it at startup, prints it in `hello schema greet`, and the test kit uses it as a call that must succeed.
7. `import.meta.main` is true only when Node starts this file, so a test can import `hello` without running it.
