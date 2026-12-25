import process from 'node:process';
import { trySync$ } from '@honeyglass/utils/ts';
import { INTERRUPTS, SIGNAL_EXIT_CODES } from './limits.ts';

const held = new Set<() => void>();

export function hold(close: () => void) {
  held.add(close);
  return () => {
    if (held.delete(close)) close();
  };
}

const live = new Set<() => void>();

export function watched(close: () => void) {
  const release = hold(close);
  const done = () => {
    live.delete(done);
    if (live.size === 0) unlisten();
    release();
  };
  if (live.size === 0) listen();
  live.add(done);
  return done;
}

function listen() {
  for (const signal of INTERRUPTS) process.prependListener(signal, interrupted);
  process.on('newListener', added);
  process.on('exit', closeHeld);
}

function unlisten() {
  for (const signal of INTERRUPTS) process.off(signal, interrupted);
  process.off('newListener', added);
  process.off('exit', closeHeld);
}

// Node calls this before it adds the new listener, so adx moves to the front only after that.
function added(event: string | symbol, listener: unknown) {
  if (listener === interrupted) return;
  for (const signal of INTERRUPTS) if (event === signal) queueMicrotask(() => putFirst(signal));
}

// First, since a listener added with `once` is gone after its call: behind it, adx would count none
// and end a process that handles the signal itself.
function putFirst(signal: NodeJS.Signals) {
  const listeners = process.listeners(signal);
  if (listeners[0] === interrupted || listeners.includes(interrupted) === false) return;
  process.off(signal, interrupted);
  process.prependListener(signal, interrupted);
}

function interrupted(signal: NodeJS.Signals) {
  live.clear();
  unlisten();
  closeHeld();
  if (process.listenerCount(signal) === 0) process.kill(process.pid, signal);
}

function closeHeld() {
  for (const close of [...held].reverse()) {
    held.delete(close);
    trySync$(close);
  }
}

export function endOnSignals() {
  for (const [signal, code] of SIGNAL_EXIT_CODES) process.once(signal, () => ended(code));
}

function ended(code: number) {
  closeHeld();
  process.exit(code);
}
