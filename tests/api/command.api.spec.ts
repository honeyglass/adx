import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { RefusalError } from '@honeyglass/utils/ts';
import { code, effect, failed, list, read, step, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

const busy = read({
  description: 'waits for a busy server',
  input: z.object({}),
  example: {},
  output: z.object({}),
  run: () => {
    const refusal = { kind: 'retry', step: 'greet', reason: 'busy', next: 'wait' } as const;
    throw failed('Nothing was changed.', new RefusalError(refusal));
  },
});

const crash = read({
  description: 'breaks',
  input: z.object({}),
  example: {},
  output: z.object({}),
  run: () => {
    throw new TypeError('boom');
  },
});

tool({ name: 'hello', version: '0.1.0', description: 'greets', commands: { greet, busy, crash } });

const remember = effect({
  description: 'remembers one person',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  plan: { output: z.object({ name: z.string() }), run: ({ name }) => ({ name }) },
  apply: {
    output: z.object({ id: z.string() }),
    run: ({ name }) => ({ id: `${name}-1` }),
    verify: () => step('look the person up'),
  },
});

const unnamed = code('NO_NAME', 'fix', 'Pass the name of a person');

const welcome = read({
  description: 'welcomes one person in a language',
  input: z.object({ name: z.string(), lang: z.string() }),
  example: { name: 'Ada', lang: 'de' },
  values: { lang: () => [{ value: 'de' }, { value: 'en' }] },
  output: z.object({ welcome: z.string() }),
  run: ({ name, lang }, { refuse }) =>
    name === 'nobody'
      ? refuse(unnamed.at('name', 'nobody is no name').next(remember.step({ name: 'Ada' })))
      : { welcome: `${lang}: ${name}` },
});

const ways = tool({
  name: 'ways',
  version: '0.1.0',
  description: 'welcomes people',
  commands: { welcome, remember },
});

test('invoke answers the object the tool prints: a success, a dry run, a real run, a value outside its list, a refusal with a step', async () => {
  assert.deepEqual(await greet.invoke({ name: 'Ada' }), {
    ok: true,
    code: 'OK',
    action: 'none',
    state: 'Nothing was changed.',
    result: { greeting: 'Hello, Ada!' },
    issues: [],
    next: [],
  });
  // each call: its words, its invoke, and its code, the codes of its issues and every step line
  const calls = [
    [
      ['welcome', '--name', 'Ada', '--lang', 'de'],
      () => welcome.invoke({ name: 'Ada', lang: 'de' }),
      ['OK', [], []],
    ],
    [
      ['remember', '--name', 'Ada', '--dry-run'],
      () => remember.invoke({ name: 'Ada', dryRun: true }),
      ['PLANNED', [], ['ways remember --name Ada']],
    ],
    [['remember', '--name', 'Ada'], () => remember.invoke({ name: 'Ada' }), ['APPLIED', [], []]],
    [
      ['welcome', '--name', 'Ada', '--lang', 'xx'],
      () => welcome.invoke({ name: 'Ada', lang: 'xx' }),
      ['REFUSED', ['NOT_IN_LIST'], ['ways welcome --name Ada --lang']],
    ],
    [
      ['welcome', '--name', 'nobody', '--lang', 'de'],
      () => welcome.invoke({ name: 'nobody', lang: 'de' }),
      ['REFUSED', ['NO_NAME'], ['ways remember --name Ada']],
    ],
  ] as const;
  for (const [argv, invoked, said] of calls) {
    const { stdout } = await run(ways, [...argv]);
    const answer = await invoked();
    const steps = [...answer.next, ...answer.issues.flatMap(issue => issue.next)];
    assert.deepEqual(
      [answer.code, answer.issues.map(issue => issue.code), steps.map(one => one.command)],
      said,
    );
    assert.deepEqual(JSON.parse(stdout), answer, argv.join(' '));
  }
});

test('invoke answers a refusal and a bug, and never rejects', async () => {
  const refused = await busy.invoke({});
  assert.deepEqual(
    [refused.ok, refused.action, refused.issues?.[0]?.code],
    [false, 'retry', 'INTERNAL_ERROR'],
  );
  const broke = await crash.invoke({});
  assert.deepEqual(
    [broke.ok, broke.action, broke.issues?.[0]?.code],
    [false, 'bug', 'INTERNAL_ERROR'],
  );
});

test('invoke refuses an input that is no object as INVALID_INPUT, listed and alone', async () => {
  const alone = read({ description: 'x', output: z.object({}), run: () => ({}) });
  for (const [name, command] of Object.entries({ greet, alone })) {
    for (const input of [null, 5]) {
      // as a caller without types gives it
      const answer = await command.invoke(input as never);
      assert.deepEqual(
        [name, input, answer.ok, answer.action, answer.issues.map(issue => issue.code)],
        [name, input, false, 'fix', ['INVALID_INPUT']],
      );
    }
  }
});

test('a result outside its schema is a DECLARATION bug, and one that fits leaves as its schema parsed it', async () => {
  const said = {
    fit: { greeting: 'Hello' },
    extra: { greeting: 'Hello', extra: 1 },
    deep: { greeting: 'Hello', note: { text: 'x', extra: 1 } },
    short: { greeting: 'Hi' },
  };
  const greet = read({
    description: 'greets as asked',
    input: z.object({ say: z.enum(['fit', 'extra', 'deep', 'short']) }),
    example: { say: 'fit' },
    output: z.object({
      greeting: z.string().min(3),
      note: z.object({ text: z.string() }).optional(),
    }),
    run: ({ say }) => said[say],
  });
  const counted = read({
    description: 'counts',
    output: z.object({
      count: z.string().transform(s => s.length),
      seen: z.boolean().default(false),
    }),
    run: () => ({ count: 'abc' }),
  });
  const extra = { code: 'a', extra: 1 };
  const codes = list({
    description: 'lists the codes',
    item: z.object({ code: z.string() }),
    key: 'code',
    fields: [],
    run: () => ({ items: [extra] }),
  });
  const applies: string[] = [];
  const file = effect({
    description: 'files a name',
    input: z.object({ name: z.string(), wrong: z.enum(['plan', 'apply']).optional() }),
    example: { name: 'a' },
    plan: {
      output: z.object({ name: z.string() }),
      run: ({ name, wrong }) => (wrong === 'plan' ? { name, extra: 1 } : { name }),
    },
    apply: {
      output: z.object({ id: z.string() }),
      run: ({ name, wrong }) => {
        applies.push(name);
        return wrong === 'apply' ? { id: name, extra: 1 } : { id: name };
      },
      verify: () => greet.step(),
    },
  });
  const checked = tool({
    name: 'checked',
    version: '0.1.0',
    description: 'checks results',
    commands: { greet, counted, codes, file },
  });
  const refusal = async (...argv: string[]) => {
    const { exitCode, stdout } = await run(checked, argv);
    const { action, issues, state } = answerIn(stdout, z.unknown());
    return [exitCode, action, issues?.map(i => i.code), state, issues?.map(i => i.message)];
  };
  const unchanged = 'Nothing was changed.';
  const outside = 'checked greet answered a result outside its output';
  const refused: [string, string][] = [
    ['extra', `${outside}, at extra: output declares no field extra`],
    ['deep', `${outside}, at note.extra: output declares no field extra`],
    ['short', `${outside}, at greeting: Too small: expected string to have >=3 characters`],
  ];
  for (const [say, message] of refused) {
    assert.deepEqual(await refusal('greet', '--say', say), [
      2,
      'bug',
      ['DECLARATION'],
      unchanged,
      [message],
    ]);
  }
  const declared = answerIn((await run(checked, ['greet', '--say', 'extra'])).stdout, z.unknown());
  assert.deepEqual([declared.code, declared.result, declared.next], ['REFUSED', null, []]);
  // the check runs before --fields cuts, so a cut that would drop the key refuses all the same
  assert.deepEqual(await refusal('greet', '--say', 'extra', '--fields', 'greeting'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    [`${outside}, at extra: output declares no field extra`],
  ]);
  const invoked = await greet.invoke({ say: 'extra' });
  assert.deepEqual(
    [invoked.ok, invoked.action, invoked.issues?.map(i => i.message)],
    [false, 'bug', [`${outside}, at extra: output declares no field extra`]],
  );
  const fit = await run(checked, ['greet', '--say', 'fit']);
  assert.deepEqual(
    [fit.exitCode, answerIn(fit.stdout, z.unknown()).result],
    [0, { greeting: 'Hello' }],
  );
  const count = await run(checked, ['counted']);
  assert.deepEqual(answerIn(count.stdout, z.unknown()).result, { count: 3, seen: false });
  assert.deepEqual(await refusal('codes'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    [
      'checked codes answered a result outside its item, at items.0.extra: item declares no field extra',
    ],
  ]);
  assert.deepEqual(await refusal('file', '--name', 'a', '--wrong', 'plan'), [
    2,
    'bug',
    ['DECLARATION'],
    unchanged,
    [
      'checked file answered a result outside its plan.output, at extra: plan.output declares no field extra',
    ],
  ]);
  assert.deepEqual(applies, []);
  assert.deepEqual(await refusal('file', '--name', 'b', '--wrong', 'apply'), [
    2,
    'bug',
    ['DECLARATION'],
    'The call stopped at an error; what it changed before is not known.',
    [
      'checked file answered a result outside its apply.output, at extra: apply.output declares no field extra',
    ],
  ]);
  assert.deepEqual(applies, ['b']);
});

const taken = code('NAME_TAKEN', 'fix', 'Pick another name');

const sent: string[] = [];

const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  plan: {
    output: z.object({ name: z.string() }),
    run: ({ name }, { refuse }) =>
      name === 'bob' ? refuse(taken.at('name', `${name} is taken`)) : { name },
  },
  apply: {
    output: z.object({ id: z.string() }),
    run: ({ name }, { planned }) => {
      sent.push(name);
      return { id: `${planned.name}-1` };
    },
    verify: () => note.step(),
  },
});

const note = effect({
  description: 'notes a word',
  input: z.object({ word: z.string() }),
  example: { word: 'hi' },
  plan: { output: z.object({ word: z.string() }), run: ({ word }) => ({ word }) },
  text: result => `noted ${result.word}`,
});

const odd = <OutputSchema extends z.ZodType>(
  output: OutputSchema,
  planned: z.input<OutputSchema>,
) =>
  effect({
    description: 'plans no object',
    plan: { output, run: () => planned },
    apply: {
      // @ts-expect-error plan.output is no object, as a tool without types gives it
      output: z.object({ id: z.number() }),
      run: () => {
        sent.push('odd');
        return { id: 1 };
      },
      verify: () => note.step(),
    },
  });

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { friends: { add }, note },
});

const REAL_RUN = {
  description: 'the same call for real',
  command: 'hello friends add --name ada',
};

test('a dry run answers the plan, applies nothing, and names the same call for real', async () => {
  sent.length = 0;
  const { exitCode, stdout } = await run(hello, ['friends', 'add', '--name', 'ada', '--dry-run']);
  assert.equal(exitCode, 0);
  const next = JSON.stringify([REAL_RUN]);
  const HEAD = '"action":"none","state":"Nothing was changed."';
  assert.equal(
    stdout,
    `{"ok":true,"code":"PLANNED",${HEAD},"result":{"name":"ada"},"issues":[],"next":${next}}\n`,
  );
  assert.deepEqual(sent, []);
});

test('the real run answers the plan plus what apply returns, listed or invoked alone', async () => {
  sent.length = 0;
  const { stdout } = await run(hello, ['friends', 'add', '--name', 'ada']);
  // its apply ran, and adx saw no file written and no request sent
  const UNSEEN = 'The call was applied; what it changed beside files and requests is not known.';
  assert.equal(
    stdout,
    `{"ok":true,"code":"APPLIED","action":"none","state":"${UNSEEN}",` +
      '"result":{"name":"ada","id":"ada-1"},"issues":[],"next":[]}\n',
  );
  assert.deepEqual(sent, ['ada']);
  const alone = effect({
    description: 'remembers a friend',
    input: z.object({ name: z.string() }),
    example: { name: 'ada' },
    plan: { output: z.object({ name: z.string() }), run: ({ name }) => ({ name }) },
    apply: {
      output: z.object({ id: z.string() }),
      run: ({ name }) => {
        sent.push(name);
        return { id: `${name}-1` };
      },
      verify: () => note.step(),
    },
  });
  sent.length = 0;
  assert.deepEqual(await alone.invoke({ name: 'ada' }), {
    ok: true,
    code: 'APPLIED',
    action: 'none',
    state: UNSEEN,
    result: { name: 'ada', id: 'ada-1' },
    issues: [],
    next: [],
  });
  assert.deepEqual(sent, ['ada']);
});

test('a refusal in plan stops the call before apply', async () => {
  sent.length = 0;
  const { exitCode, stdout } = await run(hello, ['friends', 'add', '--name', 'bob']);
  const answer = answerIn(stdout, z.unknown());
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answer.issues?.map(i => [i.code, i.path]),
    [['NAME_TAKEN', 'name']],
  );
  assert.deepEqual(sent, []);
});

test('invoke runs a dry run when its input says so', async () => {
  sent.length = 0;
  const dry = await add.invoke({ name: 'ada', dryRun: true });
  assert.deepEqual(dry, {
    ok: true,
    code: 'PLANNED',
    action: 'none',
    state: 'Nothing was changed.',
    result: { name: 'ada' },
    issues: [],
    next: [REAL_RUN],
  });
  assert.deepEqual(sent, []);
});

test('invoke answers as a call of the tool: a broken setup is DECLARATION, and a command alone still runs', async () => {
  const lone = effect({
    description: 'notes',
    input: z.object({ word: z.string() }),
    example: { word: 'hi' },
    plan: { output: z.object({ word: z.string() }), run: ({ word }) => ({ word }) },
  });
  const alone = await lone.invoke({ word: 'hi', dryRun: true });
  assert.deepEqual([alone.code, alone.result], ['PLANNED', { word: 'hi' }]);
  const listed = read({ description: 'x', output: z.object({}), run: () => ({}) });
  tool({ name: 'Bad Name', version: '0.1.0', description: 'x', commands: { listed } });
  const answer = await listed.invoke({});
  assert.deepEqual([answer.action, answer.issues[0]?.code], ['bug', 'DECLARATION']);
});

test('an effect prints its code in the head, the text of its author in result, then next', async () => {
  const noted = await run(hello, ['note', '--word', 'hi'], { tty: true });
  assert.equal(
    noted.stdout,
    'ok      true\ncode    APPLIED\naction  none\nstate   Nothing was changed.\n\nresult:\n  noted hi\n',
  );
  const dry = await run(hello, ['friends', 'add', '--name', 'ada', '--dry-run'], { tty: true });
  assert.equal(
    dry.stdout,
    [
      'ok      true',
      'code    PLANNED',
      'action  none',
      'state   Nothing was changed.',
      '',
      'result:',
      '  name  ada',
      '',
      'next:',
      '  description  the same call for real',
      '  command      hello friends add --name ada',
      '',
    ].join('\n'),
  );
});

test('invoked alone, an effect whose plan answers no object beside apply or whose apply has no apply.output, a read without output, or a list without item is a DECLARATION bug, and apply never runs, and each message names the command by what it does; listed, an effect in the flat form, or whose apply.output, or plan.output beside apply, is no z.object(), is refused at the start; a plan or apply that is null is refused with the same sentences, alone and listed', async () => {
  sent.length = 0;
  const unapplied = effect({
    description: 'sends a name',
    plan: { output: z.object({ name: z.string() }), run: () => ({ name: 'A' }) },
    // @ts-expect-error apply declares output, as a tool without types gives it
    apply: {
      run: () => {
        sent.push('unapplied');
        return { id: 1 };
      },
      verify: () => note.step(),
    },
  });
  // @ts-expect-error a read declares output, as a tool without types gives it
  const bare = read({ description: 'shows nothing declared', run: () => ({ id: 'a' }) });
  const object =
    'the plan of the command that plans no object answered no object, so apply cannot add to it';
  const effects = {
    text: [odd(z.string(), 'str'), object],
    list: [odd(z.array(z.string()), ['a']), object],
    unapplied: [
      unapplied,
      'the command that sends a name has apply and no apply.output, the schema of what apply adds',
    ],
  } as const;
  for (const [name, [command, message]] of Object.entries(effects)) {
    for (const dryRun of [true, false]) {
      const invoked = await command.invoke({ dryRun });
      const said = [invoked.ok, invoked.action, invoked.issues?.map(i => [i.code, i.message])];
      assert.deepEqual(
        [name, dryRun, ...said],
        [name, dryRun, false, 'bug', [['DECLARATION', message]]],
      );
    }
  }
  const invoked = await bare.invoke({});
  assert.deepEqual(
    [invoked.ok, invoked.action, invoked.issues?.map(i => [i.code, i.message])],
    [
      false,
      'bug',
      [
        [
          'DECLARATION',
          'the command that shows nothing declared has no output, the schema of its answer',
        ],
      ],
    ],
  );
  const rows = list({
    description: 'lists rows declared nowhere',
    // @ts-expect-error without item, the key names no field of it
    key: 'id',
    fields: [],
    run: () => ({ items: [], total: 0 }),
  });
  const listed = await rows.invoke({});
  assert.deepEqual(
    [listed.ok, listed.action, listed.issues?.map(i => [i.code, i.message])],
    [
      false,
      'bug',
      [
        [
          'DECLARATION',
          'the command that lists rows declared nowhere has no item, the schema of each item',
        ],
      ],
    ],
  );
  const more = { id: 'a', extra: 1 };
  const stray = read({
    description: 'shows a stray field',
    output: z.object({ id: z.string() }),
    run: () => more,
  });
  const strayed = await stray.invoke({});
  assert.deepEqual(
    [strayed.ok, strayed.action, strayed.issues?.map(i => [i.code, i.message])],
    [
      false,
      'bug',
      [
        [
          'DECLARATION',
          'the command that shows a stray field answered a result outside its output, at extra: output declares no field extra',
        ],
      ],
    ],
  );
  // @ts-expect-error the flat form, as a tool without types gives it
  const flat = effect({ description: 'sends a name', output: z.object({}), plan: () => ({}) });
  const old = tool({ name: 'old', version: '0.1.0', description: 'x', commands: { flat } });
  for (const argv of [['flat'], ['flat', '--dry-run']]) {
    const answer = answerIn((await run(old, argv)).stdout, z.unknown());
    assert.deepEqual(
      answer.issues.map(issue => [issue.code, issue.message]),
      [['DECLARATION', 'old flat has no plan.output, the schema of what plan answers']],
    );
  }
  const piped = effect({
    description: 'sends a piped name',
    plan: { output: z.object({ name: z.string() }), run: () => ({ name: 'A' }) },
    apply: {
      // @ts-expect-error apply's output is no z.object(), whose fields join plan's
      output: z.object({ id: z.number() }).transform(value => value),
      run: () => {
        sent.push('piped');
        return { id: 1 };
      },
      verify: () => note.step(),
    },
  });
  const either = effect({
    description: 'sends either name',
    plan: { output: z.object({ name: z.string() }), run: () => ({ name: 'A' }) },
    apply: {
      // @ts-expect-error apply's output is no z.object(), whose fields join plan's
      output: z.union([z.object({ id: z.number() }), z.object({ code: z.string() })]),
      run: () => {
        sent.push('either');
        return { id: 1 };
      },
      verify: () => note.step(),
    },
  });
  // a plan.output that answers an object and is no z.object() passes the type, so the start
  // refuses it beside apply
  const apply = {
    output: z.object({ id: z.number() }),
    run: () => {
      sent.push('planned');
      return { id: 1 };
    },
    verify: () => note.step(),
  };
  const reshaped = effect({
    description: 'sends a reshaped name',
    plan: {
      output: z.object({ name: z.string() }).transform(value => value),
      run: () => ({ name: 'A' }),
    },
    apply,
  });
  const chosen = effect({
    description: 'sends a chosen name',
    plan: {
      output: z.union([z.object({ name: z.string() }), z.object({ title: z.string() })]),
      run: () => ({ name: 'A' }),
    },
    apply,
  });
  const joined = tool({
    name: 'joined',
    version: '0.1.0',
    description: 'x',
    commands: { piped, either, reshaped, chosen },
  });
  // every call refuses, and schema of such a command no longer breaks on it
  const noObject =
    'has apply.output, and it is no z.object(), whose fields join those of plan.output';
  const noPlanObject =
    "has apply.output, and its plan.output is no z.object(), which apply's fields join";
  for (const name of ['piped', 'either', 'reshaped', 'chosen']) {
    for (const argv of [[name], ['schema', name]]) {
      const { exitCode, stdout } = await run(joined, argv);
      const answer = answerIn(stdout, z.unknown());
      assert.deepEqual(
        [argv, exitCode, answer.action, answer.issues.map(issue => [issue.code, issue.message])],
        [
          argv,
          2,
          'bug',
          [
            ['DECLARATION', `joined piped ${noObject}`],
            ['DECLARATION', `joined either ${noObject}`],
            ['DECLARATION', `joined reshaped ${noPlanObject}`],
            ['DECLARATION', `joined chosen ${noPlanObject}`],
          ],
        ],
      );
    }
  }
  // a plan or apply that is null, as a tool without types gives it: the sentences of the start
  const nulled = () =>
    effect({
      description: 'sends nothing',
      plan: { output: z.object({}), run: () => ({}) },
      // @ts-expect-error apply is a group, as a tool without types gives it
      apply: null,
    });
  const blank = () =>
    effect({
      description: 'plans nothing',
      // @ts-expect-error plan is a group, as a tool without types gives it
      plan: null,
    });
  const alone = [
    [
      nulled(),
      'the command that sends nothing has apply and no apply.output, the schema of what apply adds',
    ],
    [blank(), 'the command that plans nothing has no plan.output, the schema of what plan answers'],
  ] as const;
  for (const [command, message] of alone) {
    const answered = await command.invoke({});
    assert.deepEqual(
      [answered.action, answered.issues?.map(i => [i.code, i.message])],
      ['bug', [['DECLARATION', message]]],
    );
  }
  const empty = tool({
    name: 'empty',
    version: '0.1.0',
    description: 'x',
    commands: { nulled: nulled(), blank: blank() },
  });
  for (const argv of [['nulled'], ['blank'], ['schema', 'nulled']]) {
    const { exitCode, stdout } = await run(empty, argv);
    const answer = answerIn(stdout, z.unknown());
    assert.deepEqual(
      [argv, exitCode, answer.action, answer.issues.map(issue => [issue.code, issue.message])],
      [
        argv,
        2,
        'bug',
        [
          [
            'DECLARATION',
            'empty nulled has apply and no apply.verify, the call that shows what it left',
          ],
          [
            'DECLARATION',
            'empty nulled has apply and no apply.output, the schema of what apply adds',
          ],
          ['DECLARATION', 'empty blank has no plan.output, the schema of what plan answers'],
        ],
      ],
    );
  }
  assert.deepEqual(sent, []);
});

test('a result that fits no option of a union names where the nearest option fails', async () => {
  const more = { a: 5 };
  const either = read({
    description: 'shows either form',
    output: z.union([z.object({ a: z.string() }), z.object({ b: z.number(), c: z.number() })]),
    // @ts-expect-error a number where the first option takes a text
    run: () => more,
  });
  const invoked = await either.invoke({});
  assert.deepEqual(
    invoked.issues?.map(i => [i.code, i.message]),
    [
      [
        'DECLARATION',
        'the command that shows either form answered a result outside its output, at a: Invalid input: expected string, received number',
      ],
    ],
  );
  // a union inside the nearest option is read again, a discriminated union no key of which
  // matches keeps Zod's own issue, and of two options with as many issues the first says where
  const inner = z.union([z.object({ e: z.string(), f: z.string() }), z.object({ d: z.string() })]);
  const cases: [z.ZodType, unknown, string][] = [
    [
      z.union([z.object({ a: inner }), z.object({ b: z.number(), c: z.number() })]),
      { a: { d: 5 } },
      'at a.d: Invalid input: expected string, received number',
    ],
    [
      z.discriminatedUnion('k', [z.object({ k: z.literal('x') }), z.object({ k: z.literal('y') })]),
      { k: 'z' },
      "at k: Invalid discriminator value. Expected 'x' | 'y'",
    ],
    [
      z.union([z.object({ a: z.string() }), z.object({ b: z.string() })]),
      { c: 1 },
      'at a: Invalid input: expected string, received undefined',
    ],
  ];
  for (const [output, result, place] of cases) {
    const shown = read({ description: 'shows either form', output, run: () => result });
    assert.deepEqual(
      (await shown.invoke({})).issues?.map(i => i.message),
      [`the command that shows either form answered a result outside its output, ${place}`],
      place,
    );
  }
});

test('an input that fits no option of a union names where the nearest option fails', async () => {
  const pick = read({
    description: 'picks either form',
    input: z.object({ x: z.union([z.object({ a: z.string() }), z.number()]) }),
    example: { x: 1 },
    output: z.object({}),
    run: () => ({}),
  });
  // @ts-expect-error a number where the first option takes a text
  const invoked = await pick.invoke({ x: { a: 5 } });
  assert.deepEqual(
    invoked.issues?.map(i => [i.code, i.path, i.message]),
    [['INVALID_INPUT', 'x.a', 'Invalid input: expected string, received number']],
  );
});
