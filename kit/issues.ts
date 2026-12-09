/**
 * The codes the test kit raises.
 *
 * ruleNotMet: a rule that adxcheck run finds not met.
 *
 * code() registers each code in the process when its file loads, and `schema` lists every code
 * registered. adxcheck loads this file only when it refuses, so importing the kit adds no code; a
 * refusal of adxcheck in a test's own process adds RULE_NOT_MET to that process, as core/code.ts
 * says of any code.
 *
 * @example const { ruleNotMet } = await import('./issues.ts');
 */
import { code } from '#core';

export const ruleNotMet = code(
  'RULE_NOT_MET',
  'fix',
  'Fix what the call shows, then run adxcheck again',
);
