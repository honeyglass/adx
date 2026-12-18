/**
 * The directories of one call: where each root of its tool lies, and the call a handler reads in.
 *
 * Located, Moved: the roots of one call, and a root the call moved, by its option.
 * within, located: runs the work of a call, and the call whose files a handler reads now.
 * seedDirectories: the directory of each root nobody moved, where the test kit copies its seed.
 * Located.placed: the issues of a refusal, each one at a root with the directory of the root.
 *
 * A handler reads a file through its root alone, such as home.file(...).text(limit), with no call
 * at hand, so each call keeps its roots among the values of the call that runs.
 *
 * @example const issues = new Located(spec, surroundings, { home: '/tmp/h' }, ['name']).issues();
 */
import { shown, trySync$ } from '@honeyglass/utils/ts';
import {
  actionOfIssue,
  declaration,
  entered,
  factsOf,
  inDirectory,
  invalidInput,
  nameIssue,
  NOTHING_CHANGED,
  pathErrorOf,
  Refused,
  refusedWith,
  saidAnew,
  rootOf,
  systemRefused,
  UNKNOWN_STATE,
  valueOf,
} from '#core';
import type { Disk, Issue, Network, PathError, Root, Scope, Surroundings } from '#core';
import { fixedPathOf, followsCwd, placeOf, shippedIssue } from './roots.ts';
import type { Place } from './roots.ts';
import { rootNotFound } from './issues.ts';

export type Moved = { option: string; directory: string };

/** The tool's name, for the default directory `~/.<name>`, and the roots it lists. */
type Tool = { name: string; roots: readonly Root[] };

type Env = Extract<Place, { kind: 'env' }>;

/** `moved` is set for a root whose variable or option named its directory. */
type Where = { directory: string; moved: boolean };

/**
 * @param call - the roots of the call
 * @param work - the call, which reads and writes files through its roots
 * @returns what the work answers; its error is thrown as it came
 */
export function within<Returned>(call: Located, work: () => Promise<Returned>): Promise<Returned> {
  return entered(call.scope, Located, call, work);
}

/** @returns the call of a tool that runs, or undefined while none runs */
export function running(): Located | undefined {
  const call = valueOf(Located);
  return call instanceof Located ? call : undefined;
}

/** @throws a bug refusal, DECLARATION, for a file used while no call of its tool runs */
export function located(): Located {
  const call = valueOf(Located);
  if (call instanceof Located) return call;
  const issue = declaration.issue('a file of a root was used while no call of its tool ran');
  throw refusedWith([issue], UNKNOWN_STATE);
}

export class Located {
  readonly disk: Disk;
  /** The parser of the call, which checks an address a field names as its requests would. */
  readonly network: Network;
  readonly scope: Scope;
  /** The top fields of the command that runs, where a file may stand beside its own root. */
  readonly fields: readonly string[];
  readonly #tool: Tool;
  readonly #around: Surroundings;
  /** The value of each root option the call gave, by the name of the root. */
  readonly #given: Readonly<Record<string, string>>;

  constructor(
    tool: Tool,
    around: Surroundings,
    given: Readonly<Record<string, string>>,
    fields: readonly string[],
  ) {
    this.disk = around.disk;
    this.network = around.network;
    this.scope = around.scope;
    this.fields = fields;
    this.#tool = tool;
    this.#around = around;
    this.#given = given;
  }

  /**
   * @param root - a root of the tool
   * @returns its directory, which a default envDir directory need not have yet
   * @throws a refusal ROOT_NOT_FOUND at the root for a directory that is not there, whatever used
   * the root, DECLARATION for a root the tool does not list
   */
  directoryOf(root: Root): Where {
    const where = this.#whereOf(root);
    if ('directory' in where) return where;
    // A root is found before any file is written, so nothing was changed yet. The directory of a
    // root at a fixed path is the tool's own, whatever use meets it.
    const placed = actionOfIssue(where) === 'bug' ? where : shippedIssue(root, where.at(root));
    throw refusedWith([placed], NOTHING_CHANGED, systemCauses.get(where));
  }

  /**
   * A moved directory is checked before the call runs, so a wrong one never stands in a step; a
   * marker is looked for only when its root is used, since a command may not need it. A refusal
   * of a root itself stands at the root, here as at its use.
   *
   * @returns one issue at the root per root the call moved to a directory that is not there,
   * ROOT_NOT_FOUND, or whose directory the system refuses, SYSTEM_REFUSED; and INVALID_INPUT at the
   * seed of a root a test seeded and the call moved, whatever moved it, since the kit filled the
   * directory the root has unmoved
   */
  issues(): Issue[] {
    const seeded = this.#around.seeded ?? [];
    return this.#movedRoots().flatMap(root => {
      const where = this.#whereOf(root);
      const unseeded = seeded.includes(root.name) ? [unseededIssue(root)] : [];
      if ('directory' in where) return unseeded;
      return [actionOfIssue(where) === 'bug' ? where : where.at(root), ...unseeded];
    });
  }

  /**
   * A handler gets no path of a root, so adx writes the directory where the issue is shown. A root
   * whose directory the call cannot find keeps the message as it came.
   *
   * @param issues - the issues of a refusal of the call
   * @returns each issue at a root with the directory of the root at the end of its message
   * @throws a bug refusal, DECLARATION, for an issue at a root the tool does not list
   */
  placed(issues: readonly Issue[]): Issue[] {
    return issues.map(issue => {
      const root = rootOf(issue);
      if (root === undefined) return issue;
      const where = this.#whereOf(root);
      if ('directory' in where) return inDirectory(issue, shown(where.directory));
      if (actionOfIssue(where) === 'bug') throw refusedWith([where], UNKNOWN_STATE);
      return issue;
    });
  }

  /**
   * Only a root from envDir moves, so no marker is looked for here.
   *
   * @returns each root the call moved, with its directory, for the commands adx names
   */
  moved(): Moved[] {
    return this.#movedRoots().flatMap(root => {
      const where = this.#whereOf(root);
      return 'directory' in where && where.moved
        ? [{ option: root.name, directory: where.directory }]
        : [];
    });
  }

  // Each root from envDir whose directory the option or the variable of the call names.
  #movedRoots() {
    return this.#tool.roots.filter(root => {
      const place = placeOf(root);
      return place?.kind === 'env' && this.#named(root, place) !== undefined;
    });
  }

  // A root the tool does not list has no option, so the call could not have moved it.
  #whereOf(root: Root): Where | Issue {
    const place = placeOf(root);
    if (this.#tool.roots.includes(root) === false || place === undefined) {
      const message = `the root ${root.name} is not in the roots of ${this.#tool.name}`;
      return declaration.issue(message);
    }
    if (place.kind === 'cwd') return { directory: this.#around.cwd, moved: false };
    if (place.kind === 'fixed') return this.#fixedDirectory(root, place.path);
    if (place.kind === 'marker') return this.#marked(root, place.file);
    return this.#envDirectory(root, place);
  }

  // An empty, relative or missing directory is refused, never replaced by the default, so a call
  // meant for another directory never lands in the real data.
  #envDirectory(root: Root, place: Env): Where | Issue {
    const named = this.#named(root, place);
    if (named === undefined) return this.#defaultOf(root, place);
    const directory = absoluteOf(named.directory, this.#around);
    if (directory === undefined) {
      return rootNotFound.issue(`${named.by} names ${shown(named.directory)}, no absolute path`);
    }
    const said = `${named.by} names ${shown(named.directory)}`;
    // a definition, from POSIX: NUL ends every path, so the directory names none
    if (directory.includes('\0')) return invalidInput.issue(`${said}, no path`);
    const entry = trySync$(() => {
      const real = this.disk.real(directory);
      return real === undefined ? undefined : this.disk.entry(real);
    });
    if (entry.error !== null)
      return refusedBy(entry.error, error => `${said}, and ${failed(error)}`);
    if (entry.data !== 'directory') return rootNotFound.issue(`${said}, and no directory is there`);
    return { directory, moved: true };
  }

  // A fixed directory is the tool's own, such as one its package ships, so it lies where it is in a
  // test too; one that is not there is refused at its use, as a moved directory is at the start.
  // An author may write it as text from import.meta.dirname, often up with `..`, which join takes
  // out, so a message names the directory as the person finds it. The use takes a path only as the
  // start check does, since invoke runs none: a relative path would be read from the working
  // directory of the process, and a NUL would break the system call.
  #fixedDirectory(root: Root, from: string | URL): Where | Issue {
    const written = fixedPathOf(root, from, this.disk);
    if (typeof written !== 'string') return written;
    const path = this.disk.join(written, '.');
    const said = `the root ${root.name} lies at ${shown(path)}`;
    const entry = trySync$(() => {
      const real = this.disk.real(path);
      return real === undefined ? undefined : this.disk.entry(real);
    });
    if (entry.error !== null)
      return refusedBy(entry.error, error => `${said}, and ${failed(error)}`);
    if (entry.data !== 'directory') return rootNotFound.issue(`${said}, and no directory is there`);
    return { directory: path, moved: false };
  }

  // The option wins over the variable; an empty variable names a directory too, and is refused.
  #named(root: Root, place: Env) {
    const option = Object.hasOwn(this.#given, root.name) ? this.#given[root.name] : undefined;
    if (option !== undefined) return { directory: option, by: `--${root.name}` };
    const variable = this.#around.env[place.variable];
    return variable === undefined ? undefined : { directory: variable, by: place.variable };
  }

  // A test keeps a root at an absolute place of its own inside its scratch directory. A name builds
  // the directory only in its form, so it climbs out of none: invoke runs no start check, and the
  // test kit seeds a directory before the call checks the tool.
  #defaultOf(root: Root, place: Env): Where | Issue {
    const unnamed = place.location === undefined ? nameIssue('tool', this.#tool.name) : undefined;
    if (unnamed !== undefined) return unnamed;
    const location = place.location ?? `~/.${this.#tool.name}`;
    const directory = absoluteOf(location, this.#around);
    if (directory === undefined) {
      const message = `the root ${root.name} lies at ${shown(location)}, no absolute path`;
      return declaration.issue(message);
    }
    const { confined } = this.#around;
    if (confined === undefined || location.startsWith('~')) return { directory, moved: false };
    const placed = { directory: this.disk.join(confined, `roots/${root.name}`), moved: false };
    return nameIssue('root', root.name) ?? placed;
  }

  #marked(root: Root, file: string): Where | Issue {
    const top = this.#topOfWalk();
    const { cwd } = this.#around;
    let directory = cwd;
    const said = (error: PathError) =>
      `${failed(error)} at ${shown(directory)}, on the way from ${shown(cwd)} up to a directory that holds ${shown(file)}`;
    for (;;) {
      const at = this.disk.join(directory, file);
      const entry = trySync$(() => this.disk.entry(at));
      if (entry.error !== null) return refusedBy(entry.error, said);
      if (entry.data !== undefined) break;
      const parent = this.disk.parent(directory);
      const above = top !== undefined && this.disk.within(parent, top) === false;
      if (parent === directory || above) {
        const message = `no directory from ${shown(this.#around.cwd)} up holds ${shown(file)}`;
        return rootNotFound.issue(message);
      }
      directory = parent;
    }
    return { directory, moved: false };
  }

  // Under the test kit the walk stays in the scratch directory, or in the working directory the
  // test names, which lies outside it: above either lie the person's directories.
  #topOfWalk() {
    const { confined, cwd } = this.#around;
    if (confined === undefined) return undefined;
    return this.disk.within(cwd, confined) ? confined : cwd;
  }
}

const unseededIssue = (root: Root) =>
  invalidInput.at(
    ['seed', root.name],
    `the root ${root.name} lies in a directory the call names, which the kit does not fill: seed that directory yourself`,
  );

/**
 * A system error on the way to the directory of a root, such as a directory above it without the right
 * to enter, is the person's to fix; the message names the directory the call named, or the working
 * directory a marker is looked for from, never a directory a handler could not see otherwise.
 *
 * @param error - what the disk threw
 * @param said - the message of its system error
 * @returns SYSTEM_REFUSED
 * @throws the error as it came when it is no system error on a path
 */
function refusedBy(error: Error, said: (error: PathError) => string): Issue {
  const system = pathErrorOf(error);
  if (system === undefined) throw error;
  const issue = systemRefused.issue(said(system));
  // The cause names no directory, since a handler can take this refusal at a marker; the error stays
  // whole behind it, for the answer of a bug.
  const failure = `${system.syscall} failed with ${system.code}`;
  systemCauses.set(issue, saidAnew(failure, system, error));
  return issue;
}

/** The cause of each issue of a start check that says a system error, by the issue. */
const systemCauses = new WeakMap<Issue, Error>();

const failed = (error: PathError) => `${error.syscall} failed with ${error.code}`;

/**
 * A marker and cwd follow the working directory, so their seed lies there; a root from envDir
 * lies in the scratch directory of the call, and one at a fixed path where it is.
 *
 * @param tool - the name of the tool and its roots
 * @param around - the home directory and the working directory of the call
 * @param seeded - the names of the roots a test seeds
 * @returns each of those roots with the directory of it that nobody moved, undefined for one that
 * is not there
 * @throws any other refusal of a directory, such as DECLARATION for a location with no place
 */
export function seedDirectories(tool: Tool, around: Surroundings, seeded: readonly string[]) {
  const call = new Located(tool, { ...around, env: {} }, {}, []);
  return tool.roots
    .filter(root => seeded.includes(root.name))
    .map(root => ({ root, directory: followsCwd(root) ? around.cwd : foundIn(call, root) }));
}

const ROOT_NOT_FOUND = factsOf(rootNotFound).code;

function foundIn(call: Located, root: Root) {
  const found = trySync$(() => call.directoryOf(root).directory);
  if (found.error === null) return found.data;
  const missing = found.error instanceof Refused && found.error.issues.every(isMissing);
  if (missing) return undefined;
  throw found.error;
}

const isMissing = (issue: Issue) => issue.code === ROOT_NOT_FOUND;

// `~` is the home directory of the call; a path neither absolute nor from `~` has no place.
function absoluteOf(path: string, around: Surroundings) {
  if (path === '~') return around.home;
  if (path.startsWith('~/')) return around.disk.join(around.home, path.slice(2));
  return around.disk.isAbsolute(path) ? path : undefined;
}
