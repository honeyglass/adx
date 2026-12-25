import { shown, trySync$ } from '@honeyglass/utils/ts';
import { actionOfIssue, declaration, entered, factsOf, inDirectory, invalidInput, nameIssue, NOTHING_CHANGED, pathErrorOf, Refused, refusedWith, saidAnew, rootOf, systemRefused, UNKNOWN_STATE, valueOf, } from '#core';
import { fixedPathOf, followsCwd, placeOf, shippedIssue } from "./roots.js";
import { rootNotFound } from "./issues.js";
export function within(call, work) {
    return entered(call.scope, Located, call, work);
}
export function running() {
    const call = valueOf(Located);
    return call instanceof Located ? call : undefined;
}
export function located() {
    const call = valueOf(Located);
    if (call instanceof Located)
        return call;
    const issue = declaration.issue('a file of a root was used while no call of its tool ran');
    throw refusedWith([issue], UNKNOWN_STATE);
}
export class Located {
    disk;
    network;
    scope;
    fields;
    #tool;
    #around;
    #given;
    constructor(tool, around, given, fields) {
        this.disk = around.disk;
        this.network = around.network;
        this.scope = around.scope;
        this.fields = fields;
        this.#tool = tool;
        this.#around = around;
        this.#given = given;
    }
    directoryOf(root) {
        const where = this.#whereOf(root);
        if ('directory' in where)
            return where;
        const placed = actionOfIssue(where) === 'bug' ? where : shippedIssue(root, where.at(root));
        throw refusedWith([placed], NOTHING_CHANGED, systemCauses.get(where));
    }
    issues() {
        const seeded = this.#around.seeded ?? [];
        return this.#movedRoots().flatMap(root => {
            const where = this.#whereOf(root);
            const unseeded = seeded.includes(root.name) ? [unseededIssue(root)] : [];
            if ('directory' in where)
                return unseeded;
            return [actionOfIssue(where) === 'bug' ? where : where.at(root), ...unseeded];
        });
    }
    placed(issues) {
        return issues.map(issue => {
            const root = rootOf(issue);
            if (root === undefined)
                return issue;
            const where = this.#whereOf(root);
            if ('directory' in where)
                return inDirectory(issue, shown(where.directory));
            if (actionOfIssue(where) === 'bug')
                throw refusedWith([where], UNKNOWN_STATE);
            return issue;
        });
    }
    moved() {
        return this.#movedRoots().flatMap(root => {
            const where = this.#whereOf(root);
            return 'directory' in where && where.moved
                ? [{ option: root.name, directory: where.directory }]
                : [];
        });
    }
    #movedRoots() {
        return this.#tool.roots.filter(root => {
            const place = placeOf(root);
            return place?.kind === 'env' && this.#named(root, place) !== undefined;
        });
    }
    #whereOf(root) {
        const place = placeOf(root);
        if (this.#tool.roots.includes(root) === false || place === undefined) {
            const message = `the root ${root.name} is not in the roots of ${this.#tool.name}`;
            return declaration.issue(message);
        }
        if (place.kind === 'cwd')
            return { directory: this.#around.cwd, moved: false };
        if (place.kind === 'fixed')
            return this.#fixedDirectory(root, place.path);
        if (place.kind === 'marker')
            return this.#marked(root, place.file);
        return this.#envDirectory(root, place);
    }
    // An empty value, a relative path or a missing directory is refused, never replaced by the
    // default, so a call meant for another directory never lands in the real data.
    #envDirectory(root, place) {
        const named = this.#named(root, place);
        if (named === undefined)
            return this.#defaultOf(root, place);
        const directory = absoluteOf(named.directory, this.#around);
        if (directory === undefined) {
            return rootNotFound.issue(`${named.by} names ${shown(named.directory)}, no absolute path`);
        }
        const said = `${named.by} names ${shown(named.directory)}`;
        // A definition, from POSIX: NUL ends every path.
        if (directory.includes('\0'))
            return invalidInput.issue(`${said}, no path`);
        const entry = trySync$(() => {
            const real = this.disk.real(directory);
            return real === undefined ? undefined : this.disk.entry(real);
        });
        if (entry.error !== null)
            return refusedBy(entry.error, error => `${said}, and ${failed(error)}`);
        if (entry.data !== 'directory')
            return rootNotFound.issue(`${said}, and no directory is there`);
        return { directory, moved: true };
    }
    // The start checks the path too, but the test kit's invoke runs no start check.
    #fixedDirectory(root, from) {
        const written = fixedPathOf(root, from, this.disk);
        if (typeof written !== 'string')
            return written;
        const path = this.disk.join(written, '.');
        const said = `the root ${root.name} lies at ${shown(path)}`;
        const entry = trySync$(() => {
            const real = this.disk.real(path);
            return real === undefined ? undefined : this.disk.entry(real);
        });
        if (entry.error !== null)
            return refusedBy(entry.error, error => `${said}, and ${failed(error)}`);
        if (entry.data !== 'directory')
            return rootNotFound.issue(`${said}, and no directory is there`);
        return { directory: path, moved: false };
    }
    #named(root, place) {
        const option = Object.hasOwn(this.#given, root.name) ? this.#given[root.name] : undefined;
        if (option !== undefined)
            return { directory: option, by: `--${root.name}` };
        const variable = this.#around.env[place.variable];
        return variable === undefined ? undefined : { directory: variable, by: place.variable };
    }
    // The names are checked here too: the test kit's invoke runs no start check, and the kit seeds a
    // directory before the call checks the tool.
    #defaultOf(root, place) {
        const unnamed = place.location === undefined ? nameIssue('tool', this.#tool.name) : undefined;
        if (unnamed !== undefined)
            return unnamed;
        const location = place.location ?? `~/.${this.#tool.name}`;
        const directory = absoluteOf(location, this.#around);
        if (directory === undefined) {
            const message = `the root ${root.name} lies at ${shown(location)}, no absolute path`;
            return declaration.issue(message);
        }
        const { confined } = this.#around;
        if (confined === undefined || location.startsWith('~'))
            return { directory, moved: false };
        const placed = { directory: this.disk.join(confined, `roots/${root.name}`), moved: false };
        return nameIssue('root', root.name) ?? placed;
    }
    #marked(root, file) {
        const top = this.#topOfWalk();
        const { cwd } = this.#around;
        let directory = cwd;
        const said = (error) => `${failed(error)} at ${shown(directory)}, on the way from ${shown(cwd)} up to a directory that holds ${shown(file)}`;
        for (;;) {
            const at = this.disk.join(directory, file);
            const entry = trySync$(() => this.disk.entry(at));
            if (entry.error !== null)
                return refusedBy(entry.error, said);
            if (entry.data !== undefined)
                break;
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
    // test names: above either lie the person's directories.
    #topOfWalk() {
        const { confined, cwd } = this.#around;
        if (confined === undefined)
            return undefined;
        return this.disk.within(cwd, confined) ? confined : cwd;
    }
}
const unseededIssue = (root) => invalidInput.at(['seed', root.name], `the root ${root.name} lies in a directory the call names, which the kit does not fill: seed that directory yourself`);
function refusedBy(error, said) {
    const system = pathErrorOf(error);
    if (system === undefined)
        throw error;
    const issue = systemRefused.issue(said(system));
    const failure = `${system.syscall} failed with ${system.code}`;
    systemCauses.set(issue, saidAnew(failure, system, error));
    return issue;
}
const systemCauses = new WeakMap();
const failed = (error) => `${error.syscall} failed with ${error.code}`;
export function seedDirectories(tool, around, seeded) {
    const call = new Located(tool, { ...around, env: {} }, {}, []);
    return tool.roots
        .filter(root => seeded.includes(root.name))
        .map(root => ({ root, directory: followsCwd(root) ? around.cwd : foundIn(call, root) }));
}
const ROOT_NOT_FOUND = factsOf(rootNotFound).code;
function foundIn(call, root) {
    const found = trySync$(() => call.directoryOf(root).directory);
    if (found.error === null)
        return found.data;
    const missing = found.error instanceof Refused && found.error.issues.every(isMissing);
    if (missing)
        return undefined;
    throw found.error;
}
const isMissing = (issue) => issue.code === ROOT_NOT_FOUND;
function absoluteOf(path, around) {
    if (path === '~')
        return around.home;
    if (path.startsWith('~/'))
        return around.disk.join(around.home, path.slice(2));
    return around.disk.isAbsolute(path) ? path : undefined;
}
