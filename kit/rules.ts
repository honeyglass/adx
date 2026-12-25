import { RULES } from './limits.ts';

export type Outcome = {
  failed?: { reason: string; next: string; findings: readonly string[]; call?: readonly string[] };
  todo?: string;
  idle?: string;
  subject?: boolean;
};

export type RuleLine = {
  rule: string;
  status: 'met' | 'not met' | 'not probed' | 'named' | 'none named';
  reason?: string;
  finding?: string;
  next?: string;
  call?: readonly string[];
};

export type Rule = { rule: string; checks: readonly string[]; unprobed?: string };

export function ruleLines(outcomes: ReadonlyMap<string, Outcome>): RuleLine[] {
  return RULES.map(rule => lineOf(rule, outcomes));
}

function lineOf({ rule, checks, unprobed }: Rule, outcomes: ReadonlyMap<string, Outcome>) {
  if (unprobed !== undefined) return { rule, status: 'not probed', reason: unprobed } as const;
  const found = checks.map(check => ({ check, outcome: outcomes.get(check) }));
  const failed = found.find(({ outcome }) => outcome?.failed !== undefined)?.outcome?.failed;
  if (failed !== undefined) {
    const { reason, next, call, findings } = failed;
    const [finding] = findings;
    return {
      rule,
      status: 'not met',
      reason,
      next,
      ...(finding === undefined ? {} : { finding }),
      ...(call === undefined ? {} : { call }),
    } as const;
  }
  const missing = found.find(({ outcome }) => outcome === undefined);
  if (missing !== undefined)
    return { rule, status: 'not probed', reason: `${missing.check} did not run` } as const;
  const todos = found.flatMap(({ outcome }) => outcome?.todo ?? []);
  const todo = [...new Set(todos)].join('; ');
  if (todo !== '') return { rule, status: 'not probed', reason: todo } as const;
  const [idle] = found.map(({ outcome }) => outcome?.idle);
  const idleAll = found.every(({ outcome }) => outcome?.idle !== undefined);
  if (idleAll && idle !== undefined) return { rule, status: 'not probed', reason: idle } as const;
  const subject = found.find(({ outcome }) => outcome?.subject !== undefined)?.outcome?.subject;
  if (subject === undefined) return { rule, status: 'met' } as const;
  return { rule, status: subject ? 'named' : 'none named' } as const;
}
