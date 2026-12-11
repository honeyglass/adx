---
description: "The idea behind adx and the 15 of the 16 Agent DX rules a tool built on it gets without your code, from JSON when piped to a test kit; the agent skill is yours."
---

# What adx is

adx is a TypeScript toolkit for command-line tools that AI agents and people can both use well. You describe each command with a Zod schema for its input and a function that does the work. adx reads the arguments, checks them, writes the answer and sets the exit code.

The name is short for Agent DX: how easy a tool is for an AI agent to use. An agent is a program, often a language model, that runs your tool to do a task. It cannot ask a colleague what an option means. It reads what the tool answers.

The idea: the agent judges, and the tool checks. An agent can be wrong without noticing. So every call passes checks that refuse what does not fit and say how to fix it. A rule that stands only in the agent's prompt can be skipped. A rule in the tool cannot.

What a tool built on adx does, without code from you:

- **JSON when piped, text at a terminal.** `hello greet --name Ada | jq` gets one JSON document. The same call at a terminal prints readable lines.
- **Every mistake at once, each with its fix.** All mistakes of a call come back in one answer. Each names its field, its fix and, where one helps, a command to run.
- **Nothing passes silently.** An unknown command, option, word or input field is refused. adx never guesses.
- **Options that list their values.** `--lang` given without a value answers the languages the tool knows.
- **A schema at run time.** `hello schema greet` prints the exact input the command accepts. `hello schema` prints every code and what each action of a refusal asks for.
- **Dry runs.** Every command that changes something takes `--dry-run`. It runs the same checks, answers what would happen and changes nothing.
- **Files written whole.** A command writes all of its files or none. A file that exists is replaced only with `--replace`, unless the tool builds it again from its data, and a dry run shows what the replacement changes.
- **Next steps.** The tool alone says where to start. A success names the commands that can follow, ready to run.
- **Short answers by default.** A long list answers an outline. The caller names the fields it wants, or asks for the next page.
- **One answer shape.** Every adx tool answers the same JSON, with the same four actions of a refusal and the exit codes 0, 1 and 2. An agent learns it once.
- **The person decides.** A token comes from the person's environment, never from a call. A refusal with action `ask` stops the agent until the person answers.
- **Typos that do not compile.** Every place you name a field, such as `values: { lang: ... }`, is checked by the TypeScript compiler. `values: { lnag: ... }` is an error in your editor.
- **A test kit.** One call in `node --test` probes every command for all of the above.

These points are 15 of the 16 Agent DX rules. The sixteenth is a manual for agents, the agent skill. It is yours to write: adx only checks that a skill file you name is one.

The list holds as long as your files go through `files` and your requests through a remote, the two ways adx gives you. A handler that calls `node:fs` or `fetch` itself is outside it. The test kit runs every dry run in a scratch directory against a mock server, and fails when either was touched.

Usual CLI frameworks, such as commander, yargs, oclif or cobra, parse arguments for a person who reads an error and tries again. What an agent needs on top is left to you, in every tool. oriko, a CV tool, has it written by hand: about 1,450 lines (about 950 without blank and comment lines), and about 600 lines of tests for them.

Here is one call with two mistakes, `hello greet --nmae Ada again`. A usual framework stops at the first, as prose on stderr:

```text
error: unknown option '--nmae'
```

The agent learns one mistake of two, and no fix. adx answers both in one refusal with action `fix`, and says what the call left. Each issue names its place, its fix and a command that helps:

```json
{
  "code": "UNKNOWN_OPTION",
  "path": "nmae",
  "message": "greet has no option --nmae (its value was Ada)",
  "hint": "Use an option the command lists",
  "command": "hello schema greet"
}
```
