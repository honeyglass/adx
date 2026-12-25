import { RefusalError } from '@honeyglass/utils/ts';
import type { TestContext } from '#node';
import type { Tool } from '#tool';
import type { Context } from './caller.ts';
import { checksOf } from './checks.ts';
import type { Outcome } from './rules.ts';
import type { Samples } from './run.ts';

export async function conformance<RootName extends string>(
  t: TestContext,
  target: Tool<RootName> | readonly string[],
  samples: Samples<NoInfer<RootName>> = {},
) {
  const context: Context = t;
  for (const check of await checksOf(context, target, samples)) {
    await context.test(check.name, async sub => {
      const { failed, todo } = await check.outcome();
      if (failed !== undefined) failedOn(failed);
      if (todo !== undefined) sub.todo(todo);
    });
  }
}

function failedOn({ next, reason, findings }: NonNullable<Outcome['failed']>) {
  throw new RefusalError({
    kind: 'fix',
    step: 'conformance',
    reason,
    next,
    cause: findings.join('\n'),
  });
}
