# command/

The commands of a tool: the kinds `read`, `list` and `effect`, the input every command shares, and
one call of a command, from the words of the call to its answer.

A command is a value: its input, a Zod schema, and its handler. For one call, this folder finds the
command the words name, reads its options and `--input`, checks the input against the schema in
layers, and runs the handler. It also answers `--help` and an option given without its value, reads
`--output`, and checks the command table of a tool.

command/ imports only `#core`; Zod enters through `runner.schema.ts`. `tool/` puts the commands of
a tool together, and the root's `index.ts` passes `read`, `list`, `effect`, `global` and `after`
on to the authors of tools.

## Example

```ts
const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});
```

The guide shows each kind: [a command that reads](../docs/reading.md),
[a long list](../docs/lists.md) and
[a change](../docs/effects.md).
