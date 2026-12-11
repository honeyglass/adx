---
description: "Run another program, such as LibreOffice, from a tool: declare its paths, timeout and codes, hand it files in a fresh directory, and read its file back."
example: "proto/examples/program.ts"
task: "Build a tool docs that turns a Word file of its root here, the working directory, into a PDF by running LibreOffice, with its paths, a timeout and codes."
---

# Running a program

Some work is another program's: a PDF is set by LibreOffice, not by your tool. A tool that starts a program itself needs a temporary directory, a timeout, a cleanup and a way to test without the program. adx takes all four. You declare the program once, as you declare a remote, and run it where you need its file.

The example is `docs`, a tool with one command that writes the PDF of a Word file. The whole tool is `proto/examples/program.ts` in adx's repository; save it as `docs.ts`, and `docs` below stands for `node docs.ts`:

```ts
import { z } from 'zod';
import { code, cwd, effect, inFile, outFile, program, root, runDir, tool } from '@honeyglass/adx';

const LIMIT = 20_000_000; // no document of ours is larger than 20 MB

const here = root('here', cwd, { description: 'holds the documents' });
export const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the fonts the tool ships',
  readOnly: true,
});

const notInstalled = code(
  'NOT_INSTALLED',
  'ask',
  'Ask the person to install LibreOffice, then call again',
);
const conversionFailed = code(
  'CONVERSION_FAILED',
  'ask',
  'Tell the person what LibreOffice answered',
);
const tooSlow = code('CONVERSION_TOO_SLOW', 'retry', 'Call again: a first run takes longest');

export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: LIMIT,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});

// fontconfig reads each directory from the directory of the run.
const FONTS = `<?xml version="1.0"?>
<fontconfig>
  <dir prefix="cwd">fonts</dir>
  <dir prefix="cwd">office</dir>
  <cachedir prefix="cwd">cache</cachedir>
</fontconfig>
`;

export const pdf = effect({
  description: 'writes the PDF of a Word file',
  input: z.object({
    docx: inFile(here, { label: 'Word file' }),
    out: outFile(here, { label: 'PDF' }),
  }),
  example: { docx: 'cv.docx', out: 'cv.pdf' },
  plan: async ({ docx, out }, { files }) => {
    const converted = await soffice.run({
      at: 'docx',
      args: [
        '--headless',
        '--convert-to',
        'pdf',
        'cv.docx',
        ['-env:UserInstallation=file://', runDir('profile')],
      ],
      inputs: {
        'cv.docx': await docx.bytes(LIMIT),
        'fonts.conf': new TextEncoder().encode(FONTS),
        fonts: assets.dir('fonts'),
        office: soffice.dir('../Resources/fonts'),
      },
      output: 'cv.pdf',
      env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
    });
    return files.write(out, converted);
  },
});

export const docs = tool({
  name: 'docs',
  version: '0.1.0',
  description: 'converts documents',
  roots: [here, assets],
  programs: [soffice],
  commands: { pdf },
});

if (import.meta.main) await docs.main();
```

```console
$ docs schema | jq -c '.result.programs[0] | {program, label, timeout}'
{"program":"soffice","label":"LibreOffice","timeout":120000}
```

First the program, beside a root for the fonts the tool ships:

```ts
export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: LIMIT,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});
```

Every part is required.

- `'soffice'` is the key: `schema` and a message to you name the program by it. `label` is the word in a sentence to the caller, such as "LibreOffice ended with exit code 1".
- `paths` are the places adx looks at, in order. Each is absolute. The first that is a file the system can run is the program. adx looks nowhere else, not in `PATH`, so a file named `soffice` in a directory the caller controls is never run.
- `timeout` is the longest run, in milliseconds. After it adx stops the program with every child in its process group, and the run ends then, whatever a child does. `bytes` is the largest file adx reads back.
- `codes` holds `missing`, `failed` and `timeout`, three codes of yours, made with `code()`. adx raises `missing` when the program lies at none of its paths, `failed` when it ends with an error, leaves no file or leaves a larger one than `bytes`, and `timeout` when adx stops it. You write the action and the hint; adx writes the message.

```ts
const notInstalled = code(
  'NOT_INSTALLED',
  'ask',
  'Ask the person to install LibreOffice, then call again',
);
```

The tool lists the program, as it lists its roots:

```ts
export const docs = tool({
  name: 'docs',
  version: '0.1.0',
  description: 'converts documents',
  roots: [here, assets],
  programs: [soffice],
  commands: { pdf },
});
```

A run of a program the tool does not list is a `DECLARATION` bug. `docs schema` shows each program with its paths and its limits.

**The run.** `run` answers the bytes of one file the program left:

```ts
const converted = await soffice.run({
  at: 'docx',
  args: [
    '--headless',
    '--convert-to',
    'pdf',
    'cv.docx',
    ['-env:UserInstallation=file://', runDir('profile')],
  ],
  inputs: {
    'cv.docx': await docx.bytes(LIMIT),
    'fonts.conf': new TextEncoder().encode(FONTS),
    fonts: assets.dir('fonts'),
    office: soffice.dir('../Resources/fonts'),
  },
  output: 'cv.pdf',
  env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
});
return files.write(out, converted);
```

adx makes a fresh directory, writes `inputs` into it, starts the program there, reads `output` back and removes the directory. Every part is required, so a run without files reads `inputs: {}` and a closed environment `env: {}`.

- `at` is the field of the call the run belongs to. Every refusal of the run stands there. It is a top field of the command, else `DECLARATION`.
- `inputs` holds what the program finds in its directory, by its place there. Bytes are written. A directory is linked in, not copied: `assets.dir('fonts')` is a directory of a root, `soffice.dir('../Resources/fonts')` a directory beside the program, relative to the directory its file really lies in.
- `output` is the one file adx reads back, up to `bytes`. It must be a regular file inside the directory. A link there counts as no file.
- `env` holds the only variables the program gets. It sees no variable of the person, not even `PATH`: a program that needs one gets it here, as fixed text.
- `args` are the arguments. Each is a text, or a list of parts that adx joins.

**The directory of a run.** A handler gets no path, as everywhere in adx. Most programs need none: they run in the directory, and `cv.docx` is a relative name. LibreOffice is the exception: it takes the directory of its profile only as an absolute address. So adx writes the directory into the argument itself. `runDir('profile')` stands for the place `profile` inside the directory of the run, and `runDir()` for the directory. The value holds nothing you can read: it is an empty frozen object, and adx builds the path only when it starts the program. The path reads the same as plain text, inside a URL and inside an XML text, since adx makes the directory only at a path of letters, digits, `.`, `_`, `~`, `-` and `/`. So `'file://'` in front of it is a valid address, with nothing to escape. A temp directory with any other character in its path refuses the run with `SYSTEM_REFUSED`, action `ask`, and names `TMPDIR`.

A value of `env` takes the same parts. Pass a place as a part, never as text: `FONTCONFIG_PATH: [runDir()]`, not `FONTCONFIG_PATH: '.'`. adx strikes every text of `env` out of a message, as it strikes a token, and a text as short as `.` would strike every dot of what the program said.

A place is a relative path of names. `output`, each key of `inputs` and each `runDir(...)` pass the same check: no `.` or `..`, no empty part, not absolute, no NUL. A literal that fails it does not compile. A text built at run time is refused where adx builds its path, as a `DECLARATION` bug. No key of `inputs` lies below another, such as `a` and `a/b`: adx checks the keys together before it writes one, so the order changes nothing. The cases that must not compile stand in `proto/examples/program.types.ts`:

```ts
// @ts-expect-error a place inside the directory of a run has no way up
runDir('../profile');
```

**What a run may link in.** A directory of a root that only reads, or a directory beside the program. A directory of a root that takes writes does not compile in `inputs`, so a run cannot change your tool's data past adx:

```ts
// @ts-expect-error a run links in no directory of a root that takes writes
void soffice.run({ at: 'docx', args: [], inputs: { f: home.dir('x') }, output: 'cv.pdf', env: {} });
```

This is no lock. adx cannot shut a program in: a program can write through a link, and anywhere else the user may write. `run` is for a program that leaves nothing behind outside its directory. That is why it starts on a dry run too, here in `plan`, so the dry run answers the bytes the real run writes.

**When a run fails.** adx builds the message from fixed parts, then quotes what the program wrote: its stderr first, its last 20 lines, at most 2,000 characters. A path of the directory of the run reads as its file name there. When LibreOffice fails on `cv.docx`, `docs pdf --docx cv.docx --out cv.pdf` answers this `action` and first issue:

```text
"ask"
{
  "code": "CONVERSION_FAILED",
  "path": "docx",
  "message": "LibreOffice ended with exit code 1 after 0.4 seconds and said 'Error: source file could not be loaded'",
  "hint": "Tell the person what LibreOffice answered"
}
```

| What happened | Code | The message |
| --- | --- | --- |
| The program lies at none of its paths | `missing` | `LibreOffice is not installed: no program lies at /Applications/…/soffice, /usr/bin/soffice` |
| It ended with an error | `failed` | `LibreOffice ended with exit code 1 after 0.4 seconds and said '…'` |
| A signal ended it | `failed` | `LibreOffice was ended by SIGSEGV after 0.4 seconds and said '…'` |
| It left no file `output` | `failed` | `LibreOffice ended with exit code 0 after 3.2 seconds and left no file cv.pdf and said nothing` |
| It left a larger file than `bytes` | `failed` | `… and left a file cv.pdf of more than 20000000 bytes and said nothing` |
| The system did not start it | `failed` | `LibreOffice did not start: spawn failed with EACCES` |
| It ran longer than `timeout` | `timeout` | `LibreOffice did not end within 120000 milliseconds and was stopped and said '…'` |

A step of adx that the system refuses, such as a file of `inputs` on a full disk, is `SYSTEM_REFUSED` at the field. The program is looked for at each run, not when the tool starts. A tool whose program is missing still runs every other command.

**The directory goes on every way out.** adx removes it after the run, after a failed run, after a timeout and after an error in between, whatever modes the program gave the directories in it. While a run is live, adx listens for an interrupt (SIGINT, SIGTERM, SIGHUP): it ends the program and removes the directory. adx's listener runs before every listener of your tool, also one your tool adds or puts first during a run. A tool with no listener of its own for that signal gets the signal again, so it ends as it would without adx. A tool that listens for it hears it once and goes on, and its next run is watched like the first. [Known limits](../limits.md) names what a hard kill leaves.
