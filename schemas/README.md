# schemas/

Schemas: the schemas a caller writes that no command takes whole, and a part checked against one.

A handler can check one part of its input against a schema only it knows, such as the part stored
data picks, and answer the failures as INVALID_INPUT issues at that part. `schema` prints the
schemas of a tool as JSON Schema, and adx finds the schema an INVALID_INPUT issue lies in, so its
command shows that schema.

schemas/ imports only `#core`; Zod enters through `json.schema.ts`.

## Example

```ts
const said = check(About, input.about, ['about']);
// said.data is the checked part, or said.issues holds at least one issue
```

The guide: [input that has parts](../docs/guide.md#input-that-has-parts).
