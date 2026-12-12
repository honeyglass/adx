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
