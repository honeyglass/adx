import process from 'node:process';
import { trySync$ } from '@honeyglass/utils/ts';
import { INTERRUPTS, SIGNAL_EXIT_CODES } from "./limits.js";
const held = new Set();
export function hold(close) {
    held.add(close);
    return () => {
        if (held.delete(close))
            close();
    };
}
const live = new Set();
export function watched(close) {
    const release = hold(close);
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
function listen() {
    for (const signal of INTERRUPTS)
        process.prependListener(signal, interrupted);
    process.on('newListener', added);
    process.on('exit', closeHeld);
}
function unlisten() {
    for (const signal of INTERRUPTS)
        process.off(signal, interrupted);
    process.off('newListener', added);
    process.off('exit', closeHeld);
}
function added(event, listener) {
    if (listener === interrupted)
        return;
    for (const signal of INTERRUPTS)
        if (event === signal)
            queueMicrotask(() => putFirst(signal));
}
function putFirst(signal) {
    const listeners = process.listeners(signal);
    if (listeners[0] === interrupted || listeners.includes(interrupted) === false)
        return;
    process.off(signal, interrupted);
    process.prependListener(signal, interrupted);
}
function interrupted(signal) {
    live.clear();
    unlisten();
    closeHeld();
    if (process.listenerCount(signal) === 0)
        process.kill(process.pid, signal);
}
function closeHeld() {
    for (const close of [...held].reverse()) {
        held.delete(close);
        trySync$(close);
    }
}
export function endOnSignals() {
    for (const [signal, code] of SIGNAL_EXIT_CODES)
        process.once(signal, () => ended(code));
}
function ended(code) {
    closeHeld();
    process.exit(code);
}
