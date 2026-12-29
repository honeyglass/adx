import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { program, scratch } from '../utils/program.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const RUNNER = join(ROOT, 'eslint/lint.ts');
const CONFIG = join(ROOT, 'eslint.config.ts');
const ESLINT = join(
  dirname(fileURLToPath(import.meta.resolve('eslint/package.json'))),
  'bin/eslint.js',
);

const RULE = '@typescript-eslint/consistent-type-assertions';
const CAST = "export const port = JSON.parse('1') as number;";

test('a file without a finding passes the lint', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{}');
  await writeFile(join(directory, 'port.ts'), 'export const port = 1;\n');
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 0, run.stdout + run.stderr);
});

test('a type assertion but as const fails the lint', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{}');
  await writeFile(join(directory, 'cast.ts'), `${CAST}\n`);
  assert.equal(spawnSync('git', ['add', 'cast.ts'], { cwd: directory }).status, 0);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, new RegExp(RULE));
  assert.match(run.stdout, /\(1 error, 0 warnings\)/);
});

test('any written as a type fails the lint in tests/ too, which the rules of the code leave out', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await mkdir(join(directory, 'tests'));
  await writeFile(join(directory, 'tests/port.ts'), 'export const port: any = 1;\n');
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, /@typescript-eslint\/no-explicit-any/);
  assert.match(run.stdout, /\(1 error, 0 warnings\)/);
});

for (const { rule, text } of [
  { rule: 'no-unsafe-assignment', text: "export const port: number = JSON.parse('1');\n" },
  { rule: 'no-unsafe-argument', text: "export const port = Math.abs(JSON.parse('1'));\n" },
  {
    rule: 'no-unsafe-return',
    text: "export function port(): number {\n  return JSON.parse('1');\n}\n",
  },
  {
    rule: 'no-unsafe-member-access',
    text: "export function port() {\n  JSON.parse('1').port;\n}\n",
  },
  { rule: 'no-unsafe-call', text: "export function port() {\n  JSON.parse('1')();\n}\n" },
]) {
  test(`any that flows on fails the lint by ${rule}`, async t => {
    const directory = await scratch(t);
    assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
    await writeFile(join(directory, 'tsconfig.json'), '{}');
    await writeFile(join(directory, 'port.ts'), text);
    const run = await program(RUNNER, [], { home: directory });
    assert.equal(run.exitCode, 1, run.stderr);
    assert.match(run.stdout, new RegExp(`@typescript-eslint/${rule}`));
    assert.match(run.stdout, /\(1 error, 0 warnings\)/);
  });
}

test('a switch that leaves a member out fails the lint', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{ "compilerOptions": { "strict": true } }');
  await mkdir(join(directory, 'schemas'));
  const text =
    "export function port(side: 'left' | 'right') {\n  switch (side) {\n    case 'left':\n      return 1;\n  }\n}\n";
  await writeFile(join(directory, 'schemas/port.ts'), text);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, /@typescript-eslint\/switch-exhaustiveness-check/);
  assert.match(run.stdout, /\(1 error, 0 warnings\)/);
});

const COMMENTS = [
  {
    form: 'eslint-disable-next-line',
    text: `// eslint-disable-next-line ${RULE}\n${CAST}\n`,
    warnings: 1,
  },
  {
    form: 'eslint-disable with eslint-enable',
    text: `/* eslint-disable ${RULE} */\n${CAST}\n/* eslint-enable ${RULE} */\n`,
    warnings: 2,
  },
  { form: 'eslint with the rule off', text: `/* eslint ${RULE}: "off" */\n${CAST}\n`, warnings: 1 },
  { form: 'eslint-disable-line', text: `${CAST} // eslint-disable-line ${RULE}\n`, warnings: 1 },
];

for (const { form, text, warnings } of COMMENTS) {
  test(`a comment ${form} leaves the finding and fails the lint by a warning of its own`, async t => {
    const directory = await scratch(t);
    assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
    await writeFile(join(directory, 'tsconfig.json'), '{}');
    await writeFile(join(directory, 'cast.ts'), text);
    const run = await program(RUNNER, [], { home: directory });
    assert.equal(run.exitCode, 1, run.stderr);
    assert.match(run.stdout, new RegExp(RULE));
    assert.match(run.stdout, new RegExp(`\\(1 error, ${warnings} warnings?\\)`));
  });
}

test('a comment that switches a rule off fails the lint where nothing is found', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{}');
  const text = `// eslint-disable-next-line ${RULE}\nexport const port = 1;\n`;
  await writeFile(join(directory, 'port.ts'), text);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, /\(0 errors, 1 warning\)/);
});

test('a file of suppressions beside a finding changes nothing', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{}');
  const suppressions = JSON.stringify({ 'cast.ts': { [RULE]: { count: 1 } } });
  await writeFile(join(directory, 'cast.ts'), `${CAST}\n`);
  await writeFile(join(directory, 'eslint-suppressions.json'), suppressions);
  const command = await program(ESLINT, ['-c', CONFIG, 'cast.ts'], { home: directory });
  assert.equal(command.exitCode, 0, `the file does not suppress for eslint:\n${command.stdout}`);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, /\(1 error, 0 warnings\)/);
});

test('a second config in a directory below the root changes nothing', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'tsconfig.json'), '{}');
  const parser = fileURLToPath(import.meta.resolve('typescript-eslint'));
  const second = [
    `import tseslint from '${parser}';`,
    'export default [{',
    "  files: ['**/*.ts'],",
    '  languageOptions: { parser: tseslint.parser },',
    "  plugins: { '@typescript-eslint': tseslint.plugin },",
    `  rules: { '${RULE}': 'off' },`,
    '}];',
    '',
  ].join('\n');
  await mkdir(join(directory, 'sub'));
  await writeFile(join(directory, 'sub/cast.ts'), `${CAST}\n`);
  await writeFile(join(directory, 'sub/eslint.config.ts'), second);
  const command = await program(ESLINT, ['sub/cast.ts'], { home: directory });
  assert.equal(command.exitCode, 0, `the config does not switch the rule off:\n${command.stdout}`);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 1, run.stderr);
  assert.match(run.stdout, /\(1 error, 0 warnings\)/);
});

test('a file in a place git ignores is not linted', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await mkdir(join(directory, 'ignored'));
  await writeFile(join(directory, '.gitignore'), 'ignored/\n');
  await writeFile(join(directory, 'ignored/cast.ts'), `${CAST}\n`);
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 0, run.stdout + run.stderr);
});

test('a file git tracks and the working tree no longer holds passes the lint', async t => {
  const directory = await scratch(t);
  assert.equal(spawnSync('git', ['init', '--quiet'], { cwd: directory }).status, 0);
  await writeFile(join(directory, 'port.ts'), 'export const port = 1;\n');
  assert.equal(spawnSync('git', ['add', 'port.ts'], { cwd: directory }).status, 0);
  await rm(join(directory, 'port.ts'));
  const run = await program(RUNNER, [], { home: directory });
  assert.equal(run.exitCode, 0, run.stdout + run.stderr);
});
