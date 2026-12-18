// What must not compile in lintkit.ts. The typecheck reads this file, and nothing runs it.
import { z } from 'zod';
import { dir, list, paged } from '@honeyglass/adx';
import { findAll, Finding, gomod, noRule } from './lintkit.ts';
import { RULES } from './rules.ts';

// A typo in a list's check does not compile.
list({
  description: 'x',
  input: z.object({
    dir: dir(gomod, { label: 'directory' }),
    rule: z.array(z.enum(RULES)).default([]),
  }),
  example: { dir: '.' },
  item: Finding,
  key: 'id',
  fields: ['rule'],
  // @ts-expect-error rul is no field of the input
  check: ({ rule }) =>
    rule.length === 0 ? [noRule.at('rul', 'A strict check names no rule')] : [],
  run: async ({ dir, rule }, { page }) => paged(await findAll(dir, rule), page),
});
