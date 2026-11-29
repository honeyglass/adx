/**
 * --version: the tool called with it alone answers its version (decision 71).
 *
 * VERSION, namesVersion, versionAnswer: the option, whether a call is `tool --version`, and its
 * answer.
 * besideVersion: the refusal of the option of a root beside --version alone.
 *
 * The option belongs to the tool alone, so no command takes it, and a field may be named
 * `version`. The version is the same in every folder, so the option of a root beside it changes
 * nothing and is refused as on a group (decision 98, rule 15). With command words or another
 * option beside it, the call is read as any other.
 *
 * @example if (namesVersion(tokens)) return versionAnswer(shell);
 */
import { rootValues, unchangedBy } from '../command/index.ts';
import type { Answered } from '../command/index.ts';
import type { Issue, Step, Token } from '../core/index.ts';
import type { Shell } from './tool.ts';

/** The name of the option, which no root may take either. */
export const VERSION = 'version';

/** @returns whether the call is --version alone, without a value */
export function namesVersion(tokens: readonly Token[]) {
  const [token, ...more] = tokens;
  return (
    more.length === 0 &&
    token?.kind === 'option' &&
    token.name === VERSION &&
    token.inlineValue !== true
  );
}

/** @returns the version as the result, which a person at a terminal reads alone on its line */
export const versionAnswer = (shell: Shell): Answered => ({
  answer: { ok: true, result: shell.version },
});

/**
 * @param tool - the name of the tool
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns one UNKNOWN_OPTION per option of a root, naming --version alone, when the call is
 * --version beside such options only; none for any other call
 */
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
  const version: Step = { does: 'answers the version of the tool', command: `${tool} --version` };
  return tokens.flatMap((token, index) => {
    if (token.kind === 'positional' || rooted(token) === false) return [];
    const value = values.has(index + 1) ? tokens[index + 1] : undefined;
    return [unchangedBy(token, value, `${tool} --version`).command(version)];
  });
}
