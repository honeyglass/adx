import { adxcheck } from '#kit';
import { args, around, endOnSignals, output } from '#node';
export async function main() {
    endOnSignals();
    output().answer(await adxcheck(args(), { tty: around().tty }));
}
