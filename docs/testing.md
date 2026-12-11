---
description: "Test every command with the test kit: conformance probes, mock servers and programs, seeded data, invoke and run, and adxcheck, the same check as a command."
example: "proto/examples/hello.test.ts"
task: "Write one test file that declares a small tool hello and checks with the test kit that it keeps the agent rules and that one call answers as expected."
---

# Testing your tool

The test kit, `@honeyglass/adx/test`, probes every command of your tool for the behavior these docs describe: several mistakes in one call, each option left empty, unknown fields, a value outside each list, dry runs that change nothing, steps that run, hints that run. You give it what only you know: seed files, mock servers and variables. It runs on `node:test`, so nothing else needs installing.

Here is a whole test file for the `hello` of the pages before, `proto/examples/hello.test.ts` in adx's repository. It imports the tool from `proto/hello2.ts`, which holds that `hello` whole, probes every command, then checks a refusal, the text a person reads and input through stdin:

```ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conformance, run } from '@honeyglass/adx/test';
import { add, hello } from '../hello2.ts';

const samples = { seed: { home: 'tests/seed' }, skillFile: 'SKILL.md' }; // the seed holds the friend ada

test('hello keeps the agent rules', t => conformance(t, hello, samples));

test('a taken name needs --replace', async () => {
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, samples);
  assert.equal(refused.issues?.[0]?.code, 'ALREADY_EXISTS');
  const options = { ...samples, replace: true };
  const replaced = await add.invoke(friend, options);
  assert.equal(replaced.result?.replaces, true);
});

test('a person at a terminal reads text', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], {
    ...samples,
    tty: true,
  });
  assert.equal(exitCode, 0);
  assert.equal(stdout, 'Hello, Ada!\n');
});

test('the input can come through stdin', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const { stdout } = await run(hello, ['greet', '--input', '-'], { ...samples, stdin });
  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');
});
```

Run it with `node --test` from the directory that holds `tests/seed` and `SKILL.md`. These are the counts of the run:

```text
ℹ tests 19
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 1
```

The todo is the probe "hints that run": no call raised `NO_FORMAL_GREETING`, `BLANK_NAME` or `NO_FRIENDS`, so their hints stay unproved.

Here is the test file for `tracker`, `proto/tracker/tests/tracker.test.ts`. It imports the tool from `cli/`, and single commands from their feature:

```ts
import { tracker } from '../cli/tracker.ts';
import { api } from '../core/tracker.ts';
import { create } from '../tickets/create.ts';
import { tickets } from '../tickets/list.ts';
```

First the mock server, a table of routes:

```ts
const ticket = {
  id: 'CW-112',
  title: 'Totals round twice',
  state: 'open',
  labels: ['bug'],
  body: '',
};
const projectPath = '/projects/checkout-web';
```

```ts
const routes = {
  'GET /user': { login: 'ada', active: true },
  'GET /stats': { open: 73, closed: 412 },
  [`GET ${projectPath}/stats`]: { open: 73, closed: 412 },
  'GET /projects': [{ name: 'checkout-web' }],
  [`GET ${projectPath}/labels`]: [{ name: 'bug' }, { name: 'payments' }],
  [`GET ${projectPath}/teams`]: [{ name: 'web' }],
  [`GET ${projectPath}/teams/web/milestones`]: [{ name: 'q3' }],
  [`GET ${projectPath}/tickets`]: { items: [ticket], total: 1 },
  [`GET ${projectPath}/tickets/CW-112`]: ticket,
  [`POST ${projectPath}/tickets`]: { ...ticket, id: 'CW-132' },
  [`PATCH ${projectPath}/tickets/CW-112`]: { ...ticket, state: 'closed' },
};
```

Then the samples and the tests. `conformance`, `mock` and `reply` are imports from `@honeyglass/adx/test`:

```ts
const samples = {
  env: { TRACKER_TOKEN: 'test-token' },
  mocks: [mock(api, routes)],
};

test('tracker keeps the agent rules', t => conformance(t, tracker, samples));

test('the program keeps them too', t => conformance(t, ['node', 'bin/tracker.ts'], samples));
```

```ts
test('a busy server is a retry', async () => {
  const busy = mock(api, {
    'GET /projects': [{ name: 'checkout-web' }],
    [`GET ${projectPath}/tickets`]: reply(503),
  });
  const options = { ...samples, mocks: [busy] };
  const answer = await tickets.invoke({ project: 'checkout-web' }, options);
  assert.equal(answer.action, 'retry');
  assert.equal(answer.issues?.[0]?.code, 'SERVER_BUSY');
  assert.equal(answer.state, 'Nothing was changed.');
});
```

A mock of a public remote names the whole URL in each route, such as `'GET https://jobs.example.com/1'`: a text answers as itself, bytes as bytes. `reply` takes the headers of its response as a third argument, so a mock can lead on: `reply(302, undefined, { location: '/2' })`. It writes each name in lower case, as the network does, so `Location` leads on too. adx checks the URL of every hop by its text; a host name is resolved only on the real network.

**A program has a mock too.** `mock(soffice, { 'cv.pdf': PDF })` names the files the program leaves, as bytes by their place in the directory of the run. adx plays the program: it makes the directory, writes `inputs`, lays the files in place of the start and reads `output` back. So a wrong `inputs`, or a mock that lacks `output`, fails in the test as it would for real. A file a mock leaves is a place like a key of `inputs`: a literal that names none does not compile, and none lies below another or below a key of `inputs`. A directory of `soffice.dir(...)` is an empty directory under a mock, since the mock stands for the whole program, which need not be installed where the test runs. The three ways a run fails are data as well: `exit(1, 'no such file')`, an import beside `reply`, plays a run that ended with that code, a whole number from 0 to 255, and wrote that to stderr; `'missing'` a program at none of its paths; `'timeout'` a run adx stopped, without waiting. The tests of `docs`, the tool of [Running a program](guides/program.md), stand in `proto/examples/program.test.ts`:

```ts
const PDF = new TextEncoder().encode('%PDF-1.7');
const samples = {
  seed: { here: 'tests/seed' }, // the seed holds cv.docx
  mocks: [mock(soffice, { 'cv.pdf': PDF })],
};
```

```ts
test('a run that fails says what the program said', async () => {
  const broken = mock(soffice, exit(1, 'Error: source file could not be loaded'));
  const options = { ...samples, mocks: [broken] };
  const answer = await pdf.invoke({ docx: 'cv.docx', out: 'cv.pdf' }, options);
  assert.equal(answer.issues?.[0]?.code, 'CONVERSION_FAILED');
  assert.equal(answer.issues?.[0]?.path, 'docx');
});
```

Under the kit a program is closed as the network is: only its mock runs. A run of a program without one is refused as a `DECLARATION` bug that names the missing mock, and a probe that meets it counts as "not probed". A mock reaches a tool the kit runs as a program too, with nothing to set up: the kit answers for it on the local port it serves its mocks at. One test may let the real program run, for a check against it: `programs` in the options of `run` names the programs that start for real.

```ts
test('the real program sets the page', async t => {
  const argv = ['pdf', '--docx', 'cv.docx', '--out', 'cv.pdf'];
  const { exitCode, stdout } = await run(docs, argv, { seed: samples.seed, programs: [soffice] });
  const missing = JSON.parse(stdout).issues?.[0]?.code === 'NOT_INSTALLED';
  if (missing) return t.skip('LibreOffice is not installed here');
  assert.equal(exitCode, 0);
});
```

Where no program lies at its paths, the tool answers its own `NOT_INSTALLED`, and the test skips with that reason, so the run counts it as skipped, never as passed.

The valid calls come from the examples of your commands, so the mock must answer them: `CW-112`, the label `bug`, the team `web` and the milestone `q3` appear in both places.

```sh
$ node --test
```

It prints one line per test, each with the time it took.

**`conformance` with a tool** runs every probe in-process, each in a fresh scratch directory. It compares the directory before and after each call, so a dry run that wrote a file fails. The mock sits behind a recorder, so the kit sees that a dry run of `ticket create` sent no `POST`. The kit also watches stdout. A forgotten debug line fails the test:

```text
✖ JSON when piped
  tracker ticket create --project checkout-web --label wrote 33 bytes to stdout beside its answer:
  labels [ { name: 'bug', description: '' }, ... ]
```

**`conformance` with a command line** runs the same probes against the real program, started as a process in a fresh scratch directory for home, temp and working directory. It reads `tracker schema` and derives every call from it. So it also catches what only the process does, such as a write to the file descriptor of stdout, which adx does not see. It serves the mocks on a local port and points `TRACKER_URL` there. No build step comes first: Node runs `bin/tracker.ts` as it is.

**Named commands.** The kit splits every command the tool names, in a `next` step or in an issue, into shell words with `unbash`. It then checks that adx knows each call: the command, every option and every value. A step without `requires` must run as it stands.

**`invoke`** runs one command without argv or stdout, and answers the same object the tool prints. It is a method of the command handle, so its input is typed: `tickets.invoke({ projekt: 'checkout-web' })` does not compile. A command runs as part of its tool, so the test file imports the tool as well. Use it for the cases that only you know, such as a busy server. Its options take the samples, and `dryRun` and `replace` for the two options of an effect. A command does not know the roots of its tool as a type, so a name in its `seed` that is no root compiles; the answer refuses it.

**A tool with a data directory** names a `seed`: one directory per root, by the root's name, with the files the tool should find there, such as `{ home: 'tests/seed/home', files: 'tests/seed/files' }`. The kit copies each into the directory of its root in the scratch directory of every probe; the seed of a marker or `cwd` root goes into the working directory the kit makes. A root without a seed starts empty. A name that is no root of the tool does not compile in the samples of a tool, except where [Known limits](limits.md) says, and is refused before a probe runs, for a command line too. A call that moves a root the kit seeded, by its variable or its option, refuses the seed as `INVALID_INPUT` at `seed.<root>`: the kit fills no directory the test names. This tool also names a `skill`, so the samples name its `SKILL.md` as `skillFile`:

```ts
const samples = { seed: { home: 'tests/seed' }, skillFile: 'SKILL.md' }; // the seed holds the friend ada

test('hello keeps the agent rules', t => conformance(t, hello, samples));

test('a taken name needs --replace', async () => {
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, samples);
  assert.equal(refused.issues?.[0]?.code, 'ALREADY_EXISTS');
  const options = { ...samples, replace: true };
  const replaced = await add.invoke(friend, options);
  assert.equal(replaced.result?.replaces, true);
});
```

**`run`** runs one whole call in the process of the test, from the arguments to the exit code. It is one more import from `@honeyglass/adx/test`. Use it for what only a whole call shows: the text a person reads, input through stdin, a group called alone, the exit code. It answers `exitCode`, `stdout` and `stderr`, the exit code and what the call wrote to stdout and to stderr:

```ts
test('a person at a terminal reads text', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], {
    ...samples,
    tty: true,
  });
  assert.equal(exitCode, 0);
  assert.equal(stdout, 'Hello, Ada!\n');
});

test('the input can come through stdin', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const { stdout } = await run(hello, ['greet', '--input', '-'], { ...samples, stdin });
  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');
});
```

- Its options take the samples and the three things a call gets from its surroundings.
- `tty` says whether stdout is a terminal. `true` answers text. The default is `false`, so JSON.
- `stdin` is the text the call reads. The default is `null`: nothing is piped in.
- `cwd` is the working directory. The default is a fresh scratch directory.
- `programs` names the declared programs that really run. Any other runs only as its mock.
- The data directory is a scratch directory with the seed of its root copied in, as in every probe.
- `run` starts no program, so many calls cost little. It does not show what only the process does. `conformance` with a command line stays the test of the real program.

Four more checks run when the tool has their subject:

- **The skill.** If the tool names a `skill`, the `SKILL.md` that `samples.skillFile` names must exist and start with a frontmatter that has `name` and `description`.
- **Stored data.** Each schema of a `stored` kind must match the fingerprint checked in for its version.
- **`--replace`.** An effect that lists `--replace` and stages no `files.write` in any probe fails, with the fix: add `replace: false`.
- **Large outputs.** A `read` that answers a long list or a large document without `output` fails. adx refuses such an answer itself as a `DECLARATION` bug, by the same limits.

The same engine runs as a command, for CI or for a tool built by someone else on adx:

```console
$ pnpm exec adxcheck report --env TRACKER_TOKEN=test-token -- node bin/tracker.ts
Raw JSON input           not probed   7 calls reached "tracker", which no mock stands for
Schema at run time       met
JSON when piped          met
Input hardening          met
Dry runs                 not probed   no recorder for "tracker": pass a mock to probe sends; 3 calls reached "tracker", which no mock stands for
Agent skill              none named
Checks in layers         not probed   no probe tells which layer refused a call
Errors with a hint       not probed   no probe judges whether a hint says what to change
All or nothing           not probed   no probe makes a write fail halfway
Exit codes 0, 1, 2       not probed   31 calls reached "tracker", which no mock stands for, so their exit codes show nothing
Plan before the file     not probed   no probe compares a plan with the file it writes
Hints that run           not probed   12 calls reached "tracker", which no mock stands for; TICKET_NOT_FOUND, STILL_OPEN, PROJECT_ARCHIVED, USER_INACTIVE were never raised; 3 calls reached "tracker", which no mock stands for
Options that list        not probed   6 calls reached "tracker", which no mock stands for
Next steps               met
Nothing passes silently  met
Context discipline       not probed   no read without an output schema answered
```

It answers one line per Agent DX rule, in the order of the README: text at a terminal, as above, and JSON when piped, as a tool of adx answers. `report` only reports and exits 0. `adxcheck run` refuses instead: any rule that is not met is a refusal with exit 1, `RULE_NOT_MET`, one issue per rule not met, its message beginning with the call that showed it. The command of the issue runs `adxcheck run` again, never the call itself, which would run the real tool. With every probed rule met, `run` answers the same lines and exits 0. `adxcheck` alone, or with `--help`, says what it takes. The kit exports the same command as `adxcheck(args, tty)`: one call in the process of the test, which answers `exitCode`, `stdout` and `stderr` as the kit's `run()` does.

- `--env NAME=value`, once per variable: the variables of the program. It sees no other variable of yours.
- `--seed ROOT=directory`, once per root: the files the directory of that root holds in every probe, as `seed` in the samples. A root the program does not have is refused before a probe runs.
- `--skill-file <path>`: the repository's `SKILL.md`, as `skillFile` in the samples. Without it, the line of a tool that names a skill reads "not probed", with "pass --skill-file". adxcheck never reads your own home.
- `--output text` or `--output json`: forces the form, as on every tool.
- `--` comes before the command line of the tool.

A variable the kit sets itself, such as `HOME`, `TMPDIR` or `ADX_MOCKS_ONLY`, cannot come through `--env`, and a seed must be a directory; both are refused before a probe runs.

A mock is a value of a test, so a command line has none. A request through an adx remote then reaches no server, and a call that makes one leaves its rule "not probed" instead of "not met".

> [!WARNING]
> The test kit closes only the requests that go through an adx remote, and the programs a tool declares. Under the kit (`run`, `invoke`, `conformance`, `adxcheck`) such a request goes only to a mock the kit started itself; every other URL is refused, the machine itself included, since a tunnel to production lies there too. A handler that calls `fetch` itself, or a program not built on adx, reaches the network with whatever token you pass it, and a handler that starts a program itself, with `node:child_process`, starts the real one.

"Not probed" is honest: the black box without a mock server cannot see whether a dry run sends, and a code no probe raised cannot prove its hint runs. Raise such codes in a test of your own, and give the tracker its mocks there. Four rules are "not probed" in every tool: no probe can tell which layer refused a call, judge the words of a hint, make a write fail halfway or hold a plan against its file. "None named" is honest too: the agent skill is yours, and adx does not count a tool without one as having met that rule.
