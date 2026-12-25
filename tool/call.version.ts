import { rootValues, unchangedBy } from '#command';
import type { Answered } from '#command';
import { callStep, successAnswer } from '#core';
import type { Issue, Token } from '#core';
import type { ResolvedSpec } from './tool.ts';
import { VERSION_OPTION } from './limits.ts';

export function namesVersion(tokens: readonly Token[]) {
  const [token, ...more] = tokens;
  return (
    more.length === 0 &&
    token?.kind === 'option' &&
    token.name === VERSION_OPTION &&
    token.inlineValue !== true
  );
}

export const versionAnswer = (spec: ResolvedSpec): Answered => ({
  answer: successAnswer({ version: spec.version }),
});

export function besideVersion(
  tool: string,
  tokens: readonly Token[],
  roots: readonly string[],
): Issue[] {
  const values = rootValues(tokens, roots);
  const rooted = (token: Token) => token.kind === 'option' && roots.includes(token.name);
  const rest = tokens.filter(
    (token, index) => values.has(index) === false && rooted(token) === false,
  );
  if (rest.length === tokens.length || namesVersion(rest) === false) return [];
  const version = callStep('answers the version of the tool', [tool, '--version']);
  return tokens.flatMap((token, index) => {
    if (token.kind === 'positional' || rooted(token) === false) return [];
    const value = values.has(index + 1) ? tokens[index + 1] : undefined;
    return [unchangedBy(token, value, `${tool} --version`).next(version)];
  });
}
