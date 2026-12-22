# values/

The values of a field: where they come from, the option that lists them, and the values a call may
give.

A field can name a source of its values: a function of the author, or the keys of a list command.
adx asks the source after the schema passed, refuses a value it does not list, and answers the
values when an option comes without its value. A source that always needs other fields first
stands in `requires(fields, source)`: adx answers each listed field that is missing, and calls the
source only with all of them. A source whose need depends on a value returns `requires(...)` where
it finds out. Either form names only fields the command takes, its own and the global ones it
uses; any other name is a `DECLARATION` bug, and so is an entry of a list that is no
`{ value, description? }`, both texts. For a new name, `existing` answers the names that
exist, a list of texts and nothing else, and refuses none of them.

A refusal names only values adx holds when it writes the issue: the list a value was checked
against, the values of an enum, or what the source of a field a list needs first answers while every
remote is blocked. A source that reads a server is held back there. One held-back request counts for
every answer to that refusal, also one in a command the source calls: from then on an issue names
only the call that lists, whatever values a source answers, and a value a step takes with `carry`
stays out where a source would have to check it, since the source may share that request. Even the
values of a file are left out then; those of an enum without a source, and the fields a `requires()`
names, are not. A hold by itself refuses no live call: there each source answers for itself, but a
refusal names no list one answered after the hold. The issue of a value the enum of a field with a
source refuses names only the call that lists too: the source, which may list fewer values, has not
run.

A step carries a value beside other fields. A field the call takes without the value and refuses
with it keeps the value out: its list no longer holds what the call gives it, or its source refuses
by itself or needs another field first. The field the step lists follows the same rule. A field the
call refuses already without the value says nothing. Neither does an unknown one: a field whose
source adx cannot ask, since a request was held back, or one that needs only unknown fields first.

values/ imports only `#core`; Zod enters through `ask.schema.ts`.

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
