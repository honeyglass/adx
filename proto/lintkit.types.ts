// What must not compile in lintkit.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import { dir, list, paged } from '@honeyglass/adx';
import { findAll, Finding, gomod, noRule } from './lintkit.ts';
import { RULES } from './rules.ts';

// A typo in a refusal of a list does not compile.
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
  run: async ({ dir, rule }, { page, refuse }) => {
    // @ts-expect-error rul is no field of the input, reported on this line
    if (rule.length === 0) return refuse(noRule.at('rul', 'A strict check names no rule'));
    return paged(await findAll(dir, rule), page);
  },
});
