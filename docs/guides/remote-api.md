---
description: "Wrap a JSON API in a tool cut into directories: a remote that checks each response, a global input, a send no dry run makes, and reading the open web."
example: "proto/examples/remote.ts"
task: "Build a tool tracker whose command shows one ticket of a project from a JSON API at an address a variable gives, and checks each response with a schema."
---

# Wrapping a remote API

`tracker` reads and files tickets in a ticket tracker over its JSON API. Most calls work on one project, here `checkout-web`.

Four new parts appear:

- **A remote**: `remote()` binds the tool to one host. Your code reads through it with `get`, and each response passes a Zod schema before your code sees it. A request that changes something is built with `post` and sent only by `act.send` in `apply`, so a dry run cannot send it. A remote for the open web reads a URL the call names; [Reading the open web](remote-api.md) below shows it.
- **A global input**: `global()` declares input that every command shares, such as the project. adx carries it into every command it names.
- **A long list as a source**: `detailOf` and `keyOf` point a field at `ticket list`, since ticket keys are too many to print.
- **Directories**: `tracker` has seven commands, too many to read in one file. It is cut by feature, and one file holds the tool.

The smallest `tracker` is one file: a remote whose every response passes the schema `Ticket` before your code sees it, and one command that shows a ticket. It talks to a tracker at `TRACKER_URL`, with the token in `TRACKER_TOKEN`; [Testing your tool](../testing.md) shows how to run it against a mock server. The whole tool is `proto/examples/remote.ts` in adx's repository; save it as `tracker.ts`, and `tracker` below stands for `node tracker.ts`:

```ts
import { z } from 'zod';
import { bearer, code, envUrl, id, multiline, read, remote, tool } from '@honeyglass/adx';

export const api = remote('tracker', {
  label: 'the tracker',
  url: envUrl('TRACKER_URL', 'https://tracker.example.com/api'),
  auth: bearer('TRACKER_TOKEN'),
});

export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});

const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use the id of a ticket of that project');

const show = read({
  description: 'shows one ticket in full',
  input: z.object({
    project: z.string().describe('the project key, such as checkout-web'),
    id: z.string().describe('the ticket id'),
  }),
  example: { project: 'checkout-web', id: 'CW-112' },
  output: Ticket,
  run: async ({ project, id }, { refuse }) => {
    const path = ['projects', project, 'tickets', id];
    const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
    return ticket ?? refuse(noTicket.at('id', `${project} has no ticket ${id}`));
  },
});

export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads the tickets of a project',
  remotes: [api],
  commands: { ticket: { show } },
});

if (import.meta.main) await tracker.main();
```

```console
$ tracker ticket show --project checkout-web --id CW-112 | cat
{"ok":true,"result":{"id":"CW-112","title":"Totals round twice","state":"open","labels":["bug"],"body":""}}
```

The rest of this page grows it into the whole `tracker`: seven commands, cut into directories.

**The layout.** adx reads no directory name, no file name and no order of imports. A command is a value, and the table of the tool takes it from wherever it lies. So the cut is yours. This one keeps a simple rule: a feature directory imports only from `core/` and from itself, and only `cli/` puts features together. The whole tool lies in `proto/tracker/` of adx's repository:

```text
tracker/
├── bin/tracker.ts          the program: runs the tool
├── cli/tracker.ts          the tool and the table of its commands
├── tickets/                one feature
│   ├── ticket.schema.ts    the schema five commands read
│   ├── list.ts             ticket list
│   ├── show.ts             ticket show
│   ├── create.ts           ticket create
│   ├── schedule.ts         ticket schedule
│   ├── close.ts            ticket close
│   └── stats.ts            stats
├── user/whoami.ts          a second feature: whoami
├── core/tracker.ts         what features share: the server and the project
└── tests/tracker.test.ts   the tests
```

**What the features share** lies in `core/tracker.ts`. First the remote, with its label, the words a message names it by, the variable for its URL and the variable for its token:

```ts
export const api = remote('tracker', {
  label: 'the tracker',
  url: envUrl('TRACKER_URL', 'https://tracker.example.com/api'),
  auth: bearer('TRACKER_TOKEN'),
});
```

Then the global input. `global()` declares it once and answers the three kinds of command, with the project typed into every handler. The features take `read`, `list` and `effect` from here, not from adx:

```ts
export const project = global({
  input: z.object({
    project: id().describe('the project key, such as checkout-web'),
  }),
  example: { project: 'checkout-web' },
  values: { project: projects },
});

// read, list and effect, with the project typed into every handler
export const { read, list, effect } = project;
```

`projects` is the source of the project's values. It asks the server and answers the possible values:

```ts
export const Named = z.array(z.object({ name: z.string(), description: z.string().default('') }));

const projects = async () =>
  (await api.get(['projects'], Named)).map(p => ({
    value: p.name,
    description: p.description,
  }));
```

A global field takes every source but `keyOf` and `detailOf`, which do not compile there: a list is made before the global input, so no tool with one could list it.

**The server's response** for a ticket is a schema that five commands read. So it has a name and a file of its own in the feature, `tickets/ticket.schema.ts`:

```ts
export const Ticket = z.object({
  id: id().describe('the ticket id, such as CW-112'),
  title: z.string().describe('the one-line title'),
  state: z.enum(['open', 'closed']).describe('open or closed'),
  labels: z.array(z.string()).describe('the labels'),
  body: multiline().describe('the description, Markdown'),
});
```

**The list**, in `tickets/list.ts`. The server pages, and the handler passes its cursor through. `project` stands in the input beside the command's own fields. Only this command reads the schema of a page, so it stands in this file:

```ts
const TicketListing = z.object({
  items: z.array(Ticket),
  nextCursor: z.string().optional(),
  total: z.number(),
});
```

```ts
export const tickets = list({
  description: 'lists the tickets of a project',
  input: z.object({
    state: z.enum(['open', 'closed']).default('open').describe('open or closed'),
  }),
  item: Ticket,
  key: 'id',
  fields: ['title', 'state'],
  run: ({ project, state }, { page }) => {
    const query = { state, cursor: page.cursor, limit: page.size };
    return api.get(['projects', project, 'tickets'], TicketListing, { query });
  },
});
```

The constant is `tickets`, after what the command lists. The table of the tool gives the command its word, `list`.

**The command that shows one ticket**, in `tickets/show.ts`:

```ts
const noTicket = code('TICKET_NOT_FOUND', 'fix', 'Use a key the list command answers');
```

```ts
export const show = read({
  description: 'shows one ticket in full',
  input: z.object({ id: id().describe('the ticket id') }),
  example: { id: 'CW-112' },
  values: { id: detailOf(tickets) },
  output: Ticket,
  run: async ({ project, id }, { refuse }) => {
    const path = ['projects', project, 'tickets', id];
    const ticket = await api.get(path, Ticket, { on: { 404: undefined } });
    return ticket ?? refuse(noTicket.at('id', `${project} has no ticket ${id}`));
  },
});
```

- A path is an array of segments, and adx encodes each one. A value can never add a `/` or a `?` to the URL.
- `on` maps a status to the value `get` answers for it. With `{ 404: undefined }` the answer is a ticket or `undefined`. Any other status can stand there too, such as a 409. Without `on`, a 404 is a failure like any other.
- `output` is the schema of the answer. A ticket can be long, so the command declares it: the caller can then cut the answer with `--fields`, and `schema` shows the schema. `run` must answer what `output` declares. A `read` without `output` answers short: an array of more than 50 entries, or more than 8 KiB, is a `DECLARATION` bug at that call.

**The command that files a ticket**, in `tickets/create.ts`. It sends, so it has `apply` beside `plan`:

```ts
export const create = effect({
  description: 'files a new ticket',
  input: z.object({
    title: z.string().describe('the one-line title'),
    body: multiline().default('').describe('the description, Markdown'),
    label: z.array(z.string()).default([]).describe('a label; may repeat'),
  }),
  example: { title: 'Pay button overlaps the footer', label: ['bug'] },
  values: {
    label: async ({ project }) => {
      if (project === undefined) return requires('project');
      const all = await api.get(['projects', project, 'labels'], Named);
      return all.map(l => ({ value: l.name, description: l.description }));
    },
  },
  replace: false,
  plan: ({ project, title, label }) => ({ project, title, labels: label }),
  apply: async ({ project, title, body, label }, { act }) => {
    const data = { title, body, labels: label };
    const request = api.post(['projects', project, 'tickets'], data);
    return { ticket: await act.send('the new ticket', request, Ticket) };
  },
  verify: () => tickets.step(),
  next: ({ ticket }) => [show.step({ id: ticket.id })],
});
```

- The labels belong to a project, so their source needs the project first and says so with `requires`. The source stands in `values`, and adx types its input from the command: `project` is a string or `undefined`, and `requires('projekt')` does not compile.
- `plan` answers what will be sent. That is the answer of the dry run.
- `apply` returns only what the real run adds. adx answers `{ ...planned, ...applied }`: everything the dry run answered, plus `ticket`. So an agent that read the dry run can read the real answer with the same code.
- `act` exists only in the `ctx` of `apply`, and adx never calls `apply` on a dry run. `act` only sends. Files are staged in `plan`, so no refusal for a file can come after a send.
- `next` gets the merged result, so `ticket` is there without a check.
- `verify` is the step adx names when it cannot know what a failed call left. adx refuses to start when a command has `apply` and no `verify`.
- `replace: false`: this command writes no file, so it takes no `--replace`.

**The tool**, in `cli/tracker.ts`, is the only file that sees every feature:

```ts
export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads and files tickets',
  remotes: [api],
  global: project,
  commands: {
    ticket: { list: tickets, show, create, schedule, close },
    whoami,
    stats,
  },
  next: [after(whoami, () => [tickets.step()])],
  start: () => [tickets.step()],
});
```

- `global: project` gives every command the option `--project`. A command made without the global input does not compile in this table.
- `--help` and `schema` list the global fields before a command's own, and adx checks their values first, so a source of an own field gets their checked values.
- A key of `commands` is one word of the call, and a table inside the table is a group: `tracker ticket list`, `tracker ticket show`, `tracker whoami`. No command and no group at the top of the command table may be named `schema`: adx's own `schema` would hide it. A nested one, such as `tool profile schema`, stays allowed. That is a `DECLARATION` error at startup.
- A directory and a word are independent. `stats.ts` lies in `tickets/`, and its call is `tracker stats`.
- `next` and `after` are shown further down this page, under "A step across directories".

And `bin/tracker.ts` is the whole program:

```ts
import { tracker } from '../cli/tracker.ts';

await tracker.main();
```

The token comes from `TRACKER_TOKEN`. The person sets it, and `tracker schema` names the variable, never its value. A test points `TRACKER_URL` at a mock server.

**Listing tickets.** The outline holds the key and the two fields the list named:

```console
$ tracker ticket list --project checkout-web | jq -c '.result.items[0], .result.total'
{"id":"CW-131","title":"Coupon field accepts expired codes","state":"open"}
73
$ tracker ticket list --project checkout-web | jq -r '.next[].command'
tracker ticket list --project checkout-web --page eyJvIjo1MH0
tracker ticket show --project checkout-web
```

The second step still needs the key: its `requires` is `["id"]`.

**One ticket, cut to two fields.** `ticket show` has an `output`, so it takes `--fields`:

```console
$ tracker ticket show --project checkout-web --id CW-131 --fields title,state | jq -c '.result'
{"title":"Coupon field accepts expired codes","state":"open"}
```

**A key that does not exist.** Your code only refused with `TICKET_NOT_FOUND` at `id`. Because `id` has a source, adx adds the list command, with the project of the call:

```console
$ tracker ticket show --project checkout-web --id CW-999 | jq -c '.issues[0] | {code, command}'
{"code":"TICKET_NOT_FOUND","command":"tracker ticket list --project checkout-web"}
```

`tracker ticket show --project checkout-web --id`, with the key left empty, answers the same `command` with the code `MISSING_VALUE`. 73 keys are too many to print, so adx points at the list.

**Labels need the project first.** The label source returned `requires('project')`. adx refuses with one issue `MISSING_VALUE` at the missing field, and its `command` lists the values:

```console
$ tracker ticket create --label | jq -c '.issues[] | {code, path, command}'
{"code":"MISSING_VALUE","path":"project","command":"tracker ticket create --project"}
$ tracker ticket create --project checkout-web --label | jq -c '[.result.values[].value]'
["bug","checkout","design","payments"]
```

**Creating a ticket.** The dry run checks the labels against the server, and sends nothing. The real run answers the same fields and adds the ticket:

```console
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug --dry-run | jq -c '.applied, .result'
false
{"project":"checkout-web","title":"Totals round twice","labels":["bug"]}
$ tracker ticket create --project checkout-web --title 'Totals round twice' --label bug | jq -c '.result | keys'
["labels","project","ticket","title"]
```

The step of the dry run is the same call without `--dry-run`, with the title in quotes. The step of the real run is `tracker ticket show --project checkout-web --id CW-132`.

**A busy server.** You mapped no status. adx tries a read again up to 3 times, with a growing pause, on a network error, a 429 or a 503. Say the server stays busy for the project `payments-web`:

```console
$ tracker ticket list --project payments-web | jq -c '{action, state, code: .issues[0].code}'
{"action":"retry","state":"Nothing was changed.","code":"SERVER_BUSY"}
```

**A send is never tried again by adx.** Say the connection drops after `ticket create` sent its request for `payments-web`. adx cannot know whether the ticket exists, says so, and names the `verify` step:

```console
$ tracker ticket create --project payments-web --title 'Totals round twice' | jq -r '.action, .state'
retry
Sent without a response, may have taken effect: the new ticket.
$ tracker ticket create --project payments-web --title 'Totals round twice' | jq -r '.issues[0].command'
tracker ticket list --project payments-web
```

The label you gave `act.send`, "the new ticket", is how `state` names the request. A command that sends several requests gets each one listed as responded, refused, or sent without a response.

**A server that answers something else.** If the server drops a field, or sends `"state": "archived"`, the response fails the `Ticket` schema. adx refuses with `SERVER_REFUSED`, action `ask`, and the schema's issues in the message. Your code never sees the bad value.

**No token.** Without `TRACKER_TOKEN`, every call that reaches the server is refused with `ENV_MISSING`, action `ask`.

**What a message names.** The first argument of `remote()` is its key: `schema` lists it, and so does a message to you, the author, such as a remote no mock answers in a test. `label` is required and names the remote in a message to the caller: "GET /tickets/CW-112 of the tracker: the server responded 503 after 1.4 seconds".

**Limits.** Every remote takes `timeout`, the longest one try of a request may take with its response, in milliseconds, and `bytes`, the largest response adx reads, counted as it comes off the network and once decoded. Each is a whole number up to adx's own, 30,000 milliseconds and 16 MiB, which holds when you leave it out. Off the network adx reads at most `bytes` and the 16 KiB a head may take, the head, a 1xx response, the chunk framing and the trailers included, however the server frames the response. You can only lower a limit: a higher one, or one that is no whole number from 1, is a `DECLARATION` error at the start.

**What a request sends and reads.** Every request of every remote sends `user-agent: <name>/<version>` of your tool, such as `user-agent: tracker/1.2.0`, since many servers refuse a request without one. adx reads a response with no encoding, `identity`, gzip, deflate or br, the name in any case. Any other encoding, a list of several too, is `SERVER_REFUSED` before adx reads the body: the bytes would not be the response.

**Reading the open web.** Some tools read a page the person names, such as a job posting at any URL. A remote with `public: true` in place of `url` stands for the open web. `notes clip`, in `proto/notes.ts`, stores such a page as a note, and loads it through one:

```ts
const web = remote('web', {
  label: 'the web',
  public: true,
  redirects: 3,
  timeout: 20_000,
  bytes: LIMIT,
});
```

```ts
plan: async ({ url, file }, { files }) =>
  files.write(file, await web.get(url, 'text', { at: 'url' })),
```

- `get` takes the whole URL a field of the call named, and `'bytes'` or `'text'`. The text must be UTF-8, else the read is refused with `SERVER_REFUSED`.
- `at` is the field that named the URL. Every refusal of the read stands there, so the agent knows which value to change. It must be a top field of the command that runs, as for a file; adx checks it once at the call, before anything is read, and any other name is a `DECLARATION` error. Its message names that URL; a URL a redirect led on to is the server's text, so it follows quoted: "GET https://jobs.example.com/1 of the web: the server responded 404 after 0.4 seconds, led on to 'https://jobs.example.com/2'".
- adx reads only `https` on port 443, with no user and at a public address. It checks the URL again at every redirect, and follows at most `redirects` of them, up to adx's own five. Any other URL is `URL_NOT_ALLOWED`; one redirect too many is `SERVER_REFUSED`. A host name is resolved where the request connects, so a name that leads to the machine itself or to a private network is refused before anything is sent.
- `timeout` holds for one try with all its redirects, and a redirect after the timeout ran out is not followed. A busy server is tried again, as for any read.
- A public remote has `get` alone. It takes no `auth`, and `post`, `put`, `patch` and `delete` do not compile on it: a call cannot send to a URL an agent picked. On `Remote` alone, the type a tool lists its remotes as, nothing compiles, so neither form passes for the other.

**A list that needs two fields.** The milestones of `tracker` belong to a team of a project. Their source stands in `tickets/schedule.ts`. It has a name, so it says which fields it reads, with adx's type `Source`. It names every field that is surely missing at that point:

```ts
const milestones: Source<{ project: string; team: string }> = async ({ project, team }) => {
  if (project === undefined && team === undefined) return requires('project', 'team');
  if (project === undefined) return requires('project');
  if (team === undefined) return requires('team');
  const path = ['projects', project, 'teams', team, 'milestones'];
  return (await api.get(path, Named)).map(m => ({ value: m.name }));
};
```

`ticket schedule` puts a ticket into a milestone. Its input has the fields `id`, `team` and `milestone`. `keyOf(tickets)` says that `id` takes a key of the list. Unlike `detailOf`, it does not make this the command that shows one item. `team` has a named source too, `teams`:

```ts
values: { id: keyOf(tickets), team: teams, milestone: milestones },
```

It sends like `ticket create`. Its `verify` is a function of the input, so it can name the item: after a dropped connection, the step is `tracker ticket show` with the key of the call.

```ts
verify: ({ id }) => show.step({ id }),
```

adx answers all missing fields at once, one issue per field. The agent saves one call per field:

```console
$ tracker ticket schedule --milestone | jq -c '.issues[] | {path, command}'
{"path":"project","command":"tracker ticket schedule --project"}
{"path":"team","command":null}
$ tracker ticket schedule --milestone | jq -r '.issues[1].hint'
Give --project first: the values of --team depend on it
```

adx asks the source of each missing field what that source needs in turn. The teams need the project, which is missing too. So the second issue has no `command`: adx names a command only when it runs as it stands. Once the project is given, the issue for `team` names `tracker ticket schedule --project checkout-web --team`.

Name only what is surely missing. Whether a second field is needed can depend on the value of the first: if only some projects had teams, the source would return `requires('project')` first. `requires` takes fields the source reads: `requires('tema')` does not compile, and the compiler reports it at the source.

**A command without the project.** `global` holds for every command, and one command can deviate. `whoami`, in `user/whoami.ts`, takes no global field. It has no input at all, so its refusal concerns no field and uses `.issue()`:

```ts
const inactive = code('USER_INACTIVE', 'ask', 'Ask an admin to activate the account');
```

```ts
export const whoami = read({
  description: 'names the signed-in user',
  global: false,
  run: async (_, { refuse }) => {
    const user = await api.get(['user'], z.object({ login: z.string(), active: z.boolean() }));
    return user.active ? user : refuse(inactive.issue(`${user.login} is deactivated`));
  },
});
```

```console
$ tracker whoami | jq -c '.result'
{"login":"ada","active":true}
$ tracker whoami --project checkout-web | jq -r '.issues[0].code'
UNKNOWN_OPTION
```

Reading `project` in that `run` does not compile. Such a command may have a field of its own named `project`: its step and `invoke` take that field, and adx carries its value into a global field only through `.carry`, which checks it against that field. A command can also make a global field optional, as `stats` in `tickets/stats.ts` does, which counts the tickets of one project or of all. `run` then sees `string | undefined`:

```ts
global: { project: 'optional' },
```

`tracker schema <command>` shows whether a command takes the option, and adx carries the value only from a call of a command that takes it into steps to commands that take it.

**A step across directories.** A good step after `whoami` is the list of tickets. But `whoami` lies in `user/`, the list lies in `tickets/`, and by the rule of this layout one feature does not import another. So the step stands where the features meet: at the tool, with `after`.

```ts
next: [after(whoami, () => [tickets.step()])],
```

```console
$ tracker whoami | jq -c '.next[0]'
{"description":"lists the tickets of a project","command":"tracker ticket list","requires":["project"]}
```

- A `next` whose steps stay in the command's own directory stands at the command, as in `ticket create`. A `next` to a command of another directory stands at the tool.
- `after` takes a command and a function like `next`. The function gets the result of the real run and the input, both typed by the command.
- `after` also takes a list of commands in place of one: `after([create, close], next)` gives the same steps to both. The function must fit every command of the list, so it reads only what all of them answer and take. An empty list does not compile.
- Its steps follow the steps of the command's own `next`.
- An `after` for a command the tool does not list is a `DECLARATION` error at startup.
- In a larger tool the list of `next` gets a file of its own in `cli/`.

**A hint across directories.** The command of an issue has the same limit. `.command(step)` stands in the handler, so it names a command of the handler's own directory. `tracker` needs no more than that. A larger tool does. Say a tool that releases apps refuses a frozen environment with one code, `ENV_FROZEN`, from two features. The code lies in `core/`, and the command that helps, the list of environments, lies in the feature `env/`. Neither `core/` nor the other feature may import it. So the command stands at the tool, with `hint`, in a list of its own in `cli/`, as in `proto/ship/cli/hints.ts`:

```ts
export const hints = [
  // core/ to env/: the list of environments shows which are frozen
  hint(frozen, () => envs.step()),
];
```

The tool takes the list as `hints`, beside `next`.

- `hint` takes a code and a function that answers one step to a command. adx adds that command to every issue of the code.
- A `.command(step)` at the issue wins over the hint. The hint wins over the command adx derives from the source of the field.
- The function gets nothing, so adx calls it at startup. A hint for a command the tool does not list is a `DECLARATION` error, and so is a second hint for one code.
- A step from `step()` does not compile here: the `command` of an issue is a command.

The command that helps often needs to know what the refused call worked on. `hello friends greet`, in `proto/examples/check.ts`, greets a friend as a colleague or as a relative, and refuses a friend of the other kind with `WRONG_KIND`. The command that helps lists the friends of the kind that call named. The step takes the kind from the refused call, with `.carry`, and names `--name` without a value, with `.lists`:

```ts
hint(wrongKind, () => show.step().carry('kind').lists('name')),
```

- `.carry` takes fields of the target command: `.carry('kinds')` does not compile.
- adx takes the value of the field of the same name from the refused call only when the target command would accept it in a real call. When adx cannot check that, the value stays out.
- The value must pass the schema of the target command. A call with `--kind colleague` answers `hello friends show --kind colleague --name`.
- Where the field has a source in the target command, the value must also stand in its list.
- Where that source is `existing`, a name that already exists stays out, since the target command would refuse it without `--replace`. A free name is taken over.
- adx checks the values it carries together, as one call of the target command, in the order of its fields. A value that waits for another field is checked once that field is taken, beside every value taken by then. A value that moves another out of its list stays out, and so does one with which the source of the field the step lists refuses a call it takes without the value. A listing that refuses also without the value, such as one whose source reads a remote, keeps no value out.
- A source that answers `requires(...)` cannot list its values yet, so the value stays out, unless a value taken after it gives the field it needs.
- adx blocks every remote while it answers a refusal. A source that calls one sends no request, and the value stays out. So a refusal never sends a request.
- Otherwise the field stays out of the command.
- `.lists` names the option of one field without a value, so the call lists the values the field takes. It compiles only for a field that has a source in the `values` of the target command, as `name` has in `friends show`.
- A field the step lists does not stand in its `requires`: the step lists the values, and the agent picks one. A step that gives the field a value cannot also list it, so `show.step({ name: 'ada' }).lists('name')` does not compile. Neither does a step that names one field in `.requires` and in `.lists`, in either order.
- A global field cannot be listed with `.lists`: its source stands in `global`, not in the `values` of the command.
