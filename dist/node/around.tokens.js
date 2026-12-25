import { parseArgs } from 'node:util';
export function tokensOf(argv) {
    return parseArgs({ args: [...argv], strict: false, tokens: true }).tokens;
}
