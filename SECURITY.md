# Security

Six documented supply chain attacks on GitHub Actions between 2024 and 2026 follow one
pattern. Something the workflow depends on is replaced, and the workflow hands it a
token. These are the rules this repository follows, and each one also stands as a
comment at the line where it acts: in a workflow, in `pnpm-workspace.yaml` or in
`.github/dependabot.yml`.
The settings of the organization honeyglass act on GitHub, not in a file of this repository:
the three rulesets, the workflow token's default, the pinning by commit id, pull requests by
GitHub Actions, Dependabot alerts and security updates, and secret scanning with push protection
for public repositories. The program `organization` of
[honeyglass/actions](https://github.com/honeyglass/actions/tree/main/organization) writes them,
and its README lists them with the steps only the person does in the browser.

Serkan Sipahi collected these rules over 2026, from January to November, and built the supply
check below from them.

> [!IMPORTANT]
> **Every CI run starts with the supply check of
> [honeyglass/actions](https://github.com/honeyglass/actions/tree/main/supply-check).**
> It runs before any dependency is installed, pinned to a full commit id like every other
> action. It is an allow list: a dependency passes only as a registry version, an `npm:` alias,
> a link to a directory this repository tracks, or a pinned commit of a git source that the check
> lists for this repository, under the package name the list binds it to. A pnpm setting passes
> only as the template sets it, and a pnpmfile, a `.npmrc` key or a tracked path in a
> `node_modules` directory never passes.
> It also requires the Dependabot workflows to be honeyglass/actions' workflow templates for this
> repository's visibility, byte for byte, at one commit that GitHub places on honeyglass/actions'
> main. A workflow file it cannot read, one tracked as a symlink or YAML with an anchor, an
> alias, a merge key or an explicit tag, fails it too.
> After the install it runs a second time and fails the job on a symlink that leads out of the
> checkout.

- **Everything taken from elsewhere is pinned to a full commit id, never to a tag, and
  never copied.** An action is named as `uses: <owner>/<repo>@<sha>`, a package from a
  git repository as `github:<owner>/<repo>#<sha>`. A tag can be moved to another commit
  by anyone who gains write access to the repository, and every workflow that names that
  tag then runs their code on its next run. That is how `tj-actions/changed-files` was
  compromised in March 2025. A commit id addresses the content and cannot be moved, and
  unlike a copy it shows where the code comes from.
  The organization honeyglass has GitHub enforce this with `sha_pinning_required`: an action
  from another repository that a workflow names runs only when a full commit id names it.
  A reusable workflow is not covered and can still be named by a tag, so its pin stays the
  author's rule.
- **`permissions: contents: read` stands at the top of every workflow.** A token that
  cannot write cannot push, tag or publish a release.
  The organization's default for the token is read as well, and no repository can choose
  write instead, so a workflow that lacks the line still gets a token that cannot write.
  A job's own `permissions` replace the line for that job, and one job's token can write: in
  `dependabot-rerun.yml` the job `rerun` holds `actions: write` and `pull-requests: read`, for
  the reason the bullet on that workflow below gives. In the same workflow the job `find`, and in
  `dependabot-rerun-active.yml` the job `rerun-active`, hold no right beyond `Metadata: read`
  (`permissions: {}`), as GitHub shows this public repository's pull requests, runs and workflow
  state to such a token. In `dependabot-auto-merge.yml` the job `check` reads contents, pull
  requests and checks (`contents: read`, `pull-requests: read`, `checks: read`).
- **No workflow token opens or approves a pull request.** The organization honeyglass does not
  let GitHub Actions create or approve pull requests, not even for a workflow that asks for
  `pull-requests: write`. No workflow here needs either, so both stay closed: code that runs in
  a job cannot put a change up for merge, or approve one, in the name of GitHub Actions.
  A workflow that must open a pull request uses a GitHub App of its own, installed on that
  repository alone, whose key is shared with that repository only. A stolen key then opens
  no pull request anywhere else.
- **`pull_request`, never `pull_request_target`.** The second one runs in the context
  of the target repository, with a writable token and the secrets in reach, while it
  checks out the fork's code. That is the pattern known as Pwn Request.
- **`actions/checkout` runs with `persist-credentials: false`.** Otherwise the job's
  token stays in `.git/config`, and every later step, including anything a dependency
  runs, can read it and use it.
- **No secrets.** No job gets a secret but the merge app's key below; any other exception stands
  in this repository's README.
  CI needs no Claude token, since it makes no model call: `CLAUDE_CODE_OAUTH_TOKEN` and
  `ANTHROPIC_API_KEY` stay out of GitHub, as each is valid for a year or more.
- **Only the person changes a default branch or a tag.** Two rulesets of the organization
  honeyglass cover every repository, a new one included: `main: only the person` refuses a push,
  a force push and a deletion on the default branch, and `tags: only the person` refuses
  creating, moving and deleting a tag. Only an organization admin bypasses them; the GitHub App
  honeyglass-dependabot-auto-merge bypasses the first one through a pull request only, in the
  repositories the person installed it on. Otherwise a stolen token with write access, or a
  workflow whose token can write, could put code on the default branch or move a tag to other
  code, and every workflow that pins it would run that code.
- **Only Dependabot creates or updates a Dependabot branch.** A third ruleset of the
  organization, `dependabot: only Dependabot`, covers every branch under `dependabot/` in every
  repository and refuses creating one and pushing to one, a force push and the "Update branch"
  button included, from anyone but Dependabot's GitHub App, an organization admin included. The
  check of `dependabot-auto-merge.yml` passes only a pull request from such a branch of this
  repository, so the ruleset and the check hold the same branches: a commit of anyone else
  would hold the pull request for the person, and GitHub refuses that push instead. Deleting
  such a branch stays open, as the merge app deletes one after the merge.
- **Dependabot moves the pins forward, within their major version.** A pin nobody
  updates rots, and a rotten pin is an action that no longer gets its fixes. Dependabot proposes
  updates of actions monthly and of packages weekly: an update of an action in a workflow file
  waits for the person, and monthly keeps those pull requests few. `ignore` in
  `.github/dependabot.yml` keeps the version updates of actions and packages from proposing a
  major version, because a direct dependency's major version never merges by itself and the
  person raises one by hand when it is needed. A security update comes only for an npm package
  and is not held to this: GitHub raises no alert for an action pinned by commit id. Dependabot
  proposes an action's release once it is 14 days old (`cooldown.default-days: 14`), the age the
  check of dependabot-auto-merge requires before the merge app merges an update of an
  `action.yml`; an npm version keeps three days. This repository holds no `action.yml`: its
  actions stand in workflow files alone, and an update in a workflow file always waits for the
  person, as the merge app holds no Workflows permission and a workflow sets the triggers,
  rights and secrets of its jobs.
- **Dependabot answers an alert with a pull request at once.** With Dependabot alerts and
  security updates, two settings that the organization's code security configuration for public
  repositories turns on in this repository and enforces, so its owner cannot switch them off,
  Dependabot opens a pull request as soon as GitHub reports a known vulnerability in an npm
  package of `pnpm-lock.yaml` and a fixed version exists, outside the weekly schedule and
  without the three days a version update waits, so the fix does not wait for the week. CI's
  frozen install still refuses a version younger than three days, so a fix that young fails CI,
  and `dependabot-rerun.yml` runs CI again once, at its first daily run after three days have
  passed since the commit reached GitHub.
  `dependabot-auto-merge.yml` judges it by its lockfile, as it judges a version update.
- **Secret scanning and push protection guard this repository.** The same configuration,
  `public: dependabot and secret scanning`, turns on secret scanning, which reports a credential
  found anywhere in this repository's history, and push protection, which refuses a push that
  brings one, and enforces both, so a leaked token is found and a new leak is stopped before it
  is public.
- **The merge app merges only what the check of dependabot-auto-merge lets through.**
  `dependabot-auto-merge.yml` runs two jobs, and only the second gets a secret: the key of the
  GitHub App honeyglass-dependabot-auto-merge, a Dependabot secret that only a workflow
  Dependabot starts can read. The job `check` runs the check's npm code with the job's read-only
  token and no secret. It lets a pull request through only when Dependabot opened it against
  the default branch from a branch under `dependabot/` of this repository and pushed its one
  verified commit, the commit changes nothing but
  `package.json` and `pnpm-lock.yaml`, every version the lockfile adds moves a minor or patch
  version or a step of the lockfile rule lets it through, a direct dependency moves only
  between two releases, each `package.json` changes nothing but values of `dependencies`,
  `devDependencies` and `optionalDependencies`, each to the specifier the lockfile records,
  and every check the default branch requires passed, the supply check among them. It reads
  both files at the commit's parent and at the commit, so a security update, whose commit
  names no update type, is judged as a version update is.
  The steps let a sub-dependency through, never a direct dependency: a package that starts to
  depend on a version the lockfile holds, on an alias of one, or on a minor or patch of a
  package it holds; and, under a package whose own version moves a minor or patch, or moves a
  major the steps let through in turn, a dependency that moves to a major version, a 0.x minor,
  a 0.0.x version or a prerelease, and a package new to the lockfile that the registry still
  serves with the lockfile's integrity, whose maintainers all maintain the package that depends
  on it, when neither version has provenance or both name the same source repository, or else
  whose version has been public for 14 days.
  Every version the lockfile adds of a package it holds, direct or not, passes only when its
  publisher published one of the held versions of that package, each as the registry serves it
  with the integrity the lockfile records, else once it has been public for 14 days and the
  registry still serves it with the lockfile's integrity, as code of a party the lockfile never
  trusted. The publisher is the account, by a name npm allows an account, or
  for trusted publishing the provider and the id of its configuration, so a release from another
  configuration waits as well. When a held version has provenance, a new version waits 14 days
  too unless its SLSA provenance statement names the same source repository as that of the
  nearest held version with provenance: a stolen account token publishes without provenance, or
  with provenance from another repository.
  A direct dependency's major version waits for the person, and by npm's caret range so do its
  0.x minor and 0.0.x versions, such as 0.3.1 to 0.4.0 and 0.0.3 to 0.0.4; so do its move from
  or to a prerelease, also `1.2.3-rc.1` to `1.2.3-rc.2`, a sub-dependency's major and a new
  package under a package whose own version stays, a new package that the registry does not
  serve with the lockfile's integrity or that is younger than 14 days without the maintainers
  and source of the package that depends on it, a version younger than 14 days from a new
  publisher or without the provenance its held versions have, a dependency a `package.json`
  starts to use, a version that moves down and an update of a GitHub Action.
  For these facts the check reads registry.npmjs.org, as only the registry tells who published a
  version, from which source, and since when. Those reads go to registry.npmjs.org alone, as GET
  requests without a token that follow no redirect, at most 50 packuments, 300 attestations and
  600 version manifests, 100 MiB a packument, 1 MiB an attestations answer or a version manifest
  and 10 minutes in all: the job holds a token that reads the repository, which must reach no
  other server, and an answer of the registry decides a merge, so no other server may give it
  and none may stall the job. A registry that fails, or answers what the check cannot read,
  fails the check, and the pull request waits.
  The job `merge` runs on a machine of its own, where no npm code ran, and merges with `gh`
  alone the head commit `check` judged. The ruleset `main: only the person` lets the app change
  the default branch through a pull request only.
  The key stays safe this way: neither job checks out or runs code of the pull request, and the
  app's token `merge` makes can write only this repository's contents and pull requests, after
  the checks passed, and is revoked when the job ends.
- **Only a workflow template runs an action of dependabot-auto-merge.** Each of the five actions
  refuses to run, before any request, unless `github.workflow_ref`, which its `action.yml` passes
  from the context so that no caller sets it, names the one workflow template that uses it in
  this repository: `check` and `merge` `dependabot-auto-merge.yml`, `find-reruns` and `rerun`
  `dependabot-rerun.yml`, `rerun-active` `dependabot-rerun-active.yml`. So a workflow that runs
  one through an action of this repository, a reusable workflow or under any other name is
  refused, and the supply check holds a file under such a name to its workflow template. This
  does not hold the merge app's key: the key is a Dependabot secret of the organization, and any
  workflow file that a Dependabot event starts can read it and use it without any action of
  honeyglass/actions; neither the supply check nor the actions see such a use.
- **CI runs on Linux only.** The supply check fails every workflow file with a job whose runner
  is not on `ALLOWED_RUNNERS` in honeyglass/actions' `supply-check/core/runners.ts`, which holds
  `ubuntu-latest` alone; only the person adds a runner to it. A macOS runner minute costs about
  ten times a Linux one, and one runner image keeps CI the same in every repository; macOS runs
  stay on the developer's machine. The forms a job's runner may take stand in the
  [supply check's README](https://github.com/honeyglass/actions/tree/main/supply-check).
- **A failed run of a Dependabot pull request runs again once, after three days.**
  `dependabot-rerun.yml` is scheduled once a day and can be started by hand, and runs two jobs,
  neither with a secret. In a public repository such as this one, GitHub disables a scheduled
  workflow after 60 days without activity; then no re-run comes until the person turns it on
  again with `gh workflow enable dependabot-rerun.yml -R honeyglass/adx`.
  The job `find` runs npm code and reads every open pull request of the repository, one from a
  fork included, with a token that holds no right beyond `Metadata: read` (`permissions: {}`),
  as this repository's pull requests and runs are public. Before it reads any pull request,
  `find` checks that GitHub runs the Dependabot workflows of this repository's visibility and no
  other, and fails otherwise, so a change of visibility shows within a day.
  Every version in a commit was published before the commit reached GitHub, which is when its
  first run was created, so three days later the release age can no longer refuse it. At its
  first daily run after that, `find` names each run of an open Dependabot pull request against
  the default branch from a branch under `dependabot/` of this repository that concluded
  `failure` on its first attempt, started before that moment, and was created in the last 30
  days. Once every other run of the commit passed, one
  of them on a re-run after the auto-merge run, it names the auto-merge run, which succeeded on
  its first attempt without a merge, so the check reads the checks as they now stand. No log
  text decides, so a failure of another cause runs again once too. A run that ended otherwise,
  such as cancelled or timed out, an auto-merge run that failed, and a run someone already
  re-ran by hand are not re-run; they wait for the person.
  The job `rerun` holds `actions: write`, the right GitHub requires to re-run, and
  `pull-requests: read`, to list the open pull requests. GitHub's table of the permissions of
  apps gives `actions: write` more: re-run any run of the repository, any of its jobs or its
  failed jobs; approve, cancel, force-cancel and delete a run; delete a run's logs, an artifact
  and caches; disable and enable a workflow; create a `workflow_dispatch` event; set the OIDC
  subject claim customization. So the job runs on a machine of its own, where no npm code ran,
  and runs `gh` alone. It takes run ids alone and re-runs a run only when GitHub, asked in that
  job, names it a `pull_request` run of `dependabot[bot]` on this repository's own branch whose
  commit is the head of an open pull request `dependabot[bot]` opened against the default
  branch from a branch under `dependabot/` of this repository. So a run of a merged pull
  request, of an earlier head, or of a branch the check refuses is never re-run, whatever `find`
  named. `gh`'s `--jq` keeps the logins, events and commit ids alone, so no title, branch
  name or text from outside reaches the shell. A re-run keeps its run's actor, event and commit,
  so it runs with Dependabot's privileges and `check` judges the same commit again. It also runs
  the workflow and its pins as they stood at its first run: a pull request opened before a pin
  moved is judged by the code it was first judged by.
- **A Dependabot pull request shows when its re-runs are off.** In a public repository GitHub
  turns a scheduled workflow off after 60 days without activity, and then the rerun workflow,
  which runs CI again once a young fix is three days old, re-runs nothing and cannot report it.
  On each Dependabot pull request `.github/workflows/dependabot-rerun-active.yml` runs the action
  `honeyglass/actions/dependabot-auto-merge/rerun-active`, which reads that workflow's state and
  fails unless GitHub names it `active`, naming the `gh workflow enable` that turns it on again.
  Its one job holds no right beyond `Metadata: read` (`permissions: {}`), as GitHub shows a
  public repository's workflow state to such a token, and runs `gh` alone, with no npm code. A
  private repository has no such file: there the job fails before any request and says to
  delete it.
- **The package manager is pinned by hash.** `packageManager` in `package.json` names
  pnpm with the sha512 of its tarball, and Corepack, which ships with Node, refuses a
  download whose hash differs. No action installs pnpm: the one that would reads the
  version and drops the hash. The hash was checked against the integrity record the
  registry keeps for that version.
- **Dependencies install frozen and three days late.** `pnpm install --frozen-lockfile`
  refuses when the lockfile and `package.json` disagree, and every package in the
  lockfile carries its integrity hash. `minimumReleaseAge` in `pnpm-workspace.yaml`
  keeps pnpm from resolving a version younger than three days, and Dependabot waits the
  same three days before it opens a pull request for an npm version update, because a
  compromised release is usually found and pulled within hours. `blockExoticSubdeps` lets
  only a dependency named in `package.json` come from a git repository or a tarball URL,
  and `trustPolicy: no-downgrade` fails the install when a version carries weaker proof of
  its origin than the versions before it, which is what a stolen npm token looks like.
  The three days hold only for versions from the npm registry: a `github:` dependency
  and an action are held by their commit id alone.
- **No dependency runs an install script, and no pnpmfile loads.** pnpm blocks the
  lifecycle scripts of dependencies, the allow list `allowBuilds` in `pnpm-workspace.yaml`
  stays empty, and `strictDepBuilds` turns a script that would have been skipped into an
  install that fails. `ignorePnpmfile: true` keeps pnpm from loading a `.pnpmfile.cjs`,
  whose code would run at every install, and the supply check refuses a
  `pnpm-workspace.yaml` without it. The exceptions stand in this repository's README.

## The checks of the library

The code of adx limits what a tool, its author's test and a caller can do where a value does
something: a path a tool opens, a program it starts, a request it sends, text it writes for a
terminal or a shell, and what a test hands in. Each check lets through only what a list names, or
checks one property, and refuses everything else; only the person widens one. Why a check is there
stands here, and in a comment at its line only where this file does not say it.

- **A path opens only what lies below the real directory of its root.** `..` above the root is
  refused by its form; an absolute path is followed link by link until it enters the root, at
  most 32 links (`SYMLOOP_MAX` of POSIX); below the root no link is followed (`files/paths.ts`).
  A path comes from the call, so without this an agent could read or write any file the person
  can, through `..` or a link someone placed in the data directory.
- **No file is written through a link, and a root that only reads takes no write.** A rename
  replaces a link at its target, and a root takes a write only when `readOnly` is left out or
  `false` (`files/staging.ts`, `files/roots.ts`). So a link cannot turn a write into a write
  elsewhere, and the files a tool ships stay as shipped.
- **A root at a fixed path is an absolute path without NUL, and only reads**
  (`files/roots.ts`). adx writes into no directory of a package, and a relative path or a NUL
  would name another place than the one written.
- **A field of several roots takes only roots of the tool** (`tool/call.setup.ts`), so its path
  lands in a directory the tool declares and the call locates, never in one it does not know.
- **An `id()` field holds letters, digits, `-` and `_` only** (`core/schema.schema.ts`). Its
  value goes into a path or a URL, where `.` or `/` could lead out of a directory.
- **The names a tool gives have the form of their kind**: the tool, a root, a stored kind, a
  program, a variable, a version and the skill (`core/names.ts`, `tool/limits.ts`). Each form is
  a list of allowed signs, so `/`, `.`, `;` or a space never reaches a path, a command line or a
  header.
- **A program is found only at the absolute paths its tool declares**, where a regular file
  stands that the user may run (`program/declared.ts`, `node/run.ts`). Nothing is looked up in
  `PATH`, where an earlier directory could hold another program under the same name.
- **A run sees only the variables its handler names, each with a name a shell gives one**
  (`program/program.run.ts`, `node/run.ts`). No variable of the person, such as a token, reaches
  a program the handler did not hand it to.
- **A run reads and writes only inside its own fresh directory.** Each place of `inputs` and of
  `target` is relative, with no empty part, `.`, `..` or NUL, and none lies below another
  (`node/run.ts`); an argument is a text or a place of `runDir()`, without NUL
  (`program/program.run.ts`). So a value of the call cannot point a program at a file outside
  its run.
- **A run links in only a directory of a root that only reads, or one beside a program**
  (`program/program.run.ts`), so a program cannot change the tool's data past adx.
- **A run ends at its timeout and keeps at most its bytes**, and at most a mebibyte of each of
  stdout and stderr (`program/program.run.ts`, `program/limits.ts`). A program that hangs or
  writes without end cannot hold the call or fill its memory.
- **A request leaves only to a remote the tool lists** (`remote/line.ts`), through the mock a
  test gave for it, else through the network.
- **A URL from a variable names the host of the fallback or a host the tool lists, port and
  all** (`remote/address.ts`). An agent can set a variable per call, and the token goes with
  every request, so the host decides who reads the token.
- **A token travels only over https, or over http to the machine itself, and holds visible
  ASCII only** (`remote/address.ts`, `remote/limits.ts`). Plain http elsewhere would show the
  token on its way, and a line break in it would add a header to the request.
- **Each part of a path or a query of a request is one part of its URL** (`remote/address.ts`):
  it is encoded, and a part the URL parser would change, such as `..`, or a text that is not well
  formed, is refused. So a value of the call cannot move a request to another path of the server.
- **A public remote reads only https on port 443, with no user, at a public address, on every hop
  of a redirect** (`core/remote.ts`, `node/network.public.ts`). A host name is checked where the
  request connects, so no answer of a resolver gets past it. Of IPv6 only global unicast counts;
  of IPv4 every block of IANA's special-purpose registry and multicast is no public address. A
  URL a field names could otherwise reach the machine itself or a private network. A public
  remote has `get` alone (`remote/remote.ts`), so no call sends to a URL an agent picked, and a
  file field that takes an address reads it only through a public remote of the tool
  (`tool/call.setup.ts`).
- **Every response is bounded**: its time, its bytes as read and as decoded, and its redirects;
  a tool may only lower adx's highest values, an encoding outside the list is refused before the
  body is read, and a public read answers bytes or text only (`remote/limits.ts`,
  `node/network.ts`). A server that stalls or floods cannot hold the call, and a small
  compressed body cannot unpack without end.
- **While a call answers a refusal, every remote is blocked** (`core/call.ts`, `tool/through.ts`,
  `values/missing.ts`), so a source a step asks for its values sends no request where nothing was
  meant to change. The hold is recorded where the request is held back, once for the whole call
  and for each call around it (`core/call.listed.ts`), and read where adx runs a source
  (`values/ask.ts`). From then on, while a refusal is answered, no source in `values` of the call
  gives an issue values or lets a step carry a value, whether it caught the error of the hold,
  called a command that was held back, shares the request of another source, or sent none. The
  values of an enum without such a source come from its schema, so they still count. A live call
  can ask the server itself, so a hold by itself refuses none; where such a call is refused for a
  value, its issue still names no list a source answered after the hold (`values/outside.ts`).
  The record ends with its call: where a module of the author keeps the error of a hold, a live
  call around the held-back one, and a later call in the same process, get what the source makes
  of it as its own answer: the error, which refuses the call, or a list in its place, which the
  values are checked against.
- **A refusal names the values of a field only from a list adx holds without a request for it**
  (`core/issue.ts`, `values/outside.ts`, `values/missing.ts`, `command/runner.ts`,
  `command/runner.fields.ts`, `command/output.ts`, `command/argv.ts`): the list the check of the
  value read before a request of the call was held back, an enum without a source, the fields of
  an answer, the forms of `--output`, or what a source gave while every remote was blocked and
  before such a hold. No request is sent for it, a list a server gave may stand in it, and a list
  of more than 50 values stands in none. Only adx gives an issue its values: the parts an author
  hands `new Issue(…)` hold none.
- **What a source answers as a list is checked against the shape of its entries**
  (`values/ask.schema.ts`): a possible value has `value`, a text, and at most `description`, a
  text; an existing name is a text. Any other key or type is refused where the source runs, as a
  `DECLARATION`, and adx writes what the check read, never the entry itself. So no value under
  another key reaches a listing answer or an issue; the refusal names the key.
- **Text for a terminal escapes every control character but the line break and the tab**
  (`tool/text.ts`, `tool/limits.ts`, `command/escape.ts`). The property is the Unicode category
  Cc, so no value from a server, a file or a caller moves the cursor or rewrites what the person
  saw.
- **A message strikes each secret that reached the other side, and repeats no user or password
  of a URL** (`core/refused.said.ts`, `core/remote.ts`), since an answer may land in a log. A
  secret the other side wrote in another form, such as escaped for JSON, stays.
- **A step's command line quotes every word a shell would read as more than text**
  (`core/words.line.ts`, `core/limits.ts`). A word stays bare only when each of its characters
  stands in the list a POSIX shell, bash and zsh read as text; any other goes in single quotes,
  and a character that does not show, such as U+202E, as its bytes in `$'...'`. An agent runs the
  line word for word, so a value cannot become a second command, and the line shows what runs.
- **The form of MCP writes only the kinds of step it lists** (`mcp/step.ts`): a step to a
  command, to `schema`, and for the person. A step that lists is left out, and any other is
  answered as a bug, so no line for a shell reaches a caller that has none.
- **A step writes every option of adx it gives** (`command/line.ts`, `mcp/step.ts`): the options
  stand in one closed record, so a form that leaves out `dryRun` or `replace` does not compile.
  An agent runs a step word for word, so a preview cannot become a real write.
- **The test kit runs a command a tool names only as one plain call of that tool**
  (`core/words.ts`, `kit/probing.ts`). A pipe, a list, a redirect, an expansion or a line that
  shells read differently is a finding, never run.
- **`--input` refuses a key named `__proto__` at any depth, and stdin is read up to 1,048,576
  characters** (`command/runner.json.ts`, `core/limits.ts`). The key would set the prototype of an
  object Zod builds, and an endless stdin would hold the call.
- **An input refuses a key its schema does not name, a plain string with a control character or a
  line separator, and a kind of schema the checks cannot look into** (`core/schema.schema.ts`,
  `core/limits.ts`, `command/runner.schema.ts`). A key Zod drops or a line break nobody sees
  would carry a value the handler never checked; a map or a custom check is a `DECLARATION`
  error, never let through.
- **Under the test kit a request reaches only a mock the kit started, the machine itself
  included** (`remote/line.ts`, `core/limits.ts`, `program/served.ts`). A tool the kit runs as a
  program reaches only origins of the kit's form, and sends the kit's own token, never the token
  of its variable, since any caller can set the kit's variable. So a test never sends a token of
  its samples to a real server, nor reaches production through a tunnel on the machine.
- **Under the test kit a program runs only as its mock, unless the test names it**
  (`program/runs.ts`), so a test never starts a real program by accident.
- **A tool the kit runs as a program sees no variable of the person**: only `PATH`, its home and
  temporary directory in the kit's scratch, the kit's variables and those the test names
  (`node/program.ts`, `kit/limits.ts`).
- **The kit seeds only the roots of the tool, and only inside its scratch directory**
  (`tool/scene.ts`, `kit/program.ts`), and under the kit a root at an absolute place of its own
  lies in the scratch (`files/located.ts`). So a test never writes into the person's data or a
  directory of the tool.
- **`invoke` reads only `env`, `seed` and `mocks` of the samples it gets** (`tool/tool.ts`). A
  value beside them, such as a working directory or the programs a test lets run, which only
  `run()` takes, cannot change where a call of `invoke` runs, even from a caller without types.
- **The code holds no type assertion but `as const`** (`eslint.config.ts`, the rule
  `consistent-type-assertions` of typescript-eslint with `assertionStyle: 'never'`). An
  assertion tells the type checker a type it did not prove, so every check that rests on a type
  would rest on the author's word. The rule lets through `as const` and the files of `tests/`,
  `proto/`, `mocks/`, `eslint/` and the config itself, where a test calls adx as a caller without
  types does; only the person adds a directory to that list.
- **No TypeScript file of the repository writes `any` as a type** (`eslint.config.ts`, the rule
  `no-explicit-any` of typescript-eslint). A value of type `any` passes every check of the type
  checker, so the lines that hold it are checked by nobody. An agent writes tests and examples as
  well as code, so the rule holds for `tests/`, `proto/`, `mocks/`, `eslint/` and the config too;
  where no type is known, `unknown` stands. The rule lets through no file; only the person adds one.
- **No value of type `any` flows on in the code** (`eslint.config.ts`, the rules
  `no-unsafe-assignment`, `no-unsafe-argument`, `no-unsafe-return`, `no-unsafe-member-access` and
  `no-unsafe-call` of typescript-eslint). A library or the runtime types some values `any`, such as
  the answer of `JSON.parse` or a chunk of a Node stream, and such a value passes every check of
  the type checker wherever it goes next; so it is typed `unknown` where it enters, or asked. A
  chunk of stdin or of a response is asked at run time, and one that is no bytes ends the call as
  `INTERNAL_ERROR` (`node/bytes.ts`). The rules let through the files of `tests/`, `proto/`,
  `mocks/`, `eslint/` and the config itself, as the rule on assertions does; only the person adds
  a directory to that list.
- **A sealed class keeps the form that makes it a seal** (`eslint.config.ts`, the rule
  `sealedfile` of `eslint/sealedfile.ts`). In a class of a `<job>.sealed.ts` file every member of
  an instance that holds data is a `#` field, whether it is written as a field, as a parameter of
  the constructor or as an index signature, and no interface or namespace merges with the class,
  in its file or by a module augmentation in another, so every member comes from its body. The
  class has no public static member, is no abstract class and extends only a sealed class of its
  file; it and its prototype are frozen below it, only its file makes one with `new`, and it
  leaves the file as a type only. So no value leads to its maker or to a reader through its
  `constructor`. A type parameter that no member an author sees names carries `in` or `out`, or
  `in out` where no member names it, since a declaration file holds no type of a private field and
  an author's compiler would compare nothing. Outside the file that declares a sealed class,
  another sealed file included, no type guard or assertion names that class, alone or beside
  others in a union, an intersection, a tuple, a type argument or the constraint of a type
  parameter; no code calls such a guard unless that file declares it; and no code names a member
  of a value whose type is that class, alone, in a union or an intersection, or as the constraint
  of a type parameter, by `.`, `?.`, a key in brackets or a key of a destructuring pattern, since
  a plain object can carry a member of the same name. Only the file reads its private field. Outside every sealed file no class takes the form of a sealed class.
  The rule checks how a class is written and read, so no list fits; it holds for every directory
  of the code and lets through the files of `tests/`, `proto/`, `mocks/`, `eslint/` and the config
  itself, as the rule on assertions does; only the person adds a directory to that list.
- **A rule of the lint is switched off by `eslint.config.ts` at the root alone**
  (`eslint.config.ts`, `eslint/lint.ts`). `noInlineConfig` holds for every TypeScript file, so a
  comment that switches a rule off leaves the finding and is reported as a warning. `pnpm run lint`
  lints through ESLint's class `ESLint`, which reads no file of suppressions such as
  `eslint-suppressions.json`, wherever it lies; it names the config by its place, so a second
  `eslint.config.ts` in a directory below the root changes no rule; and it fails on any error and
  any warning. An agent that meets a finding could otherwise switch it off in place of fixing it.
  The runner lints the TypeScript files git lists, tracked or new and not ignored, so a file git
  ignores and does not track is not linted, whichever ignore file names it; such a file reaches no
  commit, so leaving it out weakens no judgement. A tracked file is linted wherever it lies.
  CI runs `pnpm run lint`; ESLint's command line, which an editor or a hook starts, still reads a
  file of suppressions and the config nearest each file, and judges no commit.
