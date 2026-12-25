import process from 'node:process';

type Lost = (error: unknown) => void;

const program: { lost?: Lost } = {};

export function catchLost(lost: Lost) {
  if (program.lost === undefined) {
    process.on('uncaughtException', error => program.lost?.(error));
    process.on('unhandledRejection', error => program.lost?.(error));
  }
  program.lost = lost;
}
