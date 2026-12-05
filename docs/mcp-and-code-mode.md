> [!NOTE]
> This page describes a study. adx has no MCP and no code mode today.

# One toolkit, write once for CLI, MCP and code mode

Each adx answer tells the agent its next step, at the moment the agent needs it. An agent is an AI model that runs tools by itself. This feedback is the core of adx: what went wrong, how to fix it, what comes next. Most of it comes in the error message of a refusal, a call that the tool refused. Today the feedback reaches the agent on the command line (CLI). I am studying two more ways. MCP is a standard way for an AI app to call tools. In code mode, the agent writes one script that makes many MCP tool calls.

adx is built on the [16 Agent DX rules](../README.md#-the-16-agent-dx-rules). The feedback comes from them. Most of them fit MCP too: see the [list below](#the-16-rules-over-mcp).

## The agent that builds the tool

The person says what to build and approves it. An agent builds the tool with adx. It declares each command once: a schema and a function. The schema describes the input the command accepts, here written with Zod.

```ts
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
```

Today adx makes a CLI from this declaration. MCP would be a second output. Neither is made from the other. Nothing is built twice: no second program for MCP, no second copy of the checks.

## The agent that uses the tool

A success names the commands that can follow. A refusal changes nothing. It names all mistakes at once, each with its fix. Here the agent calls `greet` with two mistakes:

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

Models follow their instructions less well as a session grows ([MTAC-IFBench](https://arxiv.org/abs/2609.14992)). I expect feedback in the answer to help more than a manual read at the start. I found no study that compares the two.

## Code mode: one script, many tool calls

The agent writes one script, and the app runs it. Each function call in the script is one MCP tool call. The model reads no answer between the calls. It reads only what the script returns, or the error when the script fails. So the feedback must be in that result or that error.

The example is a sketch: nothing of it exists, and the shape of the functions is open. The functions are typed, so a misspelled field fails before the script runs. Mistakes the types cannot catch come from the data and the state at run time. Here the agent counts the open tickets of two projects in a ticket tracker. Then it saves a friend with `hello`:

```ts
// written by the agent, run by the app; each call is one MCP tool call.
// A refused call throws a RefusalError (from @honeyglass/utils):
// the script stops, and the app passes the error's text to the model.
const report = [];
for (const project of ['checkout-web', 'old-shop']) {
  // run 1 throws: TRACKER_TOKEN is not set; run 2 throws: old-shop is archived
  const tickets = await tracker.ticket.list({ project });
  report.push({ project, open: tickets.total });
}
// run 3 throws: friends/ada.json exists
await hello.friends.add({ name: 'ada', lang: 'en' });
return report; // on success, only this report reaches the model
```

The script stops at the first refusal, so the model reads one error per run:

- Run 1, kind `ask`: the token is missing. Only the person can set it, so the model asks them.
- Run 2, kind `ask`: `old-shop` is archived, and only an admin can restore it. The model takes it out of the list, or asks the person.
- Run 3, kind `fix`: `friends/ada.json` exists. The model asks the person whether it may overwrite their data.
- Run 4 returns the report.

The text of the third error, as the model reads it:

```text
Refused (fix) at adx: the call was refused with ALREADY_EXISTS.
Next: read the issues of the answer.
Nothing was changed.
Issues:
  ALREADY_EXISTS at name: friends/ada.json exists and holds other bytes
  Hint: pass replace: true to overwrite friends/ada.json
```

Each error also says who acts next. The error stops the script, so the model cannot miss it.

Two points are open. First, the text of an adx refusal ends after "Nothing was changed." today. The issues and their hints are a field of the error, outside its text. The functions would have to write them into the text. Second, does an app turn a failed MCP tool call into an error that stops the script? The study has to read that in the apps' docs.

In adx a refusal is a `RefusalError` from `@honeyglass/utils`, with the issues of the call added. Only its text crosses MCP, not the error class. `readRefusal` from the same package reads the text back into its fields.

## How each way is used

The app the agent runs in decides the way ([Claude Code](https://code.claude.com/docs/en/best-practices), [MCP maintainers](https://github.com/modelcontextprotocol/modelcontextprotocol/discussions/2536)).

- **CLI.** The agent has a shell and runs the tool as a command. This is the only way today.
- **MCP.** The agent has no shell, the tool runs remotely, or many users share it. Many current apps, such as Claude Code, GitHub Copilot and Cursor, first show the model only tool names or short descriptions. They load a full definition when the model searches for it ([Claude Code](https://code.claude.com/docs/en/mcp)). Open: one MCP tool per command, or one guiding tool behind a flag. A guiding tool leads the agent step by step, as the CLI does.
- **Code mode.** One script of many calls, built on MCP tools ([Cloudflare](https://blog.cloudflare.com/code-mode/), [Pi](https://earendil.com/posts/you-said-no-mcp/)).

|                        | Hand-written CLI       | Hand-written MCP server | adx tool                     |
| ---------------------- | ---------------------- | ----------------------- | ---------------------------- |
| Agent with a shell     | yes                    | if the app connects it  | yes, today                   |
| Agent without a shell  | no                     | yes                     | under study                  |
| Feedback in the answer | if its builder adds it | if its builder adds it  | CLI: built in. MCP: the goal |

## The 16 rules over MCP

Each rule says what goes wrong for an agent without it, and what the tool does with it. The marks show which way would have the rule: ✅ yes, ❌ no.

### The agent reads and writes the tool's language

| Rule | Without it | With it | CLI | MCP | Code mode |
| :--- | :--- | :--- | :-: | :-: | :-: |
| 1. 📄 **Raw JSON input** | The agent must split its data across many options, such as `--name`. A list or a nested object fits no option. | The tool takes the whole input of a command as one JSON object. | ✅ | ✅ | ✅ |
| 3. 📄 **JSON when piped** | The agent must parse text written for people. A changed line layout or a color code breaks the parsing. | At a terminal, the tool prints text. When a program reads the output, the tool prints one JSON document. | ✅ | ❌ | ❌ |
| 10. ➕ **Exit codes 0, 1, 2** | The agent cannot tell a wrong input from a crashed tool. So it repeats a call that hit a bug, or gives up after a typo. | Each call ends with a number, the exit code. 0 means success, 1 a refusal the agent can act on, 2 a broken tool. | ✅ | ✅ | ✅ |
| 16. 📄 **Context discipline** | A list of 2,000 items with every field fills the agent's context. The context is the text an agent can hold at once. The agent then loses track of its task. | A large answer comes as a short outline. The agent then names the fields, or the one item, it wants in full. | ✅ | ✅ | ❌ |

### The agent finds its way alone

| Rule | Without it | With it | CLI | MCP | Code mode |
| :--- | :--- | :--- | :-: | :-: | :-: |
| 2. 📄 **Schema at runtime** | The agent takes its options from old docs. It calls an option that was renamed. | The tool prints its schema: every command and the exact input each one accepts. | ✅ | ✅ | ✅ |
| 6. 📄 **Agent skill** | The agent knows each command. It does not know the order of a task, or when to stop and ask the person. | A manual for agents, the agent skill, ships with the tool. The agent that builds the tool writes it from what the person asks for. adx checks that the named file is a skill file. | ✅ | ✅ | ✅ |
| 13. ➕ **Options that list** | The agent does not know what an option accepts, such as `--lang` in an example tool. It tries values until one works. | An option given without its value lists the values it accepts. | ✅ | ❌ | ❌ |
| 14. ➕ **Next steps** | After a success, the agent does not know the next step. It invents a command. | Called with no arguments, the tool says where to start. Each success names the commands that can follow, and what each still needs. | ✅ | ✅ | ❌ |

### A mistake is caught and explained

| Rule | Without it | With it | CLI | MCP | Code mode |
| :--- | :--- | :--- | :-: | :-: | :-: |
| 7. ➕ **Checks in layers** | The tool stops at the first mistake. An input with three mistakes then costs three calls. | The checks run in layers: first shape, then meaning, then the costly checks. Each layer reports all its errors at once. | ✅ | ✅ | ✅ |
| 8. ➕ **Errors with a hint** | The agent reads "invalid input" and must guess what to change. | Each error names the wrong field and what to change. | ✅ | ✅ | ✅ |
| 12. ➕ **Hints that run** | The error says "unknown language". The agent tries names until one fits. | The error names a command that lists the fitting values. The agent can run it as written. | ✅ | ✅ | ✅ |
| 15. ➕ **Nothing passes silently** | The tool ignores a typo such as `--dryrun`. The command then writes for real. | The tool refuses an unknown command, option, word or input field. A command group alone lists its actions. It never guesses. | ✅ | ✅ | ✅ |

### A mistake does no damage

| Rule | Without it | With it | CLI | MCP | Code mode |
| :--- | :--- | :--- | :-: | :-: | :-: |
| 4. 📄 **Input hardening** | An invented path such as `../.ssh/config` makes the tool read or write outside its folder. | Every path stays inside an allowed folder. Every id uses only allowed characters. The tool refuses anything else. | ✅ | ✅ | ✅ |
| 5. 📄 **Dry runs** | The agent learns what a command does only by running it. By then the file is overwritten. | In a dry run, a command that writes or sends says what it would do. It does nothing. | ✅ | ✅ | ✅ |
| 9. ➕ **All or nothing** | A command fails after it wrote two of its three files. The folder is left half changed. | A refused or failed command writes nothing. | ✅ | ✅ | ✅ |
| 11. ➕ **Plan before the file** | The agent sees a wrongly built result only after the costly write. | Before it writes the result, the tool shows the plan: what goes where. | ✅ | ✅ | ✅ |

Where a mark needs a reason:

- 1 over MCP: MCP itself takes the input as one JSON object.
- 3: MCP has no terminal and no pipe.
- 9 in code mode: each call writes all or nothing, but what earlier calls of the script wrote stays.
- 10 over MCP: no exit code. A refusal is marked as an error and names its kind.
- 13: there is no option without a value. With one guiding tool, 13 would come back.
- 14 in code mode: the model reads no answer between two calls.
- 16 in code mode: the script picks what reaches the model.

Code libraries and frameworks that an agent calls need the same feedback. Nothing exists there. I am only thinking about it.
