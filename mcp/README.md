# mcp/

The form of MCP: a step of an answer as a tool with its arguments.

A way without a command line cannot run a line. So a step names the tool of a command, the words
of the command joined by `_`, and gives the fields of the step as `arguments`, a moved root and the
options of adx among them. A step for the person has neither a tool nor arguments. A step that
lists has no such form yet and is left out, and any other step is a bug in this form.

mcp/ imports only `#core`; Zod enters through `step.schema.ts`. No way serves this form yet; only
a test hands `toolStep` to a call as its writer.

## Example

```ts
const shown = toolStep({ kind: 'schema', description: 'shows what greet takes', name: 'greet' });
// { description: 'shows what greet takes', tool: 'schema', arguments: { name: 'greet' } }
```
