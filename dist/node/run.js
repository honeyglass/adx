/**
 * The programs of the system, as node:child_process and node:fs give them.
 *
 * programs: the port program/ runs a declared program through.
 *
 * A program is found only at a path it was given, absolute, never by a name in PATH. A run gets
 * a fresh directory in the real temp directory of the system, which only this user enters; adx writes
 * the files of the call into it and links its directories in, starts the program there with the
 * variables of the call and no other, reads one file back and removes the directory. The directory is
 * made only at a path that needs no escape, in an argument, a URL or an XML text. It is removed
 * on every way out: after the run, after a step the system refused, after an error
 * nobody expected, and on a signal or an exit of the process while the run is live (run.held.ts),
 * whatever modes the program gave the directories in it. The process leads a group of its own,
 * which ends with it or after its time (run.started.ts).
 *
 * The path of the directory stays in this file. A place of the call is relative to the directory, and
 * each is checked here, where its path is built: its parts are names, so it has no way up and
 * is not absolute, and no part of the way to it is a link, so nothing is written or read
 * through a directory the call linked in. What the program wrote comes back with every path of the
 * directory named relative to it, and a system error by its code and a place relative to the
 * directory.
 *
 * Left when the process itself is killed hard: the directory, and the program, which leads its own
 * group and runs to its own end.
 *
 * @example const result = await programs.run({ args, inputs, output: 'cv.pdf', limit, env, ms, keep, play: { file } });
 */
import { accessSync, chmodSync, constants, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync, } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { disk } from "./disk.js";
import { watched } from "./run.held.js";
import { started } from "./run.started.js";
export const programs = {
    installed: paths => paths.find(runs),
    directoryOf: file => dirname(realpathSync.native(file)),
    run,
};
// An allow-list: an absolute path, so nothing is looked up, at which a regular file stands that
// this user may run. Anything else, a system error on the way too, is no program.
function runs(path) {
    if (isAbsolute(path) === false)
        return false;
    const found = trySync$(() => {
        accessSync(path, constants.X_OK);
        return statSync(path).isFile();
    });
    return found.error === null && found.data;
}
async function run(call) {
    const temp = trySync$(() => realpathSync.native(tmpdir()));
    if (temp.error !== null)
        return brokenBy(temp.error, 'finding the temp directory of the system');
    if (UNESCAPED.test(temp.data) === false)
        return { unfit: true };
    const made = trySync$(() => mkdtempSync(join(temp.data, 'adx-run-')));
    if (made.error !== null)
        return brokenBy(made.error, 'making the directory of the run');
    const directory = made.data;
    const release = watched(() => cleared(directory));
    const ran = await $try(() => ranIn(directory, call));
    const removed = trySync$(release);
    if (ran.error !== null)
        throw ran.error;
    if (removed.error !== null)
        return brokenBy(removed.error, 'removing the directory of the run');
    return ran.data;
}
/**
 * The removal of the directory of a run, whatever modes the program gave the directories in it: a
 * program decides those inside its own directory, and a directory its owner cannot write or search
 * cannot be emptied. A file flag that forbids the removal, such as `uchg`, stays, and so does a
 * directory the program locked deeper than the longest path the system takes, which no call by a
 * path reaches.
 */
function cleared(directory) {
    owned(directory);
    rmSync(directory, { recursive: true, force: true });
}
/** What the owner needs on a directory to empty it: to list it, to write it and to search it. */
const OWNER = 0o700;
/**
 * Gives the owner those rights on the directory and on each directory below it. A property: only what
 * `lstat` calls a directory is entered and changed, so no link is followed out of the tree, and a
 * directory that has the rights is left as it is. An error at one entry ends that entry alone,
 * such as one a child of the program removed meanwhile or one deeper than the longest path the
 * system takes, so every other directory still gets its rights and the removal is still tried.
 */
function owned(path) {
    trySync$(() => {
        const stats = lstatSync(path);
        if (stats.isDirectory() === false)
            return;
        if ((stats.mode & OWNER) !== OWNER)
            chmodSync(path, (stats.mode & 0o7777) | OWNER);
        for (const name of readdirSync(path))
            owned(join(path, name));
    });
}
/**
 * A property of the directory adx makes: its path holds only the unreserved characters of RFC 3986
 * section 2.3 and `/`, so it reads the same as a plain path, inside a URL and inside an XML text,
 * and an author who cannot read it has nothing to escape. The name adx adds, `adx-run-` and the
 * letters and digits of mkdtemp, keeps to it.
 */
const UNESCAPED = /^[A-Za-z0-9._~/-]+$/;
async function ranIn(directory, call) {
    const args = [];
    for (const parts of call.args) {
        const arg = textOf(directory, parts);
        if (typeof arg !== 'string')
            return arg;
        args.push(arg);
    }
    const env = {};
    for (const [name, parts] of Object.entries(call.env)) {
        const value = textOf(directory, parts);
        if (typeof value !== 'string')
            return value;
        env[name] = value;
    }
    // Before anything is written or started: every place of the call is one inside the directory,
    // and no place of `inputs` lies below another, whatever the order they come in.
    const places = call.inputs.map(entry => entry.path);
    const outside = [call.output, ...places].find(path => placeIn(directory, path, false) === undefined);
    if (outside !== undefined)
        return { outside };
    const shared = nested(places);
    if (shared !== undefined)
        return shared;
    for (const entry of call.inputs) {
        const refused = laid(directory, entry, 'wx');
        if (refused !== undefined)
            return refused;
    }
    const played = await playedIn(directory, { args, env }, call);
    if ('exit' in played === false)
        return played;
    const output = outputFrom(directory, call.output, call.limit);
    if (output instanceof Uint8Array === false && typeof output !== 'string')
        return output;
    return {
        ...played,
        out: named(played.out, directory),
        err: named(played.err, directory),
        output,
    };
}
// The parts of one argument or one variable joined, a place inside the directory by its path.
function textOf(directory, parts) {
    const texts = [];
    for (const part of parts) {
        const text = typeof part === 'string' ? part : placeIn(directory, part.inside, true);
        if (text === undefined)
            return { outside: typeof part === 'string' ? '' : part.inside };
        texts.push(text);
    }
    return texts.join('');
}
// The start, or what a mock plays in its place.
async function playedIn(directory, given, call) {
    const { play } = call;
    if ('file' in play) {
        const start = { cwd: directory, env: given.env, stdin: null, ms: call.ms, keep: call.keep };
        const { data, error } = await $try(() => started(play.file, given.args, start));
        return error === null ? data : { unstarted: codeOf(error), original: error };
    }
    const quiet = { signal: null, late: false, out: '', err: '', ms: 0 };
    if ('leaves' in play) {
        // The files a mock leaves pass the checks of `inputs`, with it: a mock may write a file of
        // `inputs` anew, as a program does, and nothing below one, nor at or below a directory of
        // `inputs`.
        const left = play.leaves.map(entry => entry.path);
        const outside = left.find(path => placeIn(directory, path, false) === undefined);
        if (outside !== undefined)
            return { outside, mock: true };
        const directories = call.inputs
            .filter(entry => 'bytes' in entry === false)
            .map(entry => entry.path);
        const taken = left.find(path => directories.includes(path));
        if (taken !== undefined)
            return { below: taken, above: taken, mock: true };
        const shared = nested([...new Set([...call.inputs.map(entry => entry.path), ...left])]);
        if (shared !== undefined)
            return { ...shared, mock: true };
        for (const entry of play.leaves) {
            const refused = laid(directory, entry, 'w');
            if (refused !== undefined)
                return refused;
        }
        return { ...quiet, exit: 0 };
    }
    if ('exit' in play)
        return { ...quiet, exit: play.exit, err: play.said };
    return { ...quiet, exit: null, signal: 'SIGKILL', late: true, ms: call.ms };
}
// `wx` for a file of the call, so no two entries share a place; a mock writes as a program does.
function laid(directory, entry, flag) {
    const { path } = entry;
    const absolute = placeIn(directory, path, false);
    if (absolute === undefined)
        return { outside: path };
    const done = trySync$(() => {
        if (wayIn(directory, path, true) === false)
            return false;
        if ('bytes' in entry)
            writeFileSync(absolute, entry.bytes, { flag, mode: 0o600 });
        else if ('link' in entry)
            symlinkSync(entry.link, absolute);
        else
            mkdirSync(absolute, { mode: 0o700 });
        return true;
    });
    if (done.error !== null)
        return brokenBy(done.error, `laying ${path} into the directory of the run`);
    return done.data ? undefined : { outside: path };
}
function outputFrom(directory, path, limit) {
    const absolute = placeIn(directory, path, false);
    if (absolute === undefined)
        return { outside: path };
    const read = trySync$(() => {
        if (wayIn(directory, path, false) === false)
            return 'none';
        if (lstatSync(absolute, { throwIfNoEntry: false })?.isFile() !== true)
            return 'none';
        return disk.read(absolute, limit) ?? 'large';
    });
    if (read.error !== null)
        return brokenBy(read.error, `reading ${path} in the directory of the run`);
    return read.data;
}
/**
 * An allow-list: `path` split at `/`, and each part is a name: not empty, not `.`, not `..`, and
 * with no NUL, which ends every path. So the place is relative and has no way up. `` is the
 * directory itself, for an argument only.
 *
 * @returns the absolute path, or undefined for a text that names none inside the directory
 */
function placeIn(directory, path, orDirectory) {
    if (path === '')
        return orDirectory ? directory : undefined;
    const parts = path.split('/');
    const names = parts.every(part => part !== '' && part !== '.' && part !== '..' && part.includes('\0') === false);
    return names ? join(directory, ...parts) : undefined;
}
/**
 * An allow-list of the places together: no place lies below another. The places are paths of
 * names, so one lies below another exactly when it begins with the other and a `/`.
 *
 * @returns the first place that lies below another, with that other, or undefined
 */
function nested(places) {
    for (const above of places) {
        const below = places.find(place => place.startsWith(`${above}/`));
        if (below !== undefined)
            return { below, above };
    }
    return undefined;
}
/**
 * A property: every part of the way to a place is a real directory of the run, no link, so the
 * place lies in the directory whatever the call linked in or the program left. With `make`, a
 * directory of the way that is missing is made.
 *
 * @returns whether the way to the place leads through directories of the run alone
 */
function wayIn(directory, path, make) {
    let at = directory;
    for (const part of path.split('/').slice(0, -1)) {
        at = join(at, part);
        const stats = lstatSync(at, { throwIfNoEntry: false });
        if (stats === undefined && make)
            mkdirSync(at, { mode: 0o700 });
        else if (stats?.isDirectory() !== true)
            return false;
    }
    return true;
}
// Every path of the directory by its name in it, and the directory itself as `.`.
const named = (text, directory) => text.replaceAll(`${directory}/`, '').replaceAll(directory, '.');
const brokenBy = (error, step) => ({
    broken: step,
    code: codeOf(error),
    original: error,
});
// The code of a system error, as Node names it; an error without one is said as such.
const codeOf = (error) => 'code' in error && typeof error.code === 'string' ? error.code : 'an error without a code';
