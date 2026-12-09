# values/

The values of a field: where they come from, the option that lists them, and the values a call may
give.

A field can name a source of its values: a function of the author, or the keys of a list command.
adx asks the source after the schema passed, refuses a value it does not list, and answers the
values when an option comes without its value. A source that needs another field first answers
which one with `requires`. For a new name, `existing` answers the names that exist and refuses none
of them.

values/ imports only `#core`.

## Example

```ts
const sprints = async ({ project }: { project?: string }) =>
  project === undefined ? requires('project') : [{ value: `${project}/s1` }];
```

The guide: [options and their values](../docs/guide.md#options-and-their-values).
