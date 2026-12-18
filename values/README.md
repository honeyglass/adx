# values/

The values of a field: where they come from, the option that lists them, and the values a call may
give.

A field can name a source of its values: a function of the author, or the keys of a list command.
adx asks the source after the schema passed, refuses a value it does not list, and answers the
values when an option comes without its value. A source that always needs other fields first
stands in `requires(fields, source)`: adx answers each listed field that is missing, and calls the
source only with all of them. A source whose need depends on a value returns `requires(...)` where
it finds out. Either form names only fields the command takes, its own and the global ones it
uses; any other name is a `DECLARATION` bug. For a new name, `existing` answers the names that
exist and refuses none of them.

values/ imports only `#core`.

## Example

```ts
// The need is fixed: the milestones always need the project and the team.
const milestones = requires(['project', 'team'], ({ project, team }) => [
  { value: `${project}/${team}/m1` },
]);

// The need depends on a value: only the project shop has teams.
const sprints = async ({ project, team }: { project?: string; team?: string }) => {
  if (project === undefined) return requires('project');
  return project === 'shop' && team === undefined ? requires('team') : [{ value: 's1' }];
};
```

The guide: [options and their values](../docs/guide.md#options-and-their-values).
