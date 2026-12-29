// What must not compile in check.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import { after, check, effect, schema } from '@honeyglass/adx';
import { Colleague, show, wrongKind } from './check.ts';

// ---- what must NOT compile ----
effect({
  description: 'x',
  input: z.object({ about: z.unknown() }),
  example: { about: { team: 'billing' } },
  replace: false,
  plan: {
    output: Colleague,
    run: ({ about }, { refuse }) => {
      const said = check(Colleague, about, ['abuot']);
      // @ts-expect-error a path starts with a field of the input, and abuot is none
      if (said.issues !== null) return refuse(...said.issues);
      return said.data;
    },
  },
});
effect({
  description: 'x',
  input: z.object({ about: z.unknown() }),
  example: { about: { team: 'billing' } },
  replace: false,
  plan: {
    output: z.object({ team: z.string() }),
    // @ts-expect-error the value is there only when no issue is
    run: ({ about }) => ({ team: check(Colleague, about, ['about']).data.team }),
  },
});
// @ts-expect-error a path names its field at least
check(Colleague, {}, []);
// @ts-expect-error as takes the schema itself, not its name
check(Colleague, {}, ['about'], { as: 'colleague' });
// @ts-expect-error a step to schema names the registered schema or the command to show
schema.step();
// @ts-expect-error show has no field kinds
after(wrongKind, () => [show.step().carry('kinds')]);
// @ts-expect-error a step that gives name a value cannot also list it
after(wrongKind, () => [show.step({ name: 'ada' }).lists('name')]);
