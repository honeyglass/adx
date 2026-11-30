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
 * only while such a run is live, for SIGINT, SIGTERM and SIGHUP, closes what is held and takes
 * its listeners away. Its listener is called before every listener of the process. A process
 * with no listener of its own for the signal gets the same signal again, so it ends as it would
 * have without adx; one with a listener hears the signal once and goes on, and its next run is
 * watched like the first. An exit of the process while a run is
 * live, such as that of a bug no call awaited, closes everything held too. Nothing closes on
 * SIGKILL, which no process sees, nor on a signal outside the three.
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
/**
 * An allow-list: the signals adx closes a live run on, decided in decision 105. Any other
 * signal that ends the process, such as SIGQUIT, leaves what is held, as a hard kill does.
 */
const INTERRUPTS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
/**
 * The watched things held now, each by its release: the one source for whether a run is live.
 * The listeners stand while it holds one.
 */
const live = new Set();
/**
 * @param close - what closes the thing, such as the removal of the folder of a run
 * @returns the function that closes it once and forgets it
 */
export function watched(close) {
    const release = hold(close);
    // After an interrupt the set holds only the runs that began since, so the release of a run
    // the interrupt closed takes no listener from them.
    const done = () => {
        live.delete(done);
        if (live.size === 0)
            unlisten();
        release();
    };
    if (live.size === 0)
        listen();
    live.add(done);
    return done;
}
// The listener of adx stands before every listener the process has, so it is gone before any of
// them looks at the listeners of the signal, and they are all still there when adx counts them:
// a listener added with `once`, which is taken away as it is called, and one that sends the
// signal again when it is the only one left.
function listen() {
    for (const signal of INTERRUPTS)
        process.prependListener(signal, interrupted);
    process.on('exit', closeHeld);
}
function unlisten() {
    for (const signal of INTERRUPTS)
        process.off(signal, interrupted);
    process.off('exit', closeHeld);
}
// A callback the runtime calls. With the listeners of adx gone, a process without a listener of
// its own for the signal gets it again and ends as it would have without adx. A listener of the
// process's own hears this signal itself, so it is not sent a second time. One case escapes: a
// listener the process puts before that of adx during a run, with `prependOnceListener`, is
// called first and gone when adx counts, so the signal is sent again.
function interrupted(signal) {
    live.clear();
    unlisten();
    closeHeld();
    if (process.listenerCount(signal) === 0)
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
