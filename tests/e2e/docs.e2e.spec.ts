/**
 * The answers of the docs: each call of a page's console blocks runs as a program, without a shell,
 * and the block must show what the program wrote, byte for byte.
 *
 * A call names a tool the page names before its block: it runs the last such file of proto/ whose
 * tool, called alone, answers to that name; `node <name>.ts` is the tool <name>, and
 * `pnpm exec adxcheck` runs adx's own bin over a tool of proto/. Each page runs in a home of its
 * own, from its fixture (tests/utils/fixtures.ts), its calls in order. A call alone answers its
 * terminal form through --output text; a pipe into jq runs jq, which the test needs on the machine.
 *
 * What holds, as SECURITY.md says it ("A page's calls run in the test"): no shell, only the
 * repository's own programs and jq, a file `cat` reads only below the test's home, and
 * ADX_MOCKS_ONLY for every call. The forms keep a call to what today's pages show; within them, a
 * call's arguments and its one variable are the page's and reach the program as written, which
 * reads or writes where they say. A page is source, and this test is no sandbox.
 *
 * A finding names the page's line and the call; where the answer differs, it shows what the
 * program wrote, to paste.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { trySync$ } from '@honeyglass/utils/ts';
import { parse } from 'unbash';
import type { Command, Word } from 'unbash';
import { wordsOf } from '#core';
import { answer, listen } from '../../mocks/server.mock.ts';
import { FIXTURES } from '../utils/fixtures.ts';
import type { Fixture } from '../utils/fixtures.ts';
import { namedFilesOf, pagesOf, parsePages, placed, protoFilesOf } from '../utils/pages.ts';
import type { Page } from '../utils/pages.ts';
import { program, scratch } from '../utils/program.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/**
 * One call's longest run, two minutes: adxcheck's report took 20 to 39 s on a laptop under load,
 * and a CI runner may take twice that, so only a hang reaches it.
 */
const CALL_MS = 120_000;

/**
 * ADX_MOCKS_ONLY for every call: any value keeps a tool's requests and programs that go through
 * adx's kit to its mocks (SECURITY.md, "A page's calls run in the test").
 */
const CLOSED = { ADX_MOCKS_ONLY: 'docs' };

/** adx's own bin, which `pnpm exec adxcheck` runs in a tool that installed adx. */
const ADXCHECK: string = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).bin.adxcheck;

/**
 * adxcheck's subcommands and options a page may write, those today's pages use (SECURITY.md, "A
 * page's calls run in the test"). Only the person adds one.
 */
const ADXCHECK_COMMANDS = new Set(['report']);
const ADXCHECK_OPTIONS = new Set(['--env']);

/** A tool's name as a call writes it alone, and as `node <name>.ts`. */
const NAME = /^[a-z][a-z0-9-]*$/;
const SCRIPT = /^([a-z][a-z0-9-]*)\.ts$/;

/** A path below /tmp a page names, which the test makes below the home: /tmp and one segment. */
const TMP = /^\/tmp\/[a-z0-9-]+(?:\/|$)/;

/**
 * The parts of a jq filter, those today's pages use: a field, the identity, an index or an
 * iteration, a bracket, a comma, a colon, a pipe, the alternative //, and a name. No string, no
 * variable, no ; and no format, so a filter reads no file (SECURITY.md, "A page's calls run in the
 * test").
 */
const JQ_PART =
  /\s*(\.[A-Za-z_][A-Za-z0-9_]*|\.|\[\d*\]|\/\/|[{}()[\],:|]|[A-Za-z_][A-Za-z0-9_]*)/y;

/** The jq functions a filter may call, those today's pages call. Only the person adds one. */
const JQ_FUNCTIONS = new Set(['keys']);

/**
 * A definition: the files of proto/ that are no program, so the test never runs one to ask its
 * name. CLAUDE.md: a `<name>.types.ts` is read by the typecheck and run by nothing; a
 * `<name>.test.ts` is a test, which tests/e2e/proto.e2e.spec.ts runs.
 */
const NO_PROGRAM = /\.(?:types|test)\.ts$/;

/** The forms of a call the test runs, for a finding. Only the person adds one. */
const FORMS =
  'write a tool the page names, alone, or piped into cat, or into jq with -c or -r and one filter of fields, [], {}, (), commas, pipes, // and keys, with at most one variable the tool declares before it; pnpm exec adxcheck report, each --env a variable the checked tool declares, then -- node and a tool of proto/; cat ~/<file>; or echo $?; put commands to type in an sh block';

/** A $ line of a console block, at its line in the page, and the lines below it up to the next. */
type Shown = { line: number; text: string; answer: string[] };

/** What follows a tool's call: nothing, a pipe into cat, or a pipe into jq with its words. */
type Pipe = { into: 'none' } | { into: 'cat' } | { into: 'jq'; words: string[] };

/** A variable a call sets, before the tool or with adxcheck's --env. */
type Variable = { name: string; value: string };

/** What adxcheck checks: the variables it passes, and the file of the tool, from the working directory. */
type Checked = { variables: Variable[]; script: string };

/** A call of a tool, with its words, the variable before it, the pipe after it, and what adxcheck checks. */
type Call = {
  kind: 'tool';
  name: string;
  words: string[];
  variable: Variable | null;
  pipe: Pipe;
  checked: Checked | null;
};

/** A line the test runs: echo $?, cat of a file below the home, or a call of a tool. */
type Form = { kind: 'echo' } | { kind: 'cat'; path: string } | Call;

/**
 * What a tool's schema tells the test: where each root lies, and the variables it reads. A root
 * that no variable moves has no `variable`.
 */
type Schema = {
  roots: { root: string; location?: string | null; variable?: string }[];
  variables: { variable: string }[];
};

/** What the program and the pipe after it wrote, and the exit code a shell reports for both. */
type Written = { stdout: string; stderr: string; exitCode: number | null };

// A tool's own answers, asked once per file: its name, called alone, and its schema.
const names = new Map<string, Promise<string | null>>();
const schemas = new Map<string, Promise<Schema | null>>();

const protoFiles = protoFilesOf(ROOT);

// Each $ line of a console block with the lines below it; null when the block opens otherwise.
function shownIn(content: string, line: number): Shown[] | null {
  const lines = content.slice(0, -1).split('\n');
  if (lines[0]?.startsWith('$ ') !== true) return null;
  const shown: Shown[] = [];
  lines.forEach((text, index) => {
    if (text.startsWith('$ ')) {
      shown.push({ line: line + 1 + index, text: text.slice(2), answer: [] });
    } else shown.at(-1)?.answer.push(text);
  });
  return shown;
}

// The line a $ line writes, read as a shell reads it; null for a line of no form the test runs.
function formOf(text: string, home: string): Form | null {
  if (text === 'echo $?') return { kind: 'echo' };
  const script = parse(text);
  const [statement, ...more] = script.commands;
  if (statement === undefined || more.length > 0 || (script.errors?.length ?? 0) > 0) return null;
  if (statement.background === true) return null;
  const { command } = statement;
  if (command.type === 'Pipeline') {
    if (command.prefixes.length > 0 || command.operators.some(operator => operator !== '|')) {
      return null;
    }
    const [first, second, ...rest] = command.commands;
    if (first?.type !== 'Command' || second?.type !== 'Command' || rest.length > 0) return null;
    const pipe = pipeOf(second, text, home);
    return pipe === null ? null : toolOf(first, text, home, pipe);
  }
  return command.type === 'Command' ? toolOf(command, text, home, { into: 'none' }) : null;
}

// A pipe into cat, or into jq with -c or -r and one filter of the parts the pages use, each of the
// two optional.
function pipeOf(command: Command, text: string, home: string): Pipe | null {
  if (command.prefix.length > 0) return null;
  const [program, ...rest] = wordsAt(command, text, home) ?? [];
  if (program === 'cat' && rest.length === 0) return { into: 'cat' };
  if (program !== 'jq') return null;
  const option = rest[0] === '-c' || rest[0] === '-r' ? rest[0] : undefined;
  const filters = option === undefined ? rest : rest.slice(1);
  const [filter, ...others] = filters;
  if (others.length > 0 || (filter !== undefined && filtered(filter) === false)) return null;
  return { into: 'jq', words: option === undefined ? filters : [option, ...filters] };
}

// Whether a jq filter is made only of the parts of JQ_PART, each name a function of JQ_FUNCTIONS or
// a key of an object, written right after its { or a comma inside it.
function filtered(filter: string): boolean {
  const parts: string[] = [];
  const reader = new RegExp(JQ_PART);
  while (reader.lastIndex < filter.length) {
    const part = reader.exec(filter)?.[1];
    if (part === undefined) return false;
    parts.push(part);
  }
  const open: string[] = [];
  return parts.every((part, index) => {
    if (part === '{' || part === '(' || part === '[') open.push(part);
    if (part === '}' || part === ')' || part === ']') open.pop();
    if (/^[A-Za-z_]/.test(part) === false) return true;
    const key = open.at(-1) === '{' && (parts[index - 1] === '{' || parts[index - 1] === ',');
    return key || JQ_FUNCTIONS.has(part);
  });
}

// A tool's call with at most one variable before it, adxcheck over a tool of proto/, or cat of
// one file below the home.
function toolOf(command: Command, text: string, home: string, pipe: Pipe): Form | null {
  const [assignment, ...others] = command.prefix;
  if (others.length > 0) return null;
  const variable = assignment === undefined ? null : variableOf(assignment);
  const words = wordsAt(command, text, home);
  if (variable === undefined || words === undefined) return null;
  const [first = '', second = '', third = ''] = words;
  // The test opens cat's file itself, so its path is held here (SECURITY.md, "A page's calls run
  // in the test"): below the home, no .. step; where it is opened, no link out of the home.
  if (first === 'cat') {
    const alone = words.length === 2 && variable === null && pipe.into === 'none';
    const below = second.startsWith(`${home}/`) && second.split('/').includes('..') === false;
    return alone && below ? { kind: 'cat', path: second } : null;
  }
  const call = { kind: 'tool', variable, pipe, checked: null } as const;
  if (first === 'node') {
    const script = SCRIPT.exec(second)?.[1];
    return script === undefined ? null : { ...call, name: script, words: words.slice(2) };
  }
  if (first === 'pnpm') {
    if (second !== 'exec' || third !== 'adxcheck' || variable !== null) return null;
    const checked = checkedOf(words.slice(3));
    return checked === null ? null : { ...call, name: third, words: words.slice(3), checked };
  }
  if (first === 'echo' || NAME.test(first) === false) return null;
  return { ...call, name: first, words: words.slice(1) };
}

// What adxcheck checks, from its words: a subcommand and options of the lists, each --env a
// variable as NAME=value, then -- and `node <file>`; null for any other words.
function checkedOf(words: string[]): Checked | null {
  const [command = '', ...rest] = words;
  const at = rest.indexOf('--');
  if (ADXCHECK_COMMANDS.has(command) === false || at === -1) return null;
  const [node, script, ...more] = rest.slice(at + 1);
  if (node !== 'node' || script?.endsWith('.ts') !== true || more.length > 0) return null;
  const options = rest.slice(0, at);
  const variables: Variable[] = [];
  for (let index = 0; index < options.length; index += 2) {
    const [option = '', value = ''] = options.slice(index, index + 2);
    const name = /^([A-Z][A-Z0-9_]*)=/.exec(value)?.[1];
    if (ADXCHECK_OPTIONS.has(option) === false || name === undefined) return null;
    variables.push({ name, value: value.slice(name.length + 1) });
  }
  return { variables, script };
}

// NAME=value before a call, its value one word or empty; undefined for any other assignment.
function variableOf(item: Command['prefix'][number]) {
  if (item.type !== 'Assignment' || item.append === true || item.index !== undefined) return;
  if (item.value.type !== 'Word') return;
  const raw = item.value.text;
  const [value, ...more] = raw === '' ? [''] : (wordsOf(raw) ?? []);
  return value === undefined || more.length > 0 ? undefined : { name: item.name, value };
}

// The words of a command as wordsOf of adx reads a plain call, from its name to its end, with each
// unquoted ~/ at the start of a word written as the home, as POSIX 2.6.1 expands a tilde-prefix.
function wordsAt(command: Command, text: string, home: string): string[] | undefined {
  const { name } = command;
  if (name === undefined) return undefined;
  const starts = [name, ...command.suffix]
    .filter((item): item is Word => item.type === 'Word' && item.text.startsWith('~/'))
    .map(word => word.pos - name.pos)
    .sort((a, b) => b - a);
  let line = text.slice(name.pos, command.end);
  for (const at of starts) line = `${line.slice(0, at)}${home}${line.slice(at + 1)}`;
  return wordsOf(line);
}

// The name a file's tool answers called alone; null for a file that is no tool.
function nameOf(t: TestContext, file: string): Promise<string | null> {
  const asked = names.get(file) ?? resultOf(t, file, []).then(result => nameIn(result));
  names.set(file, asked);
  return asked;
}

// What a file's tool answers to schema: its roots and its variables; null for a file that is no
// tool.
function schemaOf(t: TestContext, file: string): Promise<Schema | null> {
  const asked = schemas.get(file) ?? resultOf(t, file, ['schema']).then(result => schemaIn(result));
  schemas.set(file, asked);
  return asked;
}

// The result a file answers to its words, in a home of its own; null when it answers no JSON.
async function resultOf(t: TestContext, file: string, words: string[]): Promise<unknown> {
  const call = { home: await scratch(t), env: CLOSED, timeout: CALL_MS };
  const ran = await program(join(ROOT, file), words, call);
  const { data } = trySync$((): unknown => JSON.parse(ran.stdout));
  return typeof data === 'object' && data !== null ? Reflect.get(data, 'result') : null;
}

function nameIn(result: unknown): string | null {
  if (typeof result !== 'object' || result === null) return null;
  const name: unknown = Reflect.get(result, 'name');
  return typeof name === 'string' ? name : null;
}

function schemaIn(result: unknown): Schema | null {
  if (typeof result !== 'object' || result === null) return null;
  const roots: unknown = Reflect.get(result, 'roots');
  const variables: unknown = Reflect.get(result, 'variables');
  return Array.isArray(roots) && Array.isArray(variables) ? { roots, variables } : null;
}

// The file a call runs: adx's adxcheck, or the last file named before the block whose tool
// answers to the call's name.
async function fileOf(
  t: TestContext,
  call: Call,
  named: { file: string; line: number }[],
  before: number,
): Promise<string | null> {
  if (call.checked !== null) return ADXCHECK.replace(/^\.\//, '');
  const candidates = named
    .filter(({ file, line }) => line < before && NO_PROGRAM.test(file) === false)
    .reverse();
  for (const { file } of candidates) if ((await nameOf(t, file)) === call.name) return file;
  return null;
}

// The file adxcheck checks, held by the file its path resolves to from the working directory, where
// adxcheck starts it: a tool file of the walk of proto/ (SECURITY.md, "A page's calls run in the
// test"); null for any other file.
function checkedFileOf(checked: Checked, cwd: string) {
  const file = relative(ROOT, resolve(cwd, checked.script));
  return protoFiles.includes(file) && NO_PROGRAM.test(file) === false ? file : null;
}

/**
 * @param t - the test the page's home, server and lookups belong to
 * @param page - a page of pagesOf or parsePages
 * @param fixture - what the page starts from
 * @param path - the PATH the test finds jq on
 * @returns a finding for each call that does not write what its block shows, in the page's order
 */
async function findingsOf(
  t: TestContext,
  page: Page,
  fixture: Fixture,
  path = process.env['PATH'] ?? '',
): Promise<string[]> {
  const blocks = placed(page).filter(
    ({ token }) => token.type === 'fence' && token.info === 'console',
  );
  if (blocks.length === 0) return [];
  const home = await scratch(t);
  const cwd = fixture.cwd === undefined ? home : join(ROOT, fixture.cwd);
  const env = { ...CLOSED, ...(await served(t, fixture)) };
  for (const name of fixture.tmp ?? []) mkdirSync(join(home, 'tmp', name), { recursive: true });
  const named = namedFilesOf(page, protoFiles);
  const findings: string[] = [];
  const planned: { shown: Shown; form: Form; file: string | null }[][] = [];
  for (const { token, line } of blocks) {
    const shown = shownIn(token.content, line);
    if (shown === null) {
      findings.push(
        `${page.file}:${line} the console block opens with no call: a console block holds calls and what they write; show output no call of the page makes as text`,
      );
      continue;
    }
    const calls = [];
    for (const one of shown) {
      const at = `${page.file}:${one.line} $ ${one.text}`;
      const form = formOf(one.text, home);
      if (form === null) {
        findings.push(`${at} is no call the test runs: ${FORMS}`);
        continue;
      }
      const file = form.kind === 'tool' ? await fileOf(t, form, named, line) : null;
      if (form.kind === 'tool' && file === null) {
        findings.push(
          `${at} calls ${form.name}, and no file named before the block is a tool named ${form.name}: name its file of proto/ as inline code before the block`,
        );
        continue;
      }
      if (form.kind === 'tool' && form.checked !== null) {
        if (checkedFileOf(form.checked, cwd) === null) {
          findings.push(
            `${at} has adxcheck check ${form.checked.script}, which is no tool of proto/ from the working directory: name a tool's file of proto/`,
          );
          continue;
        }
      }
      calls.push({ shown: one, form, file });
    }
    planned.push(calls);
  }
  const files = [...new Set(planned.flat().flatMap(({ file }) => (file === null ? [] : [file])))];
  findings.push(...(await seededFindings(t, page, fixture, files, home, cwd)));
  const missing: Shown[] = [];
  for (const calls of planned) {
    let exitCode: number | null = null;
    for (const { shown, form, file } of calls) {
      const at = `${page.file}:${shown.line} $ ${shown.text}`;
      if (form.kind === 'echo') {
        const followed = exitCode === null ? [`${at} follows no call in its block: ${FORMS}`] : [];
        const code =
          exitCode === null ? [] : compared(at, shown, `${exitCode}\n`, home, 'the call above it');
        findings.push(...followed, ...code);
        continue;
      }
      if (form.kind === 'cat') {
        // a file that is missing is no link; its read says so below
        const real = trySync$(() => realpathSync(form.path));
        if (real.error === null && real.data.startsWith(`${realpathSync(home)}/`) === false) {
          findings.push(`${at} reads a link that leads out of the test's home: cat a file below ~`);
          continue;
        }
        // A block ends each line it shows: its last line break stands for the end of the file,
        // whether or not the file ends in one, as adx writes a JSON file without one.
        const read = trySync$(() => readFileSync(form.path, 'utf8'));
        const bytes =
          read.error === null ? read.data.replace(/(?<!\n)$/, '\n') : `${read.error.message}\n`;
        findings.push(...compared(at, shown, bytes, home, 'the calls above it, or the fixture'));
        exitCode = read.error === null ? 0 : 1;
        continue;
      }
      if (file === null || (form.pipe.into === 'jq' && missing.length > 0)) {
        if (file !== null) missing.push(shown);
        continue;
      }
      const variable = await variableFinding(t, at, form, file, cwd, env);
      if (variable !== null) {
        findings.push(variable);
        continue;
      }
      const ran = await written(form, file, { home, cwd, env, path });
      if (ran === null) {
        missing.push(shown);
        continue;
      }
      if (typeof ran === 'string') {
        findings.push(`${at} ${ran}`);
        continue;
      }
      exitCode = ran.exitCode;
      if (ran.stderr !== '') {
        findings.push(
          `${at} wrote to stderr, which a block cannot show beside stdout:\n${indented(ran.stderr)}`,
        );
        continue;
      }
      findings.push(...compared(at, shown, ran.stdout, home, file));
    }
  }
  const [first, ...more] = missing;
  if (first !== undefined) {
    const others = more.length === 0 ? '' : `, as ${more.length} more calls of the page do`;
    findings.push(
      `${page.file}:${first.line} $ ${first.text} pipes into jq${others}, and jq is not installed: pnpm test runs jq for the answers of the docs; install jq 1.7 or later`,
    );
  }
  return findings;
}

// The server of a fixture, on 127.0.0.1 for the test t, and the variables that name it.
async function served(t: TestContext, fixture: Fixture): Promise<Record<string, string>> {
  const { server } = fixture;
  if (server === undefined) return {};
  const url = await listen(t, (request, response) => {
    const route = `${request.method} ${new URL(request.url ?? '/', 'http://127.0.0.1').pathname}`;
    if (server.dropped.includes(route)) request.socket.destroy();
    else if (server.busy.includes(route)) response.writeHead(503).end();
    else answer(server.routes, request, response);
  });
  return { ADX_MOCK_ORIGINS: url, [server.variable]: url, ...server.env };
}

// Copies each folder of the fixture's seed where its root lies, as the kit places a seed: a root
// with a variable at its location below the home, a root without one in the working directory.
async function seededFindings(
  t: TestContext,
  page: Page,
  fixture: Fixture,
  files: string[],
  home: string,
  cwd: string,
): Promise<string[]> {
  const findings: string[] = [];
  for (const [root, folder] of Object.entries(fixture.seed ?? {})) {
    const places = new Set<string | null>();
    for (const file of files) {
      const roots = (await schemaOf(t, file))?.roots ?? [];
      for (const one of roots.filter(entry => entry.root === root)) {
        places.add(placeOf(one, home, cwd));
      }
    }
    const [place, ...more] = places;
    if (place === undefined || place === null || more.length > 0) {
      findings.push(
        `${page.file} seeds the root ${root}, which no tool the page runs places at one directory below its home: seed a root the page's tools have`,
      );
      continue;
    }
    mkdirSync(place, { recursive: true });
    cpSync(join(ROOT, folder), place, { recursive: true });
  }
  return findings;
}

// Where a root lies for a page's calls: below the home by its location, or for a root without a
// variable the working directory when that is the home; null where the test would write elsewhere.
function placeOf(root: Schema['roots'][number], home: string, cwd: string) {
  if (root.variable === undefined) return cwd === home ? home : null;
  const { location } = root;
  if (location === '~') return home;
  return location?.startsWith('~/') === true ? join(home, location.slice(2)) : null;
}

// A finding for a variable a call sets, before the tool or with adxcheck's --env, that the tool
// does not declare, or that the test sets itself; null when the call sets none, or each one it
// may (SECURITY.md, "A page's calls run in the test").
async function variableFinding(
  t: TestContext,
  at: string,
  call: Call,
  file: string,
  cwd: string,
  env: Record<string, string>,
): Promise<string | null> {
  const checkedFile = call.checked === null ? null : checkedFileOf(call.checked, cwd);
  const tool = checkedFile ?? file;
  const variables = [...(call.variable === null ? [] : [call.variable])];
  variables.push(...(call.checked?.variables ?? []));
  if (variables.length === 0) return null;
  const schema = await schemaOf(t, tool);
  const declared = [
    ...(schema?.roots ?? []).flatMap(root => (root.variable === undefined ? [] : [root.variable])),
    ...(schema?.variables ?? []).map(entry => entry.variable),
  ];
  const named = call.checked === null ? call.name : `the tool adxcheck checks`;
  const list = declared.length === 0 ? 'none' : declared.join(', ');
  const set = `set at most one variable the tool's schema names under roots or variables (${named} names ${list})`;
  for (const { name } of variables) {
    if (['PATH', 'HOME', ...Object.keys(env)].includes(name)) {
      return `${at} sets ${name}, which the test sets for every call of the page: ${set}`;
    }
    if (declared.includes(name) === false) {
      return `${at} sets ${name}, which ${named} does not declare: ${set}`;
    }
  }
  return null;
}

// Runs a tool's call, and jq after it; null when jq is not installed, and a reason when the call
// cannot run as its block shows it.
async function written(
  call: Call,
  file: string,
  {
    home,
    cwd,
    env,
    path,
  }: { home: string; cwd: string; env: Record<string, string>; path: string },
): Promise<Written | string | null> {
  const piped = call.pipe.into !== 'none';
  const mapped = (value: string) => (TMP.test(value) ? `${home}${value}` : value);
  const named = call.words
    .map(word => word.slice(word.indexOf('=') + 1))
    .find(value => TMP.test(value));
  const tmp =
    named ??
    (call.variable !== null && TMP.test(call.variable.value) ? call.variable.value : undefined);
  if (tmp !== undefined && piped === false) {
    return `names ${tmp} in a call alone, whose terminal form aligns its columns by the length of a path: pipe it into cat or jq`;
  }
  const words = call.words.map(word => {
    const equals = /^--[^=]+=/.test(word) ? word.indexOf('=') + 1 : 0;
    return `${word.slice(0, equals)}${mapped(word.slice(equals))}`;
  });
  const variable =
    call.variable === null ? {} : { [call.variable.name]: mapped(call.variable.value) };
  const ran = await program(join(ROOT, file), piped ? words : terminal(words), {
    home,
    cwd,
    env: { ...env, ...variable },
    timeout: CALL_MS,
  });
  if (ran.stderr !== '' || call.pipe.into === 'none') return ran;
  if (call.pipe.into === 'cat') return { ...ran, exitCode: 0 };
  const jq = spawnSync('jq', call.pipe.words, {
    input: ran.stdout,
    encoding: 'utf8',
    env: { PATH: path },
    timeout: CALL_MS,
  });
  if (jq.error !== undefined) {
    if ('code' in jq.error && jq.error.code === 'ENOENT') return null;
    return `pipes into jq, which did not run: ${jq.error.message}`;
  }
  return { stdout: jq.stdout, stderr: jq.stderr, exitCode: jq.status };
}

// The words of a call alone with --output text, which adx answers as at a terminal, before the
// first -- so it never reaches the program a call runs after it; a call that names its own
// --output keeps it.
function terminal(words: string[]) {
  if (words.some(word => word === '--output' || word.startsWith('--output='))) return words;
  const at = words.indexOf('--');
  return at === -1
    ? [...words, '--output', 'text']
    : [...words.slice(0, at), '--output', 'text', ...words.slice(at)];
}

// The findings of what a call wrote against its block: it differs, a line ends in a space an
// editor strips, or it names the test's home, which differs on every machine.
function compared(at: string, shown: Shown, written: string, home: string, source: string) {
  const actual = written.replaceAll(`${home}/tmp/`, '/tmp/');
  const expected = shown.answer.map(line => `${line}\n`).join('');
  const findings: string[] = [];
  if (actual.includes(home) || actual.includes(realpathSync(home))) {
    findings.push(
      `${at} answers with a path of the test's home, which differs on every machine: show a call whose answer names no path below ~`,
    );
  }
  if (actual.split('\n').some(line => line.endsWith(' '))) {
    findings.push(
      `${at} writes a line that ends in a space, which an editor strips from the block: pipe the call into cat or jq`,
    );
  }
  if (actual !== expected) {
    findings.push(
      [
        `${at} answers otherwise than the block: paste what the program wrote, or fix ${source}`,
        '  the page shows:',
        indented(expected),
        '  the program wrote:',
        indented(actual),
      ].join('\n'),
    );
  }
  return findings;
}

// A text as lines indented below a finding, its last line break left out.
function indented(text: string) {
  if (text === '') return '    (nothing)';
  const body = text.endsWith('\n') ? text.slice(0, -1) : `${text}  (no line break at the end)`;
  return body
    .split('\n')
    .map(line => `    ${line}`)
    .join('\n');
}

// Each fixture whose key names no page, and each folder of a seed or a working directory that is
// no directory of the repository.
function fixtureFindings(fixtures: Readonly<Record<string, Fixture>>, files: string[]): string[] {
  return Object.entries(fixtures).flatMap(([file, fixture]) => {
    const page = files.includes(file) ? [] : [`${file} has a fixture, and no page has that path`];
    const cwd = fixture.cwd === undefined ? [] : [fixture.cwd];
    const folders = [...Object.values(fixture.seed ?? {}), ...cwd];
    const missing = folders.filter(folder => {
      const at = join(ROOT, folder);
      return existsSync(at) === false || lstatSync(at).isDirectory() === false;
    });
    return [...page, ...missing.map(folder => `${file} names ${folder}, which is no directory`)];
  });
}

// A page the test makes, with its example and its body, read as pagesOf reads a page.
async function plantedPage(example: string, body: string[]): Promise<Page> {
  const text = ['---', `example: "${example}"`, '---', '', ...body, ''].join('\n');
  const { pages, issues } = await parsePages({ 'docs/planted.md': text });
  assert.deepEqual(issues, []);
  const [page] = pages;
  assert.ok(page !== undefined);
  return page;
}

/** A server of one ticket, for a planted page of remote.ts. */
const oneTicket: Fixture = {
  server: {
    routes: {
      'GET /projects/checkout-web/tickets/CW-112': {
        id: 'CW-112',
        title: 'Totals round twice',
        state: 'open',
        labels: ['bug'],
        body: '',
      },
    },
    busy: [],
    dropped: [],
    variable: 'TRACKER_URL',
    env: { TRACKER_TOKEN: 'test-token' },
  },
};

const FORMS_FINDING = `is no call the test runs: ${FORMS}`;

const { pages, issues } = await pagesOf(ROOT);
assert.deepEqual(issues, []);

test('each fixture names a page, and each folder it names is a directory', () => {
  const files = pages.map(page => page.file);
  assert.deepEqual(fixtureFindings(FIXTURES, files), []);
  const gone = { 'docs/gone.md': { seed: { home: 'proto/tests/nothing' }, cwd: 'proto/nowhere' } };
  assert.deepEqual(fixtureFindings(gone, files), [
    'docs/gone.md has a fixture, and no page has that path',
    'docs/gone.md names proto/tests/nothing, which is no directory',
    'docs/gone.md names proto/nowhere, which is no directory',
  ]);
});

for (const page of pages) {
  const calls = placed(page).some(
    ({ token }) => token.type === 'fence' && token.info === 'console',
  );
  if (calls === false) continue;
  test(`each call of ${page.file} writes what its block shows`, async t => {
    const findings = await findingsOf(t, page, FIXTURES[page.file] ?? {});
    if (findings.length > 0) assert.fail(findings.join('\n'));
  });
}

test('a wrong answer is a finding that shows what the program wrote', async t => {
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    '$ hello greet --name Ada',
    'greeting  Hello, Ada!',
    '$ hello greet --name Ada | cat',
    '{"ok":true,"result":{"greeting":"Hi, Ada!"}}',
    '$ hello greet --name Ada | jq -r .result.greeting',
    'Hello, Ada!',
    '$ echo $?',
    '1',
    '$ hello greet --name Ada --output json',
    '{"ok":true,"result":{"greeting":"Hello, Ada!"}}',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, page, {}), [
    [
      'docs/planted.md:8 $ hello greet --name Ada | cat answers otherwise than the block: paste what the program wrote, or fix proto/hello.ts',
      '  the page shows:',
      '    {"ok":true,"result":{"greeting":"Hi, Ada!"}}',
      '  the program wrote:',
      '    {"ok":true,"result":{"greeting":"Hello, Ada!"}}',
    ].join('\n'),
    [
      'docs/planted.md:12 $ echo $? answers otherwise than the block: paste what the program wrote, or fix the call above it',
      '  the page shows:',
      '    1',
      '  the program wrote:',
      '    0',
    ].join('\n'),
  ]);
});

test('a line of another form is refused before it runs', async t => {
  const lines = [
    'hello greet --name Ada > out.txt',
    'hello greet --name Ada | sort',
    "hello greet --name Ada | jq -c '.' | cat",
    'hello greet --name Ada && hello',
    "hello greet --name Ada | jq --arg x y '.'",
    'hello greet --name "$USER"',
    'hello greet --name ~ada',
    'HELLO_HOME=/a NOTES_HOME=/b hello greet',
    'cat /etc/hosts',
    'cat ~/../outside',
    'node --test',
    'pnpm exec nothing',
  ];
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    ...lines.map(line => `$ ${line}`),
    '```',
    '',
    '```console',
    'output with no call',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, page, {}), [
    ...lines.map((line, index) => `docs/planted.md:${6 + index} $ ${line} ${FORMS_FINDING}`),
    'docs/planted.md:20 the console block opens with no call: a console block holds calls and what they write; show output no call of the page makes as text',
  ]);
});

test('cat reads no link that leads out of the home', async t => {
  const outside = await scratch(t);
  writeFileSync(join(outside, 'secret.txt'), 'outside the home\n');
  const seed = await scratch(t);
  mkdirSync(join(seed, 'friends'));
  writeFileSync(join(seed, 'friends/ada.json'), '{"name":"ada","lang":"de"}');
  symlinkSync(join(outside, 'secret.txt'), join(seed, 'friends/link.json'));
  const page = await plantedPage('proto/hello2.ts', [
    '```console',
    '$ cat ~/.hello/friends/ada.json',
    '{"name":"ada","lang":"de"}',
    '$ cat ~/.hello/friends/link.json',
    'outside the home',
    '$ hello greet --name Ada | jq -c .ok',
    'true',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, page, { seed: { home: relative(ROOT, seed) } }), [
    "docs/planted.md:8 $ cat ~/.hello/friends/link.json reads a link that leads out of the test's home: cat a file below ~",
  ]);
});

test('a jq filter holds only fields, brackets, commas, pipes, // and keys, so it reads no file', async t => {
  const secret = await scratch(t);
  const filters = [
    `import "secret" as $s {search: "${secret}"}; $s`,
    'import "package" as $p {search: "."}; $p[0].name',
    `include "lib" {search: "${secret}"}; leaked`,
    'input',
    'env.PATH',
    '$ENV',
    'getpath(["a"])',
    '@base64',
    '.result | tojson',
    '{(env): 1}',
  ];
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    ...filters.map(filter => `$ hello greet --name Ada | jq -r '${filter}'`),
    "$ hello greet --name Ada | jq -c '(.result | {greeting}), .ok // .action, [.result | keys]'",
    '{"greeting":"Hello, Ada!"}',
    'true',
    '[["greeting"]]',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, page, {}), [
    ...filters.map(
      (filter, index) =>
        `docs/planted.md:${6 + index} $ hello greet --name Ada | jq -r '${filter}' ${FORMS_FINDING}`,
    ),
  ]);
});

test('adxcheck checks only a tool of proto/, with the options the pages use, and nothing it would run starts', async t => {
  const out = await scratch(t);
  const forms = [
    `pnpm exec adxcheck report -- touch ${out}/touched | jq -c '.ok'`,
    `pnpm exec adxcheck report -- sh -c 'echo ran > ${out}/shell' | jq -c '.ok'`,
    "pnpm exec adxcheck report -- curl -s https://example.com | jq -c '.ok'",
    "pnpm exec adxcheck run -- node bin/tracker.ts | jq -c '.ok'",
    "pnpm exec adxcheck report --skill-file /etc/hosts -- node bin/tracker.ts | jq -c '.ok'",
    "pnpm exec adxcheck report --seed home=/etc -- node bin/tracker.ts | jq -c '.ok'",
    "pnpm exec adxcheck report -- node bin/tracker.ts --extra | jq -c '.ok'",
    'pnpm exec adxcheck report --output text -- node bin/tracker.ts',
  ];
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    ...forms.map(line => `$ ${line}`),
    "$ pnpm exec adxcheck report --env NODE_OPTIONS=--require=./x.js -- node bin/tracker.ts | jq -c '.ok'",
    "$ pnpm exec adxcheck report -- node ../../index.ts | jq -c '.ok'",
    "$ pnpm exec adxcheck report -- node tests/tracker.test.ts | jq -c '.ok'",
    '```',
  ]);
  const set =
    "set at most one variable the tool's schema names under roots or variables (the tool adxcheck checks names TRACKER_URL, TRACKER_TOKEN)";
  assert.deepEqual(await findingsOf(t, page, { cwd: 'proto/tracker' }), [
    ...forms.map((line, index) => `docs/planted.md:${6 + index} $ ${line} ${FORMS_FINDING}`),
    "docs/planted.md:15 $ pnpm exec adxcheck report -- node ../../index.ts | jq -c '.ok' has adxcheck check ../../index.ts, which is no tool of proto/ from the working directory: name a tool's file of proto/",
    "docs/planted.md:16 $ pnpm exec adxcheck report -- node tests/tracker.test.ts | jq -c '.ok' has adxcheck check tests/tracker.test.ts, which is no tool of proto/ from the working directory: name a tool's file of proto/",
    `docs/planted.md:14 $ pnpm exec adxcheck report --env NODE_OPTIONS=--require=./x.js -- node bin/tracker.ts | jq -c '.ok' sets NODE_OPTIONS, which the tool adxcheck checks does not declare: ${set}`,
  ]);
  assert.equal(existsSync(join(out, 'touched')), false);
  assert.equal(existsSync(join(out, 'shell')), false);
});

test('a variable is set only where the tool declares it and the test does not set it', async t => {
  const hello = await plantedPage('proto/hello.ts', [
    '```console',
    '$ NODE_OPTIONS=--require=./x.js hello greet --name Ada',
    '$ PATH=/x hello greet --name Ada',
    '$ HOME=/x hello greet --name Ada',
    '$ TRACKER_TOKEN=x hello greet --name Ada',
    '```',
  ]);
  const set =
    "set at most one variable the tool's schema names under roots or variables (hello names none)";
  assert.deepEqual(await findingsOf(t, hello, {}), [
    `docs/planted.md:6 $ NODE_OPTIONS=--require=./x.js hello greet --name Ada sets NODE_OPTIONS, which hello does not declare: ${set}`,
    `docs/planted.md:7 $ PATH=/x hello greet --name Ada sets PATH, which the test sets for every call of the page: ${set}`,
    `docs/planted.md:8 $ HOME=/x hello greet --name Ada sets HOME, which the test sets for every call of the page: ${set}`,
    `docs/planted.md:9 $ TRACKER_TOKEN=x hello greet --name Ada sets TRACKER_TOKEN, which hello does not declare: ${set}`,
  ]);
  const tracker = await plantedPage('proto/tracker/bin/tracker.ts', [
    '```console',
    '$ TRACKER_URL=http://127.0.0.1:1 tracker whoami | cat',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, tracker, oneTicket), [
    "docs/planted.md:6 $ TRACKER_URL=http://127.0.0.1:1 tracker whoami | cat sets TRACKER_URL, which the test sets for every call of the page: set at most one variable the tool's schema names under roots or variables (tracker names TRACKER_URL, TRACKER_TOKEN)",
  ]);
});

test('a call runs only a tool the page names before its block', async t => {
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    '$ tracker whoami | cat',
    '```',
    '',
    'The tracker is `proto/tracker/bin/tracker.ts`.',
  ]);
  assert.deepEqual(await findingsOf(t, page, {}), [
    'docs/planted.md:6 $ tracker whoami | cat calls tracker, and no file named before the block is a tool named tracker: name its file of proto/ as inline code before the block',
  ]);
});

test('jq writing to stderr is a finding, and jq missing is one finding for the page', async t => {
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    "$ hello greet --name Ada | jq -c '.result.greeting.x'",
    '$ hello greet --name Ada | jq -r .result.greeting',
    'Hello, Ada!',
    '$ hello greet --name Ada | jq -c .ok',
    'true',
    '```',
  ]);
  const [stderr, ...more] = await findingsOf(t, page, {});
  assert.deepEqual(more, []);
  assert.match(
    stderr ?? '',
    /^docs\/planted\.md:6 \$ hello greet --name Ada \| jq -c '\.result\.greeting\.x' wrote to stderr, which a block cannot show beside stdout:\n {4}jq: error .*Cannot index string/,
  );
  assert.deepEqual(await findingsOf(t, page, {}, '/nowhere'), [
    "docs/planted.md:6 $ hello greet --name Ada | jq -c '.result.greeting.x' pipes into jq, as 2 more calls of the page do, and jq is not installed: pnpm test runs jq for the answers of the docs; install jq 1.7 or later",
  ]);
});

test('an answer whose line ends in a space, or that names the test home, is a finding', async t => {
  const remote = await plantedPage('proto/examples/remote.ts', [
    '```console',
    '$ tracker ticket show --project checkout-web --id CW-112',
    '```',
  ]);
  const [space, differs, ...more] = await findingsOf(t, remote, oneTicket);
  assert.deepEqual(more, []);
  assert.equal(
    space,
    'docs/planted.md:6 $ tracker ticket show --project checkout-web --id CW-112 writes a line that ends in a space, which an editor strips from the block: pipe the call into cat or jq',
  );
  assert.match(differs ?? '', /answers otherwise than the block/);
  const moved = await plantedPage('proto/hello2.ts', [
    '```console',
    "$ hello --home ~/nope | jq -r '.issues[0].message'",
    '$ hello --home /tmp/h',
    '$ hello --home=/tmp/h',
    '```',
  ]);
  const [home, ...rest] = await findingsOf(t, moved, {});
  assert.equal(
    home,
    "docs/planted.md:6 $ hello --home ~/nope | jq -r '.issues[0].message' answers with a path of the test's home, which differs on every machine: show a call whose answer names no path below ~",
  );
  assert.deepEqual(rest.slice(1), [
    'docs/planted.md:7 $ hello --home /tmp/h names /tmp/h in a call alone, whose terminal form aligns its columns by the length of a path: pipe it into cat or jq',
    'docs/planted.md:8 $ hello --home=/tmp/h names /tmp/h in a call alone, whose terminal form aligns its columns by the length of a path: pipe it into cat or jq',
  ]);
});

test('a seed of a root no tool of the page has, and echo $? first, are findings', async t => {
  const page = await plantedPage('proto/hello.ts', [
    '```console',
    '$ echo $?',
    '$ hello greet --name Ada | jq -r .result.greeting',
    'Hello, Ada!',
    '```',
  ]);
  assert.deepEqual(await findingsOf(t, page, { seed: { module: 'tests/fixtures/gomod' } }), [
    "docs/planted.md seeds the root module, which no tool the page runs places at one directory below its home: seed a root the page's tools have",
    `docs/planted.md:6 $ echo $? follows no call in its block: ${FORMS}`,
  ]);
});
