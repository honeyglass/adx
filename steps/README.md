# steps/

The steps of adx: what a success names next, and the commands that help with a refusal.

A step is a next move the answer names: a command with the fields it gives, or a step for the
person, which has a description and no command. A step to `schema` points at adx's own command.

A step is made only by `command.step()`, `schema.step()` or `step()`, so the command it names
exists and its options fit its fields; a value no maker made is a `DECLARATION` error. steps/
resolves a step for the call that answers it: the values it gives, the fields it carries, the
directories the call moved and the fields it still needs, and checks the name of a step to
`schema` an author gives. A step for the person, a step to a call of adx's own, and adx's own steps
to `schema` and to the fields of an answer, are resolved by `#core`, which resolves them the same
way where no call is known. The line is written by `command/`, the form of MCP by `mcp/`.

steps/ imports only `#core`.

## Example

```ts
const shown = schema.step('person');
```

The guide: [next steps](../docs/guide.md#next-steps) and
[refusing bad input with a hint](../docs/guide.md#refusing-bad-input-with-a-hint).
