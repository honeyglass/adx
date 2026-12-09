import type { Programs } from '#core';
/**
 * The port to the programs of the system, each run in a fresh directory of its own.
 *
 * A run gets a fresh directory in the real temp directory of the system, which only this user
 * enters; adx writes the files of the call into it and links its directories in, starts the
 * program there with the variables of the call and no other, reads one file back and removes the
 * directory. The directory is made only at a path that needs no escape, in an argument, a URL or
 * an XML text. It is removed on every way out: after the run, after a step the system refused,
 * after an error nobody expected, and on a signal or an exit of the process while the run is live
 * (run.held.ts), whatever modes the program gave the directories in it. The process leads a group
 * of its own, which ends with it or after its time (run.started.ts).
 *
 * A place of the call is relative to the directory, and each is checked here, where its path is
 * built: its parts are names, so it has no way up and is not absolute, and no part of the way to
 * it is a link, so nothing is written or read through a directory the call linked in. What the
 * program wrote comes back with every path of the directory named relative to it, and a system
 * error by its code and a place relative to the directory.
 */
export declare const programs: Programs;
