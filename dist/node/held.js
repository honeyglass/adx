/**
 * What a program of the test kit holds open, so a signal does not leave it behind.
 *
 * hold: registers what closes a thing, such as a scratch folder or the group of a checked
 * program, and answers the function that closes it once and forgets it.
 * endOnSignals: on SIGINT or SIGTERM closes everything held, the newest first, and ends.
 * watched: holds a thing as hold does, and while it is held a signal that would end the process
 * closes everything held first.
 *
 * Only adxcheck calls endOnSignals: a test runner owns the signals of its own process. watched is
 * for the run of a declared program (decision 105), in a tool and in a test alike: it listens
 * only while such a run is live, for SIGINT, SIGTERM and SIGHUP, closes what is held, takes its
 * listeners away and sends the process the same signal again, so the process ends as it would
 * have without adx. An exit of the process while a run is live, such as that of a bug no call
 * awaited, closes everything held too. Nothing closes on SIGKILL, which no process sees.
 *
 * @example const release = hold(() => rmSync(folder, { recursive: true, force: true }));
 */
import process from 'node:process';
import { trySync$ } from '@honeyglass/utils/ts';
/** The one table of the process, since a signal comes to the process. */
const held = new Set();
/** Exit codes of a program a signal ended, as a shell reports them: 128 and the signal. */
const SIGNALS = [
    ['SIGINT', 130],
    ['SIGTERM', 143],
];
/** @param close - what closes the thing; it runs once, by release or by a signal */
export function hold(close) {
    held.add(close);
    return () => {
        if (held.delete(close))
            close();
    };
}
/** The signals that end a process and that it can see: a definition, from POSIX signal.h. */
const INTERRUPTS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
/** How many watched things are held now; the listeners stand while it is above zero. */
let live = 0;
/**
 * @param close - what closes the thing, such as the removal of the folder of a run
 * @returns the function that closes it once and forgets it
 */
export function watched(close) {
    const release = hold(close);
    if (live === 0)
        listen();
    live += 1;
    let open = true;
    return () => {
        if (open === false)
            return;
        open = false;
        live -= 1;
        if (live === 0)
            unlisten();
        release();
    };
}
function listen() {
    for (const signal of INTERRUPTS)
        process.on(signal, interrupted);
    process.on('exit', closeHeld);
}
function unlisten() {
    for (const signal of INTERRUPTS)
        process.off(signal, interrupted);
    process.off('exit', closeHeld);
}
// A callback the runtime calls: with the listeners gone, the same signal ends the process as it
// would have without them, or reaches a listener of the program's own.
function interrupted(signal) {
    live = 0;
    unlisten();
    closeHeld();
    process.kill(process.pid, signal);
}
// Each close runs, whatever an earlier one did, the newest first.
function closeHeld() {
    for (const close of [...held].reverse()) {
        held.delete(close);
        trySync$(close);
    }
}
export function endOnSignals() {
    for (const [signal, code] of SIGNALS)
        process.once(signal, () => ended(code));
}
// A callback the runtime calls: everything held is closed, then the end.
function ended(code) {
    closeHeld();
    process.exit(code);
}
