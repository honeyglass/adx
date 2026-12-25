import process from 'node:process';
import type { Writable } from 'node:stream';
import type { Ran } from '#core';

export class Output {
  #answered = false;
  #ended = false;
  readonly #own = process.stdout.write;
  readonly #stdout = this.#own.bind(process.stdout);

  constructor() {
    process.stdout.write = process.stderr.write.bind(process.stderr);
  }

  answer(ran: Ran) {
    if (this.#ended) return;
    this.#answered = true;
    // No process.exit() here: it could cut an answer that still runs through a pipe.
    process.exitCode = ran.exitCode;
    writeTo(process.stdout, ran.stdout, this.#stdout);
    writeTo(process.stderr, ran.stderr);
    process.stdout.write = this.#own;
  }

  bug(ran: Ran) {
    if (this.#ended) return;
    this.#ended = true;
    process.exitCode = 2;
    if (this.#answered === false) writeTo(process.stdout, ran.stdout, this.#stdout);
    writeTo(process.stderr, ran.stderr);
    exitWhenWritten(this.#stdout);
  }

  stop() {
    process.exit(2);
  }
}

export const output = () => new Output();

type Write = (text: string, encoding?: undefined, done?: () => void) => boolean;

const listened = new WeakSet<Writable>();

function writeTo(stream: Writable, text: string, write: Write = stream.write.bind(stream)) {
  if (listened.has(stream) === false) stream.on('error', ended);
  listened.add(stream);
  write(text);
}

function exitWhenWritten(stdout: Write) {
  let open = 2;
  const written = () => {
    open -= 1;
    if (open === 0) process.exit(2);
  };
  stdout('', undefined, written);
  process.stderr.write('', written);
}

function ended(error: Error) {
  if (isClosedPipe(error)) return;
  process.exitCode = 2;
}

const isClosedPipe = (error: Error) => 'code' in error && error.code === 'EPIPE';
