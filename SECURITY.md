# Security

Six documented supply chain attacks on GitHub Actions between 2024 and 2026 follow one
pattern. Something the workflow depends on is replaced, and the workflow hands it a
token. These are the rules this repository follows, and each one also stands as a
comment at the line where it acts: in a workflow, in `pnpm-workspace.yaml`, in
`.github/dependabot.yml`, in `docs/.vitepress/config.ts`, in `tests/api/docs.api.spec.ts`, in
`tests/e2e/docs.e2e.spec.ts`, in `tests/utils/judge.sandbox.ts` or in `CONTRIBUTING.md`.
The settings of the organization honeyglass act on GitHub, not in a file of this repository:
the two rulesets, the workflow token's default, the pinning by commit id and pull requests by
GitHub Actions. The program `organization` of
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
- **The docs workflow uses a skill the repository does not hold.** Two of its steps hand over to
  Anthropic's skill doc-coauthoring, text that steers a Claude Code session on a person's machine.
  Each person fetches its one file at the commit id CONTRIBUTING.md names, reads it, and keeps it
  out of git; nothing of it is committed, and no job of CI uses it. That copy is the one
  exception to "never copied": Claude Code refuses a commit id for the marketplace
  `anthropic-agent-skills`, whose plugin brings the skill, and updates that plugin in the
  background, and the skill's folder holds no license that would let the repository take the file.
- **`permissions: contents: read` stands at the top of every workflow.** A token that
  cannot write cannot push, tag or publish a release.
  The organization's default for the token is read as well, and no repository can choose
  write instead, so a workflow that lacks the line still gets a token that cannot write.
  A job's own `permissions` replace the line for that job, and one job's token can write: in
  `dependabot-rerun.yml` the job `find` holds `actions: read` and `pull-requests: read`, and the
  job `rerun` holds `actions: write` and `pull-requests: read`, for the reason the bullet on that
  workflow below gives. In `dependabot-auto-merge.yml` the job `check` reads contents, pull
  requests and checks (`contents: read`, `pull-requests: read`, `checks: read`), and in
  `dependabot-rerun-state.yml` the job `rerun-state` holds `actions: read` alone, for the
  reason the bullet on that workflow below gives.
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
- **The docs site takes `GITHUB_SHA` from a job's environment only as a commit id.**
  `docs/.vitepress/config.ts` puts it into the site's nav, which renders its text as HTML; the
  build fails when it is set to anything but 40 lowercase hex digits.
- **A page of the docs site is source.** VitePress compiles each page as a Vue component, and the
  site's plugins read it too, so a change to a page is read as a change to code.
  `tests/api/docs.api.spec.ts` keeps the pages plain: it lets through only what today's pages
  hold, their kinds of Markdown, the study's table as HTML and a frontmatter of plain lines, and
  refuses each form it knows to run or to read another file. It does not prove a page inert. The
  job that builds the site has a read-only token and no secret, so a page can change only the site
  it builds. A local build of a page no test has seen runs what the page holds.
- **A page's calls run in the test, which is no sandbox.** `tests/e2e/docs.e2e.spec.ts` runs each
  call of a page's `console` blocks. It starts no shell, and only the repository's own programs: a
  tool of `proto/` the page names, adx's own `adxcheck` over such a tool, and `jq`. The forms keep
  a call to what today's pages show: a list of adxcheck's subcommands and options, a jq filter of
  fields, brackets, commas, pipes, `//` and `keys`, so a filter reads no file, at most one variable
  the tool declares and none the test sets, and `cat` of a file below the test's home, which the
  test opens itself and follows no link out of. HOME is a scratch directory, and `ADX_MOCKS_ONLY`
  keeps a tool's requests and programs that go through adx's kit to its mocks. Within the forms, a
  call's arguments and its one variable are the page's and reach the program as written: a path
  among them, or inside `--input` JSON, reaches the tool, which reads or writes where it says; a
  variable or an option may move a root anywhere. A page is source: what limits the harm of a page
  in CI is the job, with its read-only token and no secret.
- **The judge of a page's task runs a file a model wrote only inside macOS's sandbox.**
  `node tests/utils/judge.ts <page> <example> <transcript>`, the one way the docs workflow hands a
  model's file to the judge, typechecks the answer and runs it through adxcheck, each under
  `sandbox-exec` with the profile in `tests/utils/judge.sandbox.ts`; it never falls back to a plain
  run, and refuses the answer on another system or where the sandbox cannot be applied. The
  profile denies by default and allows what Node needs, each rule with its reason: to start this
  one Node and no second process, to read its own libraries, the system volume, the repository's
  parts an answer imports and the judge's scratch directory, to stat the directories above them, to
  write in the session of its call, and to read sysctl values. Measured on macOS 27 with Node
  24.21, each with a planted answer through that command line: the run could not read or stat a
  file outside those paths, write outside its session, start a process, signal one, open a
  socket, resolve a name or ask a Mach service. The command line judges an answer only when the
  page's own example passes in the same sandbox, and else refuses without running the answer.
  Since the sandbox has no network, a page whose example talks to the kit's server on 127.0.0.1
  cannot be judged there: today that is `docs/guides/program.md`, so 15 of the 16 pages that
  teach building can be. `man sandbox-exec` calls the command deprecated. The model that writes the answer starts with options that take its tools away
  (CONTRIBUTING.md); their preflight on Claude Code 2.1.345 showed no tool and no MCP server. The
  judge reads that model's transcript and refuses an answer from a run that had a tool, an MCP
  server or a tool call, or tried one: it detects after the run and keeps such an answer from
  being judged and run; it does not undo what such a run did. The function `judge()` that the
  tests import runs plainly whatever its caller passes, as the other tests run the repository's
  programs: CI runs no model, and in `pnpm test` it runs only the pages' examples and the test's
  own answers. The verdict is a program's: it holds the typecheck and the rules adxcheck probes,
  and for a test file the names of conformance's subtests, which a file can fake.
- **The skill adx ships steers the agent of every developer who installs it.**
  `.claude/skills/adx/` is text a coding agent follows in a developer's project, so a change to it
  is read as a change to code. `tests/api/docs.api.spec.ts` holds every word of it that names a
  Markdown file or a path in `node_modules/` to `node_modules/@honeyglass/adx/docs/`, one of its
  pages there, or a file on a list only the person adds to; it does not judge the text. The skill is
  written and tested with Anthropic's skill-creator, a plugin each person installs, which the
  repository neither ships nor pins. Its test runs start a model that writes and runs code with
  that person's rights, in a project outside the repository and never in CI; nothing sandboxes
  them, unlike the judge of a page's task.
- **Only the person changes a default branch or a tag.** Two rulesets of the organization
  honeyglass cover every repository, a new one included: `main: only the person` refuses a push,
  a force push and a deletion on the default branch, and `tags: only the person` refuses
  creating, moving and deleting a tag. Only an organization admin bypasses them; the GitHub App
  honeyglass-dependabot-auto-merge bypasses the first one through a pull request only, in the
  repositories the person installed it on. Otherwise a stolen token with write access, or a
  workflow whose token can write, could put code on the default branch or move a tag to other
  code, and every workflow that pins it would run that code.
- **Dependabot moves the pins forward weekly, within their major version.** A pin nobody
  updates rots, and a rotten pin is an action that no longer gets its fixes. `ignore` in
  `.github/dependabot.yml` keeps the version updates of actions and packages from proposing a
  major version, because a direct dependency's major version never merges by itself and the
  person raises one by hand when it is needed. A security update comes only for an npm package
  and is not held to this: GitHub raises no alert for an action pinned by commit id.
- **Dependabot answers an alert with a pull request at once.** With Dependabot alerts and
  security updates, two settings the person turns on for each repository on GitHub, Dependabot
  opens a pull request as soon as GitHub reports a known vulnerability in an npm package of
  `pnpm-lock.yaml` and a fixed version exists, outside the weekly schedule and without the
  three days a version update waits, so the fix does not wait for the week. CI's frozen
  install still refuses a version younger than three days, so a fix that young fails CI, and
  `dependabot-rerun.yml` runs CI again once, at its first daily run after three days have
  passed since the commit reached GitHub.
  `dependabot-auto-merge.yml` judges it by its lockfile, as it judges a version update.
- **The merge app merges only what the check of dependabot-auto-merge lets through.**
  `dependabot-auto-merge.yml` runs two jobs, and only the second gets a secret: the key of the
  GitHub App honeyglass-dependabot-auto-merge, a Dependabot secret that only a workflow
  Dependabot starts can read. The job `check` runs the check's npm code with the job's read-only
  token and no secret. It lets a pull request through only when Dependabot opened it against
  the default branch and pushed its one verified commit, the commit changes nothing but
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
  on it and whose provenance, when it has one, names the same source repository, or else whose
  version has been public for 14 days.
  A direct dependency's major version waits for the person, and by npm's caret range so do its
  0.x minor and 0.0.x versions, such as 0.3.1 to 0.4.0 and 0.0.3 to 0.0.4; so do its move from
  or to a prerelease, also `1.2.3-rc.1` to `1.2.3-rc.2`, a sub-dependency's major and a new
  package under a package whose own version stays, a new package that the registry does not
  serve with the lockfile's integrity or that is younger than 14 days without the maintainers
  and source of the package that depends on it, a dependency a `package.json` starts to use, a
  version that moves down and an update of a GitHub Action.
  For the packages new to a pull request's lockfile the check reads registry.npmjs.org, as only
  the registry tells whether a new package has the maintainers and source of the package that
  depends on it or has been public for 14 days. Those reads go to registry.npmjs.org alone, as
  GET requests without a token that follow no redirect, at most 50 versions, 100 MiB an answer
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
- **A failed run of a Dependabot pull request runs again once, after three days.**
  `dependabot-rerun.yml` is scheduled once a day and can be started by hand, and runs two jobs,
  neither with a secret. In a public repository such as this one, GitHub disables a scheduled
  workflow after 60 days without activity; then no re-run comes until the person turns it on
  again with `gh workflow enable dependabot-rerun.yml -R honeyglass/adx`.
  The job `find` runs npm code and reads every open pull request of the repository, one from a
  fork included, with a token that cannot write. It holds `pull-requests: read`, to list the
  open pull requests, and `actions: read`, to list the runs of the open Dependabot pull
  requests; the second right also reads what the bullet on `dependabot-rerun-state.yml` below
  lists. Every version in a commit was published before the commit reached GitHub, which is
  when its first run was created, so three days later the release age can no longer refuse it.
  At its first daily run after that, `find` names each run of an open Dependabot pull request
  against the default branch that concluded `failure` on its first attempt, started before that
  moment, and was created in the last 30 days. Once every other run of the commit passed, one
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
  branch. So a run of a merged pull request or of an earlier head is never re-run, whatever
  `find` named. `gh`'s `--jq` keeps the logins, events and commit ids alone, so no title, branch
  name or text from outside reaches the shell. A re-run keeps its run's actor, event and commit,
  so it runs with Dependabot's privileges and `check` judges the same commit again. It also runs
  the workflow and its pins as they stood at its first run: a pull request opened before a pin
  moved is judged by the code it was first judged by.
- **A Dependabot pull request shows when its re-runs are off.** In a public repository GitHub
  turns a scheduled workflow off after 60 days without activity, and then the rerun workflow,
  which runs CI again once a young fix is three days old, re-runs nothing and cannot report it.
  On each Dependabot pull request `.github/workflows/dependabot-rerun-state.yml` runs the action
  `honeyglass/actions/dependabot-auto-merge/rerun-state`, which reads that workflow's state and
  fails unless GitHub names it `active`. Its one job's token holds `actions: read` alone, the
  right GitHub lists for reading the state. The same right also reads every workflow, run and job
  of the repository with their logs, artifacts and caches, its concurrency groups, its
  environments with their branch policies and protection rules, and the OIDC subject claim
  customization. So the right stands in a workflow of its own, whose job runs `gh` alone, and the
  check job, which runs npm code, does not get it.
- **The package manager is pinned by hash.** `packageManager` in `package.json` names
  pnpm with the sha512 of its tarball, and Corepack, which ships with Node, refuses a
  download whose hash differs. No action installs pnpm: the one that would reads the
  version and drops the hash. The hash was checked against the integrity record the
  registry keeps for that version.
- **Dependencies install frozen and three days late.** `pnpm install --frozen-lockfile`
  refuses when the lockfile and `package.json` disagree, and every package in the
  lockfile carries its integrity hash. `minimumReleaseAge` in `pnpm-workspace.yaml`
  keeps pnpm from resolving a version younger than three days, and Dependabot waits the
  same three days before it opens a pull request for a version update, because a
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
