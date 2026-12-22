> [!NOTE]
> This page describes a study. adx has no MCP and no code mode today.

# One toolkit, write once for CLI, MCP and code mode

Each adx answer tells the agent its next step, at the moment the agent needs it. This feedback is the core of adx: what went wrong, how to fix it, what comes next. Most of it comes in the error message of a refusal, a call that the tool refused. Today the feedback reaches the agent on the command line (CLI). I am studying two more ways: MCP, and code mode, where the agent writes one script that makes many MCP tool calls.

adx is built on the [16 Agent DX rules](../README.md#-the-16-agent-dx-rules). The feedback comes from them. Most of them fit MCP too: see the [list below](#the-16-rules-over-mcp).

## The agent that builds the tool

The person says what to build and approves it. An agent builds the tool with adx. It declares each command once: a Zod schema of its input, one of its answer, and a function.

```ts
const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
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
  "code": "REFUSED",
  "action": "fix",
  "state": "Nothing was changed.",
  "result": null,
  "issues": [
    {
      "code": "UNKNOWN_OPTION",
      "path": "nmae",
      "message": "greet has no option --nmae (its value was Ada)",
      "hint": "Use an option the command lists",
      "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
    },
    {
      "code": "UNEXPECTED_ARGUMENT",
      "path": "again",
      "message": "greet takes no argument after its options",
      "hint": "Remove the argument, or pass it as the value of an option",
      "next": [{ "description": "shows what greet takes", "command": "hello schema greet" }]
    }
  ],
  "next": []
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

- Run 1, action `ask`: the token is missing. Only the person can set it, so the model asks them.
- Run 2, action `ask`: `old-shop` is archived, and only an admin can restore it. The model takes it out of the list, or asks the person.
- Run 3, action `fix`: `friends/ada.json` exists. The model asks the person whether it may replace their data.
- Run 4 returns the report.

The text of the third error, as the model reads it:

```text
Refused (fix) at adx: the call was refused with ALREADY_EXISTS.
Next: read the issues of the answer.
Nothing was changed.
Issues:
  ALREADY_EXISTS at name: friends/ada.json exists and holds other bytes
  Hint: pass replace: true to replace friends/ada.json
```

Each error also says who acts next. The error stops the script, so the model cannot miss it.

Two things follow for adx. First, the issues have to stand in the text. The text form of an adx refusal prints each issue with its hint, its values and its steps. Which text an MCP result carries in `content` is still open. Second, the app decides whether a failed MCP tool call stops the script. Cloudflare's code mode turns it into an error the script can catch, and the docs of Claude Code do not say. So a refusal must read both ways: as an error whose text stands alone, and as a value that says `ok: false` and names its action.

In adx a refusal is a `RefusalError` from `@honeyglass/utils`, with the issues of the call added. Only its text crosses MCP, not the error class. `readRefusal` from the same package reads the text back into its fields.

## How each way is used

The app the agent runs in decides the way ([Claude Code](https://code.claude.com/docs/en/best-practices), [MCP maintainers](https://github.com/modelcontextprotocol/modelcontextprotocol/discussions/2536)).

- **CLI.** The agent has a shell and runs the tool as a command. This is the only way today.
- **MCP.** The agent has no shell, the tool runs remotely, or many users share it. Many current apps, such as Claude Code, GitHub Copilot and Cursor, first show the model only tool names or short descriptions. They load a full definition when the model searches for it ([Claude Code](https://code.claude.com/docs/en/mcp)). Each command would be one MCP tool. These apps load a definition on demand, so a tool costs only its name at the start.
- **Code mode.** One script of many calls, built on MCP tools ([Cloudflare](https://blog.cloudflare.com/code-mode/), [Pi](https://earendil.com/posts/you-said-no-mcp/)).

|                        | Hand-written CLI       | Hand-written MCP server | adx tool                     |
| ---------------------- | ---------------------- | ----------------------- | ---------------------------- |
| Agent with a shell     | yes                    | if the app connects it  | yes, today                   |
| Agent without a shell  | no                     | yes                     | under study                  |
| Feedback in the answer | if its builder adds it | if its builder adds it  | CLI: built in. MCP: the goal |

## The 16 rules over MCP

The [README](../README.md#-the-16-agent-dx-rules) says what each rule does. The marks show which way would have the rule: ✅ yes, ❌ no.

<table>
<tr><th align="left">Rule</th><th align="center">CLI</th><th align="center">MCP</th><th align="center">Code mode</th></tr>
<tr><td colspan="4"><h3>The agent reads and writes the tool's language</h3></td></tr>
<tr><td>1. 📄 <b>Raw JSON input</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>3. 📄 <b>JSON when piped</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">❌</td></tr>
<tr><td>10. ➕ <b>Exit codes 0, 1, 2</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>16. 📄 <b>Context discipline</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td colspan="4"><h3>The agent finds its way alone</h3></td></tr>
<tr><td>2. 📄 <b>Schema at runtime</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>6. 📄 <b>Agent skill</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>13. ➕ <b>Options that list</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">❌</td></tr>
<tr><td>14. ➕ <b>Next steps</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">❌</td></tr>
<tr><td colspan="4"><h3>A mistake is caught and explained</h3></td></tr>
<tr><td>7. ➕ <b>Checks in layers</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>8. ➕ <b>Errors with a hint</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>12. ➕ <b>Hints that run</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>15. ➕ <b>Nothing passes silently</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td colspan="4"><h3>A mistake does no damage</h3></td></tr>
<tr><td>4. 📄 <b>Input hardening</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>5. 📄 <b>Dry runs</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>9. ➕ <b>All or nothing</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
<tr><td>11. ➕ <b>Plan before the file</b></td><td align="center">✅</td><td align="center">✅</td><td align="center">✅</td></tr>
</table>

The names of the rules come from the CLI. Where a name does not fit MCP, the list below says what the rule becomes there.

Where a mark needs a reason:

- 1 over MCP: MCP itself takes the input as one JSON object.
- 3 over MCP: no terminal and no pipe, but two forms side by side: the answer as structured content, and its JSON as a text block. In code mode the script gets a value.
- 9 in code mode: each call writes all or nothing, but what earlier calls of the script wrote stays.
- 10 over MCP: no exit code. A refusal is marked as an error and names its action.
- 13 over MCP: there is no option without a value. A refusal lists the values, and an app that can ask the person offers them as a choice. In code mode a script reads a list through its command.
- 14 in code mode: the model reads no answer between two calls.
- 16 in code mode: the script picks what reaches the model, and the outline, `fields` and `cursor` still bound what one call puts into the script.

## What adx needs for it

The rules sit inside the call, not in the command line. So adx needs no second toolkit, only more ways into the same call. Ten rules hold on every way as they are, five take a new form there (3, 10, 12, 13 and 14), and rule 6 is the author's.

MCP came closer to adx with its revision of 2026-07-28 ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)). A call needs no session. A refused input is a result the model can correct, marked `isError`, and not a protocol error.

What every way needs:

- A real call inside the process: a command and an input object in, the answer out. adx has this call. No way into a tool uses it yet: the command line reads its arguments first, and `invoke` of the test kit uses it in a scratch home.
- A schema for every answer, the answer of an `effect` included. adx has this: `schema <command>` shows it as `answer`, and adx checks each answer against it; a tool with a command that declares no schema of its result does not start.
- A step as data, for `next` and for the steps of an issue, in the form of each way. adx has this: an answer holds each step without a form, and its way writes it, the command line as a line, MCP as a tool with its arguments; no way serves the form of MCP yet.
- A refusal whose text stands alone. adx has this: the text form of a refusal prints each issue with its hint, its values and its steps.
- The options of adx, such as the dry run, as fields of the input. adx has this: the call inside the process takes `dryRun`, `replace`, `fields`, `cursor` and a moved root so.

What MCP adds:

- The same program speaks MCP over stdio when an MCP client starts it with the option `--mcp`, with one tool per command, made from the command table. `--mcp` belongs to the whole program, as `--version` does, and stands alone; at a terminal it refuses and says how to add the tool to an MCP client. The tool called alone names it. A tool is named by the words of its command joined by `_`: the author writes the key `mergeQueue`, the command line shows `pulls merge-queue`, and the tool is `pulls_mergeQueue`, as a field `dueDate` is the option `--due-date` today.
- The start answer travels as the instructions of the server.
- The skill of a tool can travel with it ([skills extension](https://modelcontextprotocol.io/extensions/skills/overview)).

Code mode needs nothing more of the tool: the app makes functions of the MCP tools, or the script runs the tool through a shell. A loop of a script needs a guard that outlives one call. `--replace` and the dry run hold for one call today.

An interface for people, in the terminal or as a web page, is one more MCP client. It starts the tool, calls its tools from code and shows the answer. For typed calls it needs the types of a tool's commands, which the type of a tool does not carry today. Its functions have the levels of the commands, such as `overview.pulls.merge(…)`, and a step of `next` comes in that form too. Whether an interface serves the person, an agent or both is its author's choice. With both, it starts the tool twice, each with a token of its own, so the agent's token cannot write.

[TODO.md](../TODO.md) lists this work, with what is still to decide and to test.

Code libraries and frameworks that an agent calls need the same feedback. Nothing exists there. I am only thinking about it.
