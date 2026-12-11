---
description: "Build a checker that reads the files of a directory and lists its findings: a root from a marker file, a directory the caller names, one finding in full."
example: "proto/lintkit.ts"
task: "Build a tool lintkit whose root module is the nearest folder up that holds a Go module file, and whose command check lists findings in a folder it names."
---

# A checker over a codebase

`lintkit` checks the Go files of a directory against house rules. It only reads, and its answer grows with the code: 47 findings in one package is normal. Two new parts:

- **A root from a marker**: `marker('go.mod')` is the nearest directory at or above the working directory that holds a `go.mod`. It follows the working directory, so it has no variable and no option.
- **Path schemas**: `dir(root, { label })` is a Zod schema for a directory inside a root. The caller writes a path, and `run` gets a `Dir`. `label` is the word for the directory in a message, as for `inFile`. `walk` names every entry below it whose name ends in the suffix, in sorted order: it enters each directory and names everything else, a link or a special file too, and enters no link. Reading an entry that is no regular file is refused with `NOT_A_FILE` at the field of the directory, its message naming the entry by its path, and a system error of a directory below stands there too, and `text` stops at the limit you give.

Here `lintkit` lists the findings of a directory, a page at a time, and shows one finding in full; its rules come from `proto/rules.ts`, your own module. The whole tool is `proto/lintkit.ts` in adx's repository; save it as `lintkit.ts` beside your `rules.ts`, and `lintkit` below stands for `node lintkit.ts`, called inside a Go module:

```ts
import { z } from 'zod';
import {
  code,
  detailOf,
  dir,
  id,
  list,
  marker,
  multiline,
  paged,
  read,
  root,
  step,
  tool,
} from '@honeyglass/adx';
import type { Dir } from '@honeyglass/adx';
import { lint, RULES } from './rules.ts';

const gomod = root('module', marker('go.mod'), { description: 'holds the Go module to check' });

const Finding = z.object({
  id: id().describe('a stable id for the same rule, file and line'),
  rule: z.string().describe('the rule that fired'),
  file: z.string().describe('the file, relative to the module'),
  line: z.number().describe('the line'),
  message: z.string().describe('what is wrong and how to fix it'),
  source: multiline().describe('the lines around the finding'),
});

const SOURCE_BYTES = 1_048_576; // no Go file of ours is larger than 1 MiB

async function findAll(directory: Dir, only: readonly string[]) {
  const all: z.output<typeof Finding>[] = [];
  for await (const file of directory.walk('.go')) {
    const text = await file.text(SOURCE_BYTES);
    all.push(...lint(file.path, text, only));
  }
  return all;
}

const noRule = code('NO_RULE', 'fix', 'Name a rule, or leave --strict out');
const noFinding = code('FINDING_NOT_FOUND', 'fix', 'Run the check again and use an id it lists');

const findings = list({
  description: 'checks the Go files of a directory',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }).describe('the directory to check'),
    rule: z.array(z.enum(RULES)).default([]).describe('a rule; may repeat'),
    strict: z.boolean().default(false).describe('refuse a check of all rules'),
  }),
  example: { dir: '.' },
  item: Finding,
  key: 'id',
  fields: ['rule', 'file', 'line'],
  check: ({ rule, strict }) => (strict && rule.length === 0 ? [noRule.at('rule')] : []),
  run: async ({ dir, rule }, { page }) => paged(await findAll(dir, rule), page),
  next: result => (result.items.length > 0 ? [step('fix the findings, then check again')] : []),
});

const finding = read({
  description: 'shows one finding in full',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }).describe('the directory that was checked'),
    id: id().describe('an id the check answered'),
  }),
  example: { dir: '.', id: 'f-fa099b' },
  values: { id: detailOf(findings) },
  run: async ({ dir, id }, { refuse }) => {
    const all = await findAll(dir, []);
    return all.find(f => f.id === id) ?? refuse(noFinding.at('id'));
  },
});

export const lintkit = tool({
  name: 'lintkit',
  version: '0.4.0',
  description: 'checks Go files against house rules',
  roots: [gomod],
  commands: { check: findings, finding },
});

if (import.meta.main) await lintkit.main();

export { findAll, Finding, gomod, noRule };
```

```console
$ lintkit check --dir internal/billing --rule ctx-first | jq -c '.result.total'
16
```

The root of the module:

```ts
const gomod = root('module', marker('go.mod'), { description: 'holds the Go module to check' });
```

`Finding` is the Zod schema of one finding. Its fields are `id`, `rule`, `file`, `line`, `message` and `source`, the lines around the finding. One function reads the files and collects the findings:

```ts
const SOURCE_BYTES = 1_048_576; // no Go file of ours is larger than 1 MiB

async function findAll(directory: Dir, only: readonly string[]) {
  const all: z.output<typeof Finding>[] = [];
  for await (const file of directory.walk('.go')) {
    const text = await file.text(SOURCE_BYTES);
    all.push(...lint(file.path, text, only));
  }
  return all;
}
```

`lint` and `RULES` come from `rules.ts`, your own module. `RULES` is the list of rule names, `as const`, and `lint` builds each finding, with an id hashed from rule, file and line. A file that is too large, or an entry that is no regular file, such as a link, makes `file.text` throw adx's own refusal, which already names the file. A `--dir` that leaves the module, or that is no directory reached through directories, is refused before `run`. You do not catch either.

The list, with a rule across two fields in `check` and a step of its own in `next`:

```ts
const noRule = code('NO_RULE', 'fix', 'Name a rule, or leave --strict out');
const noFinding = code('FINDING_NOT_FOUND', 'fix', 'Run the check again and use an id it lists');
```

```ts
const findings = list({
  description: 'checks the Go files of a directory',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }).describe('the directory to check'),
    rule: z.array(z.enum(RULES)).default([]).describe('a rule; may repeat'),
    strict: z.boolean().default(false).describe('refuse a check of all rules'),
  }),
  example: { dir: '.' },
  item: Finding,
  key: 'id',
  fields: ['rule', 'file', 'line'],
  check: ({ rule, strict }) => (strict && rule.length === 0 ? [noRule.at('rule')] : []),
  run: async ({ dir, rule }, { page }) => paged(await findAll(dir, rule), page),
  next: result => (result.items.length > 0 ? [step('fix the findings, then check again')] : []),
});
```

A list's own steps come after the ones adx derives: the following page and the detail command. With no finding, nothing follows, so the list names no step of its own.

The command `finding` shows one finding in full, as `language` does in `hello`. Its `id` takes a key of the check:

```ts
values: { id: detailOf(findings) },
```

The tool lists both. The constant of the list is `findings`, and its word is `check`:

```ts
export const lintkit = tool({
  name: 'lintkit',
  version: '0.4.0',
  description: 'checks Go files against house rules',
  roots: [gomod],
  commands: { check: findings, finding },
});
```

**Checking one package.** In the module's directory:

```sh
$ cd ~/src/shop
```

The outline keeps 47 findings to a few fields each:

```console
$ lintkit check --dir ./internal/billing | jq -c '.result.items[0], .result.total'
{"id":"f-fa099b","rule":"error-wrap","file":"internal/billing/invoice.go","line":41}
47
$ lintkit check --dir ./internal/billing | jq -r '.next[] | .command // .description'
lintkit finding --dir internal/billing
fix the findings, then check again
```

All 47 fit the default page of 50, so there is no step to a following page. The step to the detail command still needs the id, and it carries `--dir`, because `finding` has a field of the same name. The directory comes back as `internal/billing`: adx cleans every path and shows it relative to the root, so `./internal/billing` and `internal/billing` are the same value everywhere.

**One finding in full**, with its source lines:

```console
$ lintkit finding --dir internal/billing --id f-fa099b | jq -r '.result.source'
39	if err != nil {
40		log.Print(err)
41		return fmt.Errorf("charge failed: %v", err)
```

**Paths outside the module** are refused before your code runs:

```console
$ lintkit check --dir ../secrets/key.go | jq -c '.issues[0] | {code, path}'
{"code":"PATH_OUTSIDE","path":"dir"}
```

From a directory with no `go.mod` above it, every call is refused with `ROOT_NOT_FOUND`, action `ask`.
