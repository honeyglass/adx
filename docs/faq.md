---
description: "Answers on type safety, printing to stdout, an effect that is no file or request, your own HTTP client, the agent skill, the layout of a tool and how it ships."
---

# FAQ

**How does the type safety work?**
Each command's types come from its Zod schema. `run`, `plan` and `check` get `z.output` of the schema: defaults filled in, paths turned into `Dir` or `File`. `example`, `step()` and `invoke()` take `z.input`: what a caller writes, so a field with a default may be left out and a path is a string. Every place that names a field takes `keyof` of that type, so a typo is a compile error. The compiler cannot see values: an `id()` field without a source, an example that fails a `.regex()`, or a route in a mock server. adx checks the first two at startup. The test kit finds the third.

**Can I print to stdout?**
No. Return a value and let adx write it. Add `text` for the terminal form. Progress and logs go to stderr, for example with `console.error`. While a call runs, adx sends every other write to stdout to stderr, a forgotten `console.log` too, so stdout holds one answer. `conformance` with the tool itself still fails it, since in the process of a test it lands in the answer.

**What if my effect is not a file or an HTTP request?**
Do it in `apply`, so a dry run skips it, and give the command a `verify` step. If it fails, throw `failed(state, cause)` with a sentence that says what the call left, such as `failed('The migration ran up to step 3.', error)`. adx sorts the error into an action as it does for every error you did not map. For files and requests adx writes that sentence for you.

**Why does `api` not use plain `fetch`?**
Because `api` does four things `fetch` does not. It checks every response against a schema. It maps a status to an action. It sends only through `act.send` in `apply`, so a dry run cannot send. And it lets the test kit mock the server. Retries run inside it, on RxJS, and each request has its timeout. Your code never sees that: `api.get` answers a promise.

**Can I use my own HTTP client or a vendor SDK?**
Yes, but adx cannot see through it. Sends then belong in `apply` with `failed`, the answers need your own Zod schema, and the test kit cannot count them on a dry run. `remote` speaks JSON over HTTP. For that case it is the shorter way.

**Does my tool need an agent skill?**
No. The tool runs and passes its tests without one. Write a skill when the agent needs to know more than steps: when to use the tool, the flow of a task, when to stop and ask the person. Name it with `skill`, and the start answer shows its name.

**Does adx need a certain directory layout?**
No. adx reads no directory name, no file name and no order of imports. A command is a value, and the table of the tool takes it from wherever it lies. A small tool is one file, as `hello`. A larger one can be cut by feature, as the [tracker](guides/remote-api.md): `bin/` for the entry, `cli/` for the tool, one directory per feature, and `core/` for what features share. A rule about which directory may import which is your own. adx neither knows nor checks it.

**How is a tool shipped and run?**
In its own repository, Node runs the `.ts` file as it is. Add `#!/usr/bin/env node` as the first line of the file that calls `main()`, `chmod +x bin/tracker.ts`, and link it onto your path, or name it under `bin` in `package.json` and run `pnpm link --global`. To publish on npm, compile to JavaScript first (`tsc` with `rewriteRelativeImportExtensions` and an `outDir`): Node does not strip types from files inside `node_modules`, so a published `.ts` file does not run. Either way the machine needs Node 24.2 or later.
