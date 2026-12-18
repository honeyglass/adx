/**
 * The program adxcheck, from Node's arguments to what it writes and its exit code.
 *
 * main: what bin/adxcheck.ts runs.
 *
 * It reads its arguments and the terminal through node/, writes what adxcheck answers, and on
 * SIGINT or SIGTERM ends the programs it checks and removes their scratch directories first.
 * "exports" names no cli/: a test runner owns the signals of its own process, so only the program
 * takes them, and the test kit exports adxcheck() alone.
 *
 * @example await main();
 */
import { adxcheck } from '#kit';
import { args, around, endOnSignals, output } from '#node';
export async function main() {
    endOnSignals();
    output().answer(await adxcheck(args(), { tty: around().tty }));
}
