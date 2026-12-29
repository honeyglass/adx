import assert from 'node:assert/strict';
import { cpSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as mini from 'zod/mini';
import { z as zTest } from 'zod-test-only';
import { z as z3 } from 'zod-test-only/v3';
import { z } from '@honeyglass/adx/zod';
import { effect, global, list, read, step, stored, tool } from '@honeyglass/adx';
import type { Tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';
import { past, REFUSED, TAKEN, unstamped } from '../utils/foreign.ts';
import type { Person } from '../utils/foreign.ts';
import { scratch } from '../utils/program.ts';
import { diagnosticsOf } from '../utils/source.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const FILE = 'tests/api/zod.api.types.ts';
const EXPECTED = /^\s*\/\/ @ts-expect-error (.+): (.+)$/;

const SENTENCE = "adx takes a schema of its own z alone: import { z } from '@honeyglass/adx/zod'";
const FIELD_SENTENCE =
  "adx takes a schema of its own z alone, in each field too: import { z } from '@honeyglass/adx/zod'";
const NO_MARK = /Property '\[zodOfAdx\]' is missing in type '[^\n]*$/;

const INPUTS = ['input of read', 'input of list', 'input of effect', 'input of global'];
const FIELD_ENTRIES = [
  'output',
  'plan.output',
  'apply.output',
  'stored',
  'migrate',
  'check',
  'get',
  'send',
  'file.json',
  'item',
];
const ENTRIES = [...INPUTS, ...FIELD_ENTRIES, 'schemas', 'as of check'];

const lines = readFileSync(FILE, 'utf8').split('\n');
const said = diagnosticsOf(FILE).map(({ line, message }) => {
  const [, entry, what] = EXPECTED.exec(lines[line - 2] ?? '') ?? [];
  return { entry, what, message };
});

const saidOf = (what: string) => said.filter(each => each.what === what);

const entriesOf = (cases: typeof said) => cases.map(({ entry }) => entry).sort();

test('each error the compiler finds stands at a case that expects it, one error for each case', () => {
  const expected = lines.flatMap(line => EXPECTED.exec(line)?.slice(1).join(': ') ?? []);
  assert.deepEqual(
    said.map(({ entry, what }) => `${entry}: ${what}`),
    expected,
  );
});

for (const what of ['a schema of another copy', 'a field of adx in an object of another copy']) {
  test(`${what} is refused at every entry with the sentence that names the door`, () => {
    const cases = saidOf(what).filter(({ entry }) => entry?.startsWith('z.') === false);
    assert.deepEqual(entriesOf(cases), ENTRIES.toSorted());
    for (const { entry, message } of cases) assert.ok(message.includes(SENTENCE), entry);
  });
}

test('a field of another copy is refused with the sentence for a field and the name of the field', () => {
  const cases = saidOf('a field of another copy');
  assert.deepEqual(entriesOf(cases), [...INPUTS, ...FIELD_ENTRIES].sort());
  for (const { entry, message } of cases) {
    assert.ok(message.includes(FIELD_SENTENCE), entry);
    assert.match(message, /"name"; }'\.$|Property 'name' is incompatible/, entry);
  }
});

test('a field of another copy below an object of adx is refused with the sentence for a field', () => {
  const cases = saidOf('a field of another copy below');
  assert.deepEqual(entriesOf(cases), [...INPUTS, ...FIELD_ENTRIES].sort());
  for (const { entry, message } of cases)
    assert.ok(message.includes(`"${FIELD_SENTENCE}": "name"`), entry);
});

test("a field of another copy that is an object is refused at apply's output by the sentence for a field", () => {
  const [found, ...rest] = saidOf('a field of another copy that is an object');
  assert.deepEqual(rest, []);
  assert.ok(found?.message.includes(`"${FIELD_SENTENCE}": "person"`));
});

test('z.array and z.optional of adx refuse a schema of another copy at their own call', () => {
  const cases = saidOf('a schema of another copy').filter(({ entry }) => entry?.startsWith('z.'));
  assert.deepEqual(entriesOf(cases), ['z.array', 'z.optional']);
  for (const { entry, message } of cases) assert.match(message, NO_MARK, entry);
});

const HELLO = [
  "import { z as zAuthor } from 'zod';",
  "import { z } from '@honeyglass/adx/zod';",
  "import { check, read } from '@honeyglass/adx';",
  'export const settings = zAuthor.object({ greeting: zAuthor.string() });',
  'read({',
  "  description: 'x',",
  '  input: z.object({ name: z.string() }),',
  "  example: { name: 'Ada' },",
  '  output: z.object({ greeting: z.string() }),',
  '  run: ({ name }) => ({ greeting: name }),',
  '});',
  "check(z.array(z.string()), null, ['name']);",
  '',
].join('\n');

test("a schema of adx's own z compiles beside an installed zod of the same version that the author imports first", async t => {
  const root = await scratch(t);
  const adx = join(root, 'node_modules/@honeyglass/adx');
  for (const file of ['package.json', 'tsconfig.base.json', 'dist'])
    cpSync(join(ROOT, file), join(adx, file), { recursive: true });
  // Copies, not links: TypeScript takes a link by its real path, and the two would be one zod.
  const zod = realpathSync(join(ROOT, 'node_modules/zod'));
  for (const directory of [root, adx])
    cpSync(zod, join(directory, 'node_modules/zod'), { recursive: true });
  const utils = realpathSync(join(ROOT, 'node_modules/@honeyglass/utils'));
  cpSync(utils, join(adx, 'node_modules/@honeyglass/utils'), { recursive: true });
  const compilerOptions = { types: ['node'], typeRoots: [join(ROOT, 'node_modules/@types')] };
  const config = { extends: '@honeyglass/adx/tsconfig.json', compilerOptions };
  writeFileSync(join(root, 'package.json'), JSON.stringify({ type: 'module' }));
  writeFileSync(join(root, 'tsconfig.json'), JSON.stringify(config));
  writeFileSync(join(root, 'hello.ts'), HELLO);
  assert.deepEqual(diagnosticsOf(join(root, 'hello.ts')), []);
});

const handlers: string[] = [];

const foreign = { name: 'foreign', version: '0.1.0', description: 'takes a schema' };
const Ok = z.object({ ok: z.boolean() });

function ran() {
  handlers.push('ran');
  return { ok: true };
}

const reads = { description: 'reads', output: Ok, run: ran };
const example = { name: 'Ada' };

const TOOLS: { entry: string; about: string; of: string; made: (person: Person) => Tool }[] = [
  {
    entry: 'input of read',
    about: 'foreign one takes',
    of: '',
    made: input => tool({ ...foreign, commands: { one: read({ ...reads, input, example }) } }),
  },
  {
    entry: 'input of list',
    about: 'foreign one takes',
    of: '',
    made: input => {
      const one = list({
        description: 'lists',
        input,
        example,
        item: Ok,
        key: 'ok',
        fields: [],
        run: () => ({ items: [ran()] }),
      });
      return tool({ ...foreign, commands: { one } });
    },
  },
  {
    entry: 'input of effect',
    about: 'foreign one takes',
    of: '',
    made: input => {
      const plan = { output: Ok, run: ran };
      return tool({
        ...foreign,
        commands: { one: effect({ description: 'does', input, example, plan }) },
      });
    },
  },
  {
    entry: 'input of global',
    about: 'foreign one takes',
    of: '',
    made: input => tool({ ...foreign, commands: { one: global({ input, example }).read(reads) } }),
  },
  {
    entry: 'output',
    about: 'foreign one answers',
    of: ' of its output',
    made: output => {
      const one = read({ description: 'reads', output, run: () => ({ name: `${ran().ok}` }) });
      return tool({ ...foreign, commands: { one } });
    },
  },
  {
    entry: 'item',
    about: 'foreign one answers',
    of: ' of its item',
    made: item => {
      const one = list({
        description: 'lists',
        item,
        key: 'name',
        fields: Object.keys(item.shape) as 'name'[],
        run: () => ({ items: [{ name: `${ran().ok}` }] }),
      });
      return tool({ ...foreign, commands: { one } });
    },
  },
  {
    entry: 'plan.output',
    about: 'foreign one answers',
    of: ' of its plan.output',
    made: output => {
      const plan = { output, run: () => ({ name: `${ran().ok}` }) };
      return tool({ ...foreign, commands: { one: effect({ description: 'does', plan }) } });
    },
  },
  {
    entry: 'apply.output',
    about: 'foreign one answers',
    of: ' of its apply.output',
    made: output => {
      const one = effect({
        description: 'does',
        plan: { output: Ok, run: ran },
        apply: { output, run: () => example, verify: () => step('look at it') },
      });
      return tool({ ...foreign, commands: { one } });
    },
  },
  {
    entry: 'schemas',
    about: 'the schema person takes',
    of: '',
    made: person => tool({ ...foreign, commands: { one: read(reads) }, schemas: { person } }),
  },
  {
    entry: 'stored',
    about: 'version 2 of the stored kind people takes',
    of: '',
    made: person => {
      const people = stored('people', 2, person);
      return tool({ ...foreign, commands: { one: read(reads) }, stored: [people] });
    },
  },
  {
    entry: 'migrate',
    about: 'version 1 of the stored kind people takes',
    of: '',
    made: person => {
      const people = stored('people', 2, z.object({ id: z.string() }));
      const migrated = people.migrate(1, person, ({ name }) => ({ id: name }));
      return tool({ ...foreign, commands: { one: read(reads) }, stored: [migrated] });
    },
  },
];

async function answerOf(made: Tool, argv: readonly string[]) {
  const { exitCode, stdout } = await run(made, argv);
  const { action, issues } = answerIn(stdout, z.unknown());
  return { exitCode, action, issues: issues.map(issue => [issue.code, issue.message]) };
}

const refusedWith = (message: string) => ({
  exitCode: 2,
  action: 'bug',
  issues: [['DECLARATION', message]],
});

for (const { what, schema, said } of REFUSED) {
  test(`${what} is refused once at every entry of a tool, before a handler runs`, async () => {
    handlers.length = 0;
    for (const { entry, about, of, made } of TOOLS) {
      const answer = await answerOf(made(past(schema())), ['one', '--name', 'Ada']);
      assert.deepEqual(answer, refusedWith(`${about} ${said(of)}`), entry);
    }
    assert.deepEqual(handlers, []);
  });
}

for (const { what, schema } of TAKEN) {
  test(`a schema with an end is taken at every entry of a tool: ${what}`, async () => {
    for (const { entry, made } of TOOLS) {
      const answer = await answerOf(made(past(schema)), []);
      assert.deepEqual(answer, { exitCode: 0, action: 'none', issues: [] }, entry);
    }
  });
}

test('a stored kind that is a lazy of zod/mini is refused for a part of another version below it', async () => {
  const people = stored(
    'people',
    2,
    past(mini.lazy(() => past(zTest.object({ name: zTest.string() })))),
  );
  const made = tool({ ...foreign, commands: { one: read(reads) }, stored: [people] });
  const message = `version 2 of the stored kind people takes a schema of Zod 4.6.5 at its top, and ${SENTENCE}`;
  assert.deepEqual(await answerOf(made, []), refusedWith(message));
});

test('every call of a tool refuses the schema of another version, whatever it asks for', async () => {
  const input = past(zTest.object({ name: zTest.string() }));
  const one = read({ ...reads, input, example });
  const made = tool({ ...foreign, commands: { one, two: read(reads) } });
  const message = `foreign one takes a schema of Zod 4.6.5 at its top, and ${SENTENCE}`;
  for (const argv of [[], ['two'], ['schema'], ['one', '--help'], ['--version'], ['three']])
    assert.deepEqual(await answerOf(made, argv), refusedWith(message), argv.join(' '));
  const { action, issues } = await one.invoke({ name: 'Ada' });
  assert.deepEqual([action, issues.map(issue => issue.message)], ['bug', [message]]);
});

test('invoke of a command no tool lists refuses the schema of another version, before the command runs', async () => {
  handlers.length = 0;
  const cases: [schema: () => unknown, found: string][] = [
    [() => zTest.object({ name: zTest.string() }), 'a schema of Zod 4.6.5 at its top'],
    [() => z.object({ name: past(zTest.string()) }), 'a schema of Zod 4.6.5 at name'],
    [unstamped, 'a schema that bears no version of Zod at its top'],
    [() => z.object({ name: past(unstamped()) }), 'a schema that bears no version of Zod at name'],
  ];
  for (const [schema, found] of cases) {
    const person = past(schema());
    const name = 'Ada';
    const shared = global({ input: person, example });
    const output = { ...reads, output: person, run: () => ({ name: `${ran().ok}` }) };
    const answers = [
      {
        about: 'takes',
        of: '',
        answer: await read({ ...reads, input: person, example }).invoke({ name }),
      },
      { about: 'takes', of: '', answer: await shared.read(reads).invoke({ name }) },
      { about: 'answers', of: ' of its output', answer: await read(output).invoke({}) },
    ];
    for (const { about, of, answer } of answers) {
      const message = `the command that reads ${about} ${found}${of}, and ${SENTENCE}`;
      assert.deepEqual(
        [answer.action, answer.state, answer.issues.map(issue => [issue.code, issue.message])],
        ['bug', 'Nothing was changed.', [['DECLARATION', message]]],
      );
    }
  }
  assert.deepEqual(handlers, []);
});

test('a command of a global whose own input is of the version 3 API is made, and its call names the input', async () => {
  const shared = global({ input: z.object({ team: z.string() }), example: { team: 'core' } });
  const input = past(z3.object({ name: z3.string() }));
  const made = tool({ ...foreign, commands: { one: shared.read({ ...reads, input, example }) } });
  const message = `foreign one takes a schema that bears no version of Zod at its top, and ${SENTENCE}`;
  assert.deepEqual(await answerOf(made, ['one', '--name', 'Ada']), refusedWith(message));
});

test('a global of another version is refused once for each command that takes it', async () => {
  const shared = global({ input: past(zTest.object({ name: zTest.string() })), example });
  const commands = {
    one: shared.read(reads),
    two: shared.read(reads),
    three: shared.read({ ...reads, global: false }),
  };
  const { issues } = await answerOf(tool({ ...foreign, commands }), []);
  assert.deepEqual(
    issues.map(([, message]) => message),
    ['one', 'two'].map(
      word => `foreign ${word} takes a schema of Zod 4.6.5 at its top, and ${SENTENCE}`,
    ),
  );
});

test('a schema of a second copy that bears the version of adx is taken at every entry of a tool, as one of adx is', async () => {
  const { version } = z.string()._zod;
  const second = () => {
    const name = zTest.string();
    const person = zTest.object({ name });
    for (const { _zod } of [name, person]) Object.assign(_zod, { version });
    return person;
  };
  for (const schema of [() => z.object({ name: z.string() }), second]) {
    for (const { entry, made } of TOOLS) {
      const answer = await answerOf(made(past(schema())), []);
      assert.deepEqual(answer, { exitCode: 0, action: 'none', issues: [] }, entry);
    }
  }
});
