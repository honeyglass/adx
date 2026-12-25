import process from 'node:process';
const program = {};
export function catchLost(lost) {
    if (program.lost === undefined) {
        process.on('uncaughtException', error => program.lost?.(error));
        process.on('unhandledRejection', error => program.lost?.(error));
    }
    program.lost = lost;
}
