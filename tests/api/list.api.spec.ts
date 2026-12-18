import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import {
  detailOf,
  dir,
  global,
  list,
  marker,
  paged,
  read,
  Refused,
  root,
  step,
  tool,
} from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const Language = z.object({
  code: z.string().describe('the language code'),
  name: z.string(),
  hello: z.string(),
  formal: z.string().optional(),
});

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  { code: 'fr', name: 'French', hello: 'Salut', formal: 'Bonjour' },
];

const Script = z.enum(['latin', 'arabic']).optional();

const languages = list({
  description: 'lists the languages',
  input: z.object({ script: Script }),
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 2,
  run: ({ script }, { page }) =>
    paged(
      LANGUAGES.filter(l => script === undefined || (l.code === 'ar') === (script === 'arabic')),
      page,
    ),
  next: () => [step('greet in one of them')],
  text: item => `${item.code}:\n${item.hello}`,
});

const language = read({
  description: 'shows one language in full',
  input: z.object({ code: z.string(), script: Script }),
  example: { code: 'de' },
  values: { code: detailOf(languages) },
  output: z.union([Language, z.object({})]),
  run: ({ code }) => LANGUAGES.find(l => l.code === code) ?? {},
});

/** Each cursor the server list was asked with. */
const cursors: string[] = [];

const tickets = list({
  description: 'lists the tickets a server pages',
  item: z.object({ id: z.string() }),
  key: 'id',
  fields: [],
  run: (_, { page }) => {
    cursors.push(page.cursor);
    const nextCursor = page.cursor === '' ? { nextCursor: 'eyJvIjo1MH0' } : {};
    return { items: [{ id: `CW-${page.size}` }], ...nextCursor, total: 73 };
  },
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { languages, language, tickets },
});

const Items = z.object({
  items: z.array(z.unknown()),
  nextCursor: z.string().optional(),
  total: z.number().optional(),
});

const answerOf = async (...argv: string[]) => {
  const { exitCode, stdout } = await run(hello, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

test('paged cuts one page out of an array, names the following one, and counts all', () => {
  const all = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(paged(all, { cursor: '', size: 2 }), {
    items: ['a', 'b'],
    nextCursor: '2',
    total: 5,
  });
  assert.deepEqual(paged(all, { cursor: '2', size: 2 }), {
    items: ['c', 'd'],
    nextCursor: '4',
    total: 5,
  });
  assert.deepEqual(paged(all, { cursor: '4', size: 2 }), { items: ['e'], total: 5 });
  assert.deepEqual(paged(all, { cursor: '9', size: 2 }), { items: [], total: 5 });
  assert.deepEqual(paged([], { cursor: '', size: 50 }), { items: [], total: 0 });
});

test('paged refuses a cursor it never names, at --cursor', () => {
  for (const cursor of ['abc', '-2', '0', '02', '1.5', ' 2', '2 ']) {
    assert.throws(
      () => paged(['a', 'b'], { cursor, size: 1 }),
      (error: unknown) =>
        error instanceof Refused &&
        error.kind === 'fix' &&
        error.issues.map(issue => [issue.code, issue.path?.join('.')]).join() ===
          'NOT_IN_LIST,cursor',
      cursor,
    );
  }
});

test('a list answers the outline: the key first, then the fields it names in fields', async () => {
  const { exitCode, stdout } = await run(hello, ['languages']);
  assert.equal(exitCode, 0);
  const listed = answerIn(stdout, z.object({ items: z.array(z.unknown()), total: z.number() }));
  assert.deepEqual(listed.result?.items, [
    { code: 'ar', name: 'Arabic' },
    { code: 'de', name: 'German' },
  ]);
  assert.equal(listed.result?.total, 5);
  assert.match(stdout, /"items":\[\{"code":"ar","name":"Arabic"\}/);
});

test('the steps of a list: the following page, the command for one item, then its own', async () => {
  const { next } = await answerOf('languages');
  assert.deepEqual(next, [
    { description: 'the following page', command: 'hello languages --cursor 2' },
    { description: 'shows one language in full', command: 'hello language', requires: ['code'] },
    { description: 'greet in one of them' },
  ]);
});

test('--cursor asks for the page a previous answer named, and the last page names none', async () => {
  const second = await answerOf('languages', '--cursor', '2');
  assert.deepEqual(Items.parse(second.result).items, [
    { code: 'en', name: 'English' },
    { code: 'eo', name: 'Esperanto' },
  ]);
  // invoke takes the cursor, and the fields, as fields of its input
  const invoked = await languages.invoke({ cursor: '2', fields: ['code', 'hello'] });
  assert.deepEqual(invoked.result, {
    items: [
      { code: 'en', hello: 'Hello' },
      { code: 'eo', hello: 'Saluton' },
    ],
    nextCursor: '4',
    total: 5,
  });
  assert.equal(second.next?.[0]?.command, 'hello languages --cursor 4');
  const last = await answerOf('languages', '--cursor', '4');
  assert.deepEqual(Items.parse(last.result), { items: [{ code: 'fr', name: 'French' }], total: 5 });
  assert.deepEqual(
    last.next?.map(step => step.description),
    ['shows one language in full', 'greet in one of them'],
  );
});

test('the following page and the detail command carry the fields of the call', async () => {
  const { next } = await answerOf('languages', '--script', 'latin', '--fields', 'code,formal');
  assert.deepEqual(
    next?.map(step => step.command),
    [
      'hello languages --script latin --fields code,formal --cursor 2',
      'hello language --script latin',
      undefined,
    ],
  );
});

test('a server cursor passes through to the handler and into the step', async () => {
  cursors.length = 0;
  const first = await answerOf('tickets');
  assert.deepEqual(first.result, {
    items: [{ id: 'CW-50' }],
    nextCursor: 'eyJvIjo1MH0',
    total: 73,
  });
  assert.deepEqual(first.next, [
    { description: 'the following page', command: 'hello tickets --cursor eyJvIjo1MH0' },
  ]);
  const second = await answerOf('tickets', '--cursor', 'eyJvIjo1MH0');
  assert.deepEqual(second.next, []);
  const dashed = await answerOf('tickets', '--cursor=-x');
  assert.equal(dashed.exitCode, 0);
  assert.deepEqual(cursors, ['', 'eyJvIjo1MH0', '-x']);
});

test('a cursor paged never named is refused at --cursor, with the first page', async () => {
  const argv = ['languages', '--script', 'latin', '--fields', 'code', '--cursor', 'abc'];
  const { exitCode, issues } = await answerOf(...argv);
  assert.equal(exitCode, 1);
  assert.deepEqual(
    issues?.map(i => [i.code, i.path, i.message, i.next[0]?.command]),
    [
      [
        'NOT_IN_LIST',
        'cursor',
        '"abc" is no cursor this list names',
        'hello languages --script latin --fields code',
      ],
    ],
  );
});

test('a list may have a field page of its own, since adx gives it --cursor', async () => {
  const blocks = list({
    description: 'lists the blocks of a page',
    input: z.object({ page: z.number() }),
    example: { page: 1 },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    run: ({ page }, ctx) => paged([{ id: `p${page}` }, { id: 'b' }], ctx.page),
    pageSize: 1,
  });
  const cv = tool({ name: 'cv', version: '0.1.0', description: 'x', commands: { blocks } });
  const first = answerIn((await run(cv, ['blocks', '--page', '3'])).stdout, z.unknown());
  assert.deepEqual(first.result, { items: [{ id: 'p3' }], nextCursor: '1', total: 2 });
  assert.equal(first.next[0]?.command, 'cv blocks --page 3 --cursor 1');
});

test('a page whose items do not show the key names no command for one item', async () => {
  const cut = await answerOf('languages', '--fields', 'name');
  assert.deepEqual(
    cut.next?.map(step => step.description),
    ['the following page', 'greet in one of them'],
  );
  const keyless = list({
    description: 'lists items without their key',
    item: z.object({ id: z.string().optional(), title: z.string() }),
    key: 'id',
    fields: ['title'],
    run: () => ({ items: [{ title: 'A' }] }),
  });
  const show = read({
    description: 'shows one',
    input: z.object({ id: z.string() }),
    example: { id: 'a' },
    values: { id: detailOf(keyless) },
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  });
  const tooled = tool({
    name: 'x',
    version: '0.1.0',
    description: 'x',
    commands: { keyless, show },
  });
  assert.deepEqual(answerIn((await run(tooled, ['keyless'])).stdout, z.unknown()).next, []);
});

test('a path rides along in the steps of a list as adx shows it, relative to its root', async t => {
  const project = await mkdtemp(join(tmpdir(), 'adx-list-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  await writeFile(join(project, 'go.mod'), '');
  await mkdir(join(project, 'internal', 'billing'), { recursive: true });
  const gomod = root('module', marker('go.mod'), { description: 'holds the files of the test' });
  const Finding = z.object({ id: z.string(), rule: z.string(), source: z.string() });
  const findings = list({
    description: 'checks the Go files of a directory',
    input: z.object({ dir: dir(gomod, { label: 'directory' }) }),
    example: { dir: '.' },
    item: Finding,
    key: 'id',
    fields: ['rule'],
    pageSize: 1,
    run: (_, { page }) =>
      paged(
        [
          { id: 'f-1', rule: 'error-wrap', source: 'x' },
          { id: 'f-2', rule: 'ctx-first', source: 'y' },
        ],
        page,
      ),
  });
  const finding = read({
    description: 'shows one finding in full',
    input: z.object({ dir: dir(gomod, { label: 'directory' }), id: z.string() }),
    example: { dir: '.', id: 'f-1' },
    values: { id: detailOf(findings) },
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  });
  const lintkit = tool({
    name: 'lintkit',
    version: '0.4.0',
    description: 'checks Go files',
    roots: [gomod],
    commands: { check: findings, finding },
  });
  for (const argv of [
    ['check', '--dir', './internal/billing/'],
    ['check', '--input', '{"dir":"internal//billing"}'],
  ]) {
    const { stdout } = await run(lintkit, argv, { cwd: project });
    assert.deepEqual(
      [argv, answerIn(stdout, z.unknown()).next?.map(step => step.command)],
      [
        argv,
        [
          'lintkit check --dir internal/billing --cursor 1',
          'lintkit finding --dir internal/billing',
        ],
      ],
    );
  }
});

test('a list with no item names no command for one item', async () => {
  const empty = list({
    description: 'lists nothing',
    item: z.object({ id: z.string(), title: z.string() }),
    key: 'id',
    fields: [],
    run: (_, { page }) => paged([], page),
  });
  const show = read({
    description: 'shows one',
    input: z.object({ id: z.string() }),
    example: { id: 'a' },
    values: { id: detailOf(empty) },
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  });
  const tooled = tool({ name: 'x', version: '0.1.0', description: 'x', commands: { empty, show } });
  const { exitCode, stdout } = await run(tooled, ['empty']);
  assert.deepEqual([exitCode, answerIn(stdout, z.unknown()).next], [0, []]);
});

test('--fields answers the named fields of each item, each whole', async () => {
  const { exitCode, result } = await answerOf('languages', '--fields', 'code,formal');
  assert.equal(exitCode, 0);
  assert.deepEqual(Items.parse(result).items, [
    { code: 'ar', formal: 'As-salamu alaykum' },
    { code: 'de', formal: 'Guten Tag' },
  ]);
});

test('--fields alone lists the fields of an item', async () => {
  const { exitCode, result } = await answerOf('languages', '--fields');
  assert.equal(exitCode, 0);
  assert.deepEqual(result, {
    option: 'fields',
    values: [
      { value: 'code', description: 'the language code' },
      { value: 'name' },
      { value: 'hello' },
      { value: 'formal' },
    ],
  });
});

test('a field an item does not have is refused with the call that lists them', async () => {
  const { exitCode, issues } = await answerOf('languages', '--fields', 'code,nmae');
  assert.equal(exitCode, 1);
  assert.deepEqual(
    issues?.map(i => [i.code, i.path, i.next[0]?.command]),
    [['NOT_IN_LIST', 'fields', 'hello languages --fields']],
  );
});

test('a read refuses --cursor, and a call that lists values refuses it beside', async () => {
  const onRead = await answerOf('language', '--code', 'de', '--cursor', '2');
  assert.deepEqual(
    onRead.issues?.map(i => [i.code, i.path]),
    [['UNKNOWN_OPTION', 'cursor']],
  );
  for (const argv of [
    ['languages', '--script', '--cursor', '2'],
    ['languages', '--fields', '--cursor', '2'],
    ['languages', '--cursor', '2', '--fields'],
    ['languages', '--fields', '', '--cursor', '2'],
  ]) {
    const beside = await answerOf(...argv);
    assert.deepEqual(
      [argv, beside.exitCode, beside.issues?.map(i => [i.code, i.path])],
      [argv, 1, [['UNKNOWN_OPTION', 'cursor']]],
    );
  }
});

test('at a terminal, a list prints each whole item on a line by its text; a cut one in adx form', async () => {
  const whole = await run(hello, ['languages'], { tty: true });
  assert.ok(
    whole.stdout.includes('\nresult:\n  ar:\\u{a}Marhaba\n  de:\\u{a}Hallo\n\nnext:\n'),
    whole.stdout,
  );
  const cut = await run(hello, ['languages', '--fields', 'hello'], { tty: true });
  assert.match(
    cut.stdout,
    /\nresult:\n {2}items {7}\[\{"hello":"Marhaba"\},\{"hello":"Hallo"\}\]\n/,
  );
});

test('schema of a list shows its listing and options; help names the cursor', async () => {
  // strict, so a key beside these fails, such as a schema of the item outside answer
  const Shown = z.strictObject({
    command: z.string(),
    description: z.string(),
    input: z.unknown(),
    listing: z.strictObject({ key: z.string(), fields: z.array(z.string()), pageSize: z.number() }),
    options: z.array(z.object({ option: z.string() }).catchall(z.unknown())),
    answer: z.record(z.string(), z.unknown()),
  });
  const shown = Shown.parse((await answerOf('schema', 'languages')).result);
  const Around = z.object({ properties: z.object({ result: z.unknown() }) });
  // prettier-ignore
  const item = { type: 'object', properties: { code: { type: 'string', description: 'the language code' }, name: { type: 'string' }, hello: { type: 'string' }, formal: { type: 'string' } }, additionalProperties: false };
  // prettier-ignore
  assert.deepEqual(Around.parse(shown.answer).properties.result, { anyOf: [{ type: 'object', properties: { items: { type: 'array', items: { anyOf: [{ ...item, required: ['code', 'name', 'hello'] }, item] } }, nextCursor: { type: 'string' }, total: { type: 'number' } }, required: ['items'], additionalProperties: false }, { type: 'null' }] });
  const schema = z.fromJSONSchema(shown.answer);
  for (const argv of [['languages'], ['languages', '--fields', 'hello']]) {
    const { stdout } = await run(hello, argv);
    assert.ok(schema.safeParse(JSON.parse(stdout)).success, argv.join(' '));
  }
  assert.deepEqual(shown.listing, { key: 'code', fields: ['code', 'name'], pageSize: 2 });
  assert.deepEqual(
    shown.options.map(o => o.option),
    ['--script', '--input', '--output', '--help', '--cursor', '--fields'],
  );
  assert.deepEqual(
    shown.options.find(o => o.option === '--cursor'),
    { option: '--cursor', type: 'string', description: 'the nextCursor of the previous answer' },
  );
  const help = await run(hello, ['languages', '--help'], { tty: true });
  assert.match(help.stdout, /\n {4}--cursor <cursor> {2}the nextCursor of the previous answer\n/);
  const sized = Shown.parse((await answerOf('schema', 'tickets')).result);
  assert.deepEqual([sized.listing.fields, sized.listing.pageSize], [['id'], 50]);
});

test('a global field rides along in the following page and the detail command, an own one of its name only in the page', async () => {
  const project = global({ input: z.object({ project: z.string() }), example: { project: 'web' } });
  const all = project.list({
    description: 'lists the tickets',
    item: z.object({ id: z.string(), title: z.string() }),
    key: 'id',
    fields: [],
    pageSize: 1,
    run: (_, { page }) =>
      paged(
        [
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' },
        ],
        page,
      ),
  });
  const show = project.read({
    description: 'shows one ticket',
    input: z.object({ id: z.string() }),
    example: { id: 'a' },
    values: { id: detailOf(all) },
    output: z.object({ id: z.string() }),
    run: ({ id }) => ({ id }),
  });
  // its own project never passed the checks of the global one, so the detail command lacks it
  const archived = project.list({
    description: 'lists the archived tickets of a project',
    global: false,
    input: z.object({ project: z.string() }),
    example: { project: 'web' },
    item: z.object({ id: z.string() }),
    key: 'id',
    fields: [],
    pageSize: 1,
    run: (_, { page }) => paged([{ id: 'a' }, { id: 'b' }], page),
  });
  const restore = project.effect({
    description: 'restores one ticket',
    input: z.object({ id: z.string() }),
    example: { id: 'a' },
    values: { id: detailOf(archived) },
    plan: {
      output: z.object({ id: z.string() }),
      run: ({ id }) => ({ id }),
    },
  });
  const tracker = tool({
    name: 'tracker',
    version: '0.1.0',
    description: 'x',
    commands: { ticket: { list: all, show, archived, restore } },
  });
  const { stdout } = await run(tracker, ['ticket', 'list', '--project', 'web']);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).next?.map(step => step.command),
    ['tracker ticket list --project web --cursor 1', 'tracker ticket show --project web'],
  );
  const old = await run(tracker, ['ticket', 'archived', '--project', 'old']);
  assert.deepEqual(
    answerIn(old.stdout, z.unknown()).next?.map(step => [step.command, step.requires]),
    [
      ['tracker ticket archived --project old --cursor 1', undefined],
      ['tracker ticket restore', ['project', 'id']],
    ],
  );
});

test('a list whose outline hides a field needs exactly one command for one item', async () => {
  const hiding = () =>
    list({
      description: 'lists',
      item: z.object({ id: z.string(), body: z.string() }),
      key: 'id',
      fields: [],
      run: (_, { page }) => paged([], page),
    });
  const shows = (of: ReturnType<typeof hiding>) =>
    read({
      description: 'shows one',
      input: z.object({ id: z.string() }),
      example: { id: 'a' },
      values: { id: detailOf(of) },
      output: z.object({ id: z.string() }),
      run: ({ id }) => ({ id }),
    });
  const none = hiding();
  const twice = hiding();
  const cases: Parameters<typeof tool>[0]['commands'][] = [
    { all: none },
    { all: twice, one: shows(twice), other: shows(twice) },
    { all: list({ ...spec(), pageSize: 0 }) },
  ];
  for (const commands of cases) {
    const broken = tool({ name: 'x', version: '0.1.0', description: 'x', commands });
    const { exitCode, stdout } = await run(broken, ['all']);
    assert.deepEqual(
      [exitCode, answerIn(stdout, z.unknown()).issues?.map(i => i.code)],
      [2, ['DECLARATION']],
    );
  }
  const shown = hiding();
  const fine = tool({
    name: 'x',
    version: '0.1.0',
    description: 'x',
    commands: { shown, one: shows(shown) },
  });
  assert.equal((await run(fine, ['shown'])).exitCode, 0);
});

// A list that hides nothing, for a page size of its own.
function spec() {
  return {
    description: 'lists',
    item: z.object({ id: z.string() }),
    key: 'id' as const,
    fields: [],
    run: () => ({ items: [] }),
  };
}
