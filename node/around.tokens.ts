import { parseArgs } from 'node:util';
import type { Token } from '#core';

export function tokensOf(argv: readonly string[]): Token[] {
  return parseArgs({ args: [...argv], strict: false, tokens: true }).tokens;
}
