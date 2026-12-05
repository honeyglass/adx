<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/header-dark.svg">
  <img src="brand/header.svg" alt="adx" width="520">
</picture>

**Build command-line tools that AI agents can use. You say what the tool should do. An agent writes it with adx.**

[Quickstart](#-quickstart) · [Agent DX rules](#-the-16-agent-dx-rules) · [Guide](docs/guide.md) · [Docs](#-docs) · [Roadmap](#-roadmap) · [Report an issue](https://github.com/honeyglass/adx/issues)

![Status](https://img.shields.io/badge/status-in%20development-d97706.svg)
![Version](https://img.shields.io/github/package-json/v/honeyglass/adx?label=version&color=8b5cf6)
![License](https://img.shields.io/github/license/honeyglass/adx?color=8b5cf6)
![Node](https://img.shields.io/badge/node-24+-8b5cf6.svg)
[![CI](https://github.com/honeyglass/adx/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/honeyglass/adx/actions/workflows/ci.yml)

</div>

> [!WARNING]
> adx is in development, so its API can still change. It is not on npm yet: install it from
> GitHub, pinned to one commit by its sha.

---

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/file-text-dark.svg"><img src="brand/icons/file-text.svg" width="24" height="24" alt=""></picture> What is adx?

adx is a TypeScript toolkit for command-line tools that AI agents use. After a mistake, an agent
cannot ask anyone. It reads only what the tool prints.

The agent that builds the tool writes two things for each command: its input and what it does. adx
does the rest. It checks every call before the command runs. It refuses a call with mistakes, so
the command does not run. One answer lists every mistake, each with its fix. Here is a whole tool:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const greet = read({
  does: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  does: 'greets people',
  commands: {
    greet,
  },
});

if (import.meta.main) await hello.main();
```

Now call it with two mistakes. An agent reads the answer through a pipe (`|`), which sends it to a
program. So the agent gets JSON. Nobody wrote the answers below, adx makes them:

```console
$ node hello.ts greet --nmae Ada again | jq
```

```json
{
  "ok": false,
  "kind": "fix",
  "state": "Nothing was changed.",
  "issues": [
    {
      "code": "UNKNOWN_OPTION",
      "path": "nmae",
      "message": "greet has no option --nmae (its value was Ada)",
      "hint": "Use an option the command lists",
      "command": "hello schema greet"
    },
    {
      "code": "UNEXPECTED_ARGUMENT",
      "path": "again",
      "message": "greet takes no word after its options",
      "hint": "Remove the word, or pass it as the value of an option",
      "command": "hello schema greet"
    }
  ]
}
```

<details>
<summary>A person at a terminal sees the same answer as text</summary>

```console
$ node hello.ts greet --nmae Ada again
refused (fix): Nothing was changed.

UNKNOWN_OPTION at nmae
  greet has no option --nmae (its value was Ada)
  hint  Use an option the command lists
  run   hello schema greet

UNEXPECTED_ARGUMENT at again
  greet takes no word after its options
  hint  Remove the word, or pass it as the value of an option
  run   hello schema greet
```

</details>

> [!IMPORTANT]
> **Is this like MCP?** No. MCP lets an agent reach tools through a server. A tool built with adx
> is a plain command-line program. Any agent with a shell can run it. adx has no MCP support today;
> [a study](docs/mcp-and-code-mode.md) looks at MCP and code mode.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/terminal-dark.svg"><img src="brand/icons/terminal.svg" width="24" height="24" alt=""></picture> Quickstart

```bash
# adx is in development and not on npm yet, so it and the utils it needs beside it come from
# GitHub, each pinned by the full sha of a commit; Zod comes from npm
pnpm add github:honeyglass/adx#4c363be52b9fe61ceadb7276e071b5b8e6c18e64 github:honeyglass/utils#a6c8b941393ba0831b2909a54dae0a59d40f50bf zod

# run a tool written with adx, here the guide's hello.ts
node hello.ts greet --name Ada

# piped, the same call answers one JSON document
node hello.ts greet --name Ada | jq

# a call with two mistakes is refused with both, each with its fix
node hello.ts greet --nmae Ada again
```

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/list-checks-dark.svg"><img src="brand/icons/list-checks.svg" width="24" height="24" alt=""></picture> The 16 Agent DX rules

Each rule has two parts. "Without it" says what goes wrong for an agent. "With it" says what the
tool does instead.

The seven rules marked 📄 come from Justin Poehnelt's article
[Rewrite your CLI for AI agents](https://justin.poehnelt.com/posts/rewrite-your-cli-for-ai-agents/).
The nine marked ➕ come from building tools for agents. adx builds in every rule but one. The
exception is rule 6, the agent skill: the agent that builds the tool writes it.

<table>
<tr><th align="left">Rule</th><th align="left">Without it</th><th align="left">With it</th></tr>
<tr><td colspan="3"><h3>The agent reads and writes the tool's language</h3></td></tr>
<tr><td>1. 📄 <b>Raw JSON input</b></td><td>The agent must split its data across many options, such as <code>--name</code>. A list or a nested object fits no option.</td><td>The tool takes the whole input of a command as one JSON object.</td></tr>
<tr><td>3. 📄 <b>JSON when piped</b></td><td>The agent must parse text written for people. A changed line layout or a color code breaks the parsing.</td><td>At a terminal, the tool prints text. When a program reads the output, the tool prints one JSON document.</td></tr>
<tr><td>10. ➕ <b>Exit codes 0, 1, 2</b></td><td>The agent cannot tell a wrong input from a crashed tool. So it repeats a call that hit a bug, or gives up after a typo.</td><td>Each call ends with a number, the exit code. 0 means success, 1 a refusal the agent can act on, 2 a broken tool.</td></tr>
<tr><td>16. 📄 <b>Context discipline</b></td><td>A list of 2,000 items with every field fills the agent's context. The context is the text an agent can hold at once. The agent then loses track of its task.</td><td>A large answer comes as a short outline. The agent then names the fields, or the one item, it wants in full.</td></tr>
<tr><td colspan="3"><h3>The agent finds its way alone</h3></td></tr>
<tr><td>2. 📄 <b>Schema at runtime</b></td><td>The agent takes its options from old docs. It calls an option that was renamed.</td><td>The tool prints its schema: every command and the exact input each one accepts.</td></tr>
<tr><td>6. 📄 <b>Agent skill</b></td><td>The agent knows each command. It does not know the order of a task, or when to stop and ask the person.</td><td>A manual for agents, the agent skill, ships with the tool. The agent that builds the tool writes it from what the person asks for. adx checks that the named file is a skill file.</td></tr>
<tr><td>13. ➕ <b>Options that list</b></td><td>The agent does not know what an option accepts, such as <code>--lang</code> in an example tool. It tries values until one works.</td><td>An option given without its value lists the values it accepts.</td></tr>
<tr><td>14. ➕ <b>Next steps</b></td><td>After a success, the agent does not know the next step. It invents a command.</td><td>Called with no arguments, the tool says where to start. Each success names the commands that can follow, and what each still needs.</td></tr>
<tr><td colspan="3"><h3>A mistake is caught and explained</h3></td></tr>
<tr><td>7. ➕ <b>Checks in layers</b></td><td>The tool stops at the first mistake. An input with three mistakes then costs three calls.</td><td>The checks run in layers: first shape, then meaning, then the costly checks. Each layer reports all its errors at once.</td></tr>
<tr><td>8. ➕ <b>Errors with a hint</b></td><td>The agent reads "invalid input" and must guess what to change.</td><td>Each error names the wrong field and what to change.</td></tr>
<tr><td>12. ➕ <b>Hints that run</b></td><td>The error says "unknown language". The agent tries names until one fits.</td><td>The error names a command that lists the fitting values. The agent can run it as written.</td></tr>
<tr><td>15. ➕ <b>Nothing passes silently</b></td><td>The tool ignores a typo such as <code>--dryrun</code>. The command then writes for real.</td><td>The tool refuses an unknown command, option, word or input field. A command group alone lists its actions. It never guesses.</td></tr>
<tr><td colspan="3"><h3>A mistake does no damage</h3></td></tr>
<tr><td>4. 📄 <b>Input hardening</b></td><td>An invented path such as <code>../.ssh/config</code> makes the tool read or write outside its folder.</td><td>Every path stays inside an allowed folder. Every id uses only allowed characters. The tool refuses anything else.</td></tr>
<tr><td>5. 📄 <b>Dry runs</b></td><td>The agent learns what a command does only by running it. By then the file is overwritten.</td><td>In a dry run, a command that writes or sends says what it would do. It does nothing.</td></tr>
<tr><td>9. ➕ <b>All or nothing</b></td><td>A command fails after it wrote two of its three files. The folder is left half changed.</td><td>A refused or failed command writes nothing.</td></tr>
<tr><td>11. ➕ <b>Plan before the file</b></td><td>The agent sees a wrongly built result only after the costly write.</td><td>Before it writes the result, the tool shows the plan: what goes where.</td></tr>
</table>

The rules and how to check a tool against them:
[honeyglass/skills, `adx/cli`](https://github.com/honeyglass/skills/blob/main/adx/cli/references/rules.md).

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/plug-dark.svg"><img src="brand/icons/plug.svg" width="24" height="24" alt=""></picture> Compatibility

- **Node 24.2 or later**, which runs `.ts` files directly.
- **TypeScript** checks the types. One line of `tsconfig.json` extends adx's base.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/puzzle-dark.svg"><img src="brand/icons/puzzle.svg" width="24" height="24" alt=""></picture> Principles

- **[The agent judges, the tool checks](docs/guide.md#1-what-adx-is)**: every call passes checks. They refuse what does not fit and say how to fix it.
- **[Nothing passes silently](docs/guide.md#1-what-adx-is)**: adx refuses what it does not know and never guesses.
- **[One answer shape](docs/guide.md#6-what-every-tool-gets)**: every tool answers the same JSON. All tools share four kinds of refusal and the exit codes 0, 1 and 2.
- **[The person decides](docs/guide.md#1-what-adx-is)**: a token comes from the person's environment. A refusal of kind `ask` stops the agent until the person answers.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/book-open-dark.svg"><img src="brand/icons/book-open.svg" width="24" height="24" alt=""></picture> Docs

- **[Guide](docs/guide.md)**
- **[Cheat sheet](docs/cheatsheet.md)**
- **[MCP and code mode, a study](docs/mcp-and-code-mode.md)**

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/users-dark.svg"><img src="brand/icons/users.svg" width="24" height="24" alt=""></picture> Used by

- **[Oriko](https://github.com/honeyglass/oriko)**: an agent fits your CV to a job posting and your
  notes. You change it in the chat and see every page in the terminal right away, before you build
  a Word file or a PDF.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/map-dark.svg"><img src="brand/icons/map.svg" width="24" height="24" alt=""></picture> Roadmap

- [x] Build the toolkit the guide describes, with its test kit.
- [ ] Publish adx on npm, so a tool installs it without a commit sha.
- [ ] Help agents build tools with adx: a skill and an `llms.txt`.
- [ ] Read a file or a web address the person names, through adx.
- [ ] Prove adx with a tool that talks to a server, and on Windows.
- [ ] Review the design: a smaller API, common names, and rules for the agent that builds a tool.
- [ ] A website for the docs.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/wrench-dark.svg"><img src="brand/icons/wrench.svg" width="24" height="24" alt=""></picture> Development

Ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says how to start and which
checks must pass. Everyone here follows the [Code of Conduct](CODE_OF_CONDUCT.md).
[SECURITY.md](SECURITY.md) says how to report a vulnerability.

## <picture><source media="(prefers-color-scheme: dark)" srcset="brand/icons/scale-dark.svg"><img src="brand/icons/scale.svg" width="24" height="24" alt=""></picture> License

adx is licensed under the [AGPL-3.0](LICENSE). This license does not cover the header and the icon
tiles in [brand/](brand/). All rights to them stay with Serkan Sipahi. The icon drawings come from
Lucide, under the license in [brand/icons/LICENSE](brand/icons/LICENSE).
