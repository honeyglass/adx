# command/

The commands of a tool: the kinds `read`, `list` and `effect`, the input every command shares, and
one call of a command, from the words of the call to its answer.

A command is a value: its input, a Zod schema, and its handler. For one call, this folder finds the
command the words name, reads its options and `--input`, or the same options as fields of an input
object for a call inside the process, checks the input against the schema in layers, runs the
handler, and checks its result against the schema the command declares for it. It also answers an
option given without its value, makes the facts and the text of `--help`, reads `--output`, and
checks the command table of a tool. It writes an answer as the command line does, each step as a
line an agent runs word for word, and `invoke` answers in that form.

command/ imports only `#core`; Zod enters through `runner.schema.ts` and `line.schema.ts`.
`tool/` puts the commands of a tool together, and the root's `index.ts` passes `read`, `list`,
`effect`, `global` and `after` on to the authors of tools.

## Example

```ts
const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});
```

The guide shows each kind: [a command that reads](../docs/guide.md#a-command-that-reads),
[a long list](../docs/guide.md#a-command-that-returns-a-long-list) and
[a change](../docs/guide.md#a-command-that-changes-something).
