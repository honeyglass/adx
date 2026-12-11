// The docs site as a program: VitePress builds a copy of docs/ in a scratch directory, and the
// checks its config runs after the build refuse a site whose files for agents or whose sidebar do
// not match its pages, naming each page. The commit the nav shows comes from GITHUB_SHA, and the
// config refuses a value that is no commit id before it builds.
import assert from 'node:assert/strict';
import { copyFile, cp, mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readRefusal } from '@honeyglass/utils/ts';
import { program, scratch } from '../utils/program.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const VITEPRESS = join(ROOT, 'node_modules/vitepress/bin/vitepress.js');

/** The packages the site's config imports, linked into the copy's own node_modules/. */
const PACKAGES = ['vitepress', 'vitepress-plugin-llms', 'github-slugger', '@honeyglass/utils'];

/** Two minutes for one build, far beyond the few seconds one takes, so only a hang reaches it. */
const BUILD_MS = 120_000;

/** The favicon, brand/'s tile, by its path from the repository's root. */
const ICON = 'brand/icons/terminal.svg';

/**
 * The files outside docs/ that the build reads, by their path from the repository's root: the
 * config imports package.json and reads the favicon, and Vite compiles the theme with
 * docs/.vitepress/tsconfig.json, which extends tsconfig.base.json through package.json's exports.
 */
const INPUTS = ['package.json', 'tsconfig.base.json', ICON];

/** A commit id of adx's main: 40 lowercase hex digits, the one shape GITHUB_SHA passes in. */
const COMMIT = '68881c83235183416cd5ec0e7dbd65c5d8d9ca13';

/**
 * A copy of docs/ with the files the build reads outside it, each at its place, and a
 * node_modules/ of its own that links the packages, so the cache and the build's temporary files
 * stay in the scratch directory.
 */
async function site(t: TestContext) {
  const home = await scratch(t);
  await cp(join(ROOT, 'docs'), join(home, 'docs'), { recursive: true });
  for (const path of INPUTS) {
    await mkdir(dirname(join(home, path)), { recursive: true });
    await copyFile(join(ROOT, path), join(home, path));
  }
  for (const name of PACKAGES) {
    const link = join(home, 'node_modules', name);
    await mkdir(dirname(link), { recursive: true });
    await symlink(join(ROOT, 'node_modules', name), link);
  }
  return home;
}

/**
 * The build of the copy into out/ of the scratch directory, and the refusal it printed; `env`
 * holds the variables beyond PATH and HOME, such as GITHUB_SHA.
 */
async function build(home: string, env: Record<string, string> = {}) {
  const argv = ['build', 'docs', '--outDir', 'out'];
  const ran = await program(VITEPRESS, argv, { home, timeout: BUILD_MS, env });
  const lines = ran.stderr.split('\n');
  const at = lines.findIndex(line => line.startsWith('Refused ('));
  const refused = at === -1 ? undefined : readRefusal(lines.slice(at, at + 2).join('\n'));
  return { ...ran, refused };
}

/** Replaces one text of the copy's config, and fails when the config does not hold it. */
async function plant(home: string, from: string, to: string) {
  const path = join(home, 'docs/.vitepress/config.ts');
  const before = await readFile(path, 'utf8');
  const after = before.replace(from, to);
  assert.notEqual(after, before, `the config holds no ${from}`);
  await writeFile(path, after);
}

test('the copy of docs/ builds, every check holds, and the nav shows a local build', async t => {
  const home = await site(t);
  const { exitCode, stderr, refused } = await build(home);
  const missing = `${stderr}\nA file the build reads outside docs/ may be missing from INPUTS.`;
  assert.equal(refused, undefined, missing);
  assert.equal(exitCode, 0, missing);
  const html = await readFile(join(home, 'out/index.html'), 'utf8');
  assert.match(html, />local build</);
  assert.ok(html.includes('https://github.com/honeyglass/adx/blob/main/LICENSE'), 'no license');
  assert.ok(
    html.includes('https://github.com/honeyglass/adx/blob/main/brand/icons/LICENSE'),
    'no license of the icon',
  );
  assert.ok(!html.includes('https://github.com/honeyglass/adx/commit/'), 'a commit link');
  // the favicon is brand/'s tile itself, once
  assert.equal(html.split('rel="icon"').length - 1, 1, 'not one rel="icon"');
  const href = /rel="icon"[^>]*href="data:image\/svg\+xml,([^"]*)"/.exec(html)?.[1] ?? '';
  assert.equal(decodeURIComponent(href), await readFile(join(ROOT, ICON), 'utf8'));
});

test('a build with a commit id shows its short id and links the commit and its license', async t => {
  const home = await site(t);
  const { exitCode, stderr } = await build(home, { GITHUB_SHA: COMMIT });
  assert.equal(exitCode, 0, stderr);
  const html = await readFile(join(home, 'out/index.html'), 'utf8');
  assert.match(html, />68881c8</);
  assert.ok(html.includes(`https://github.com/honeyglass/adx/commit/${COMMIT}`), 'no commit');
  assert.ok(
    html.includes(`https://github.com/honeyglass/adx/blob/${COMMIT}/LICENSE`),
    'no license',
  );
  assert.ok(
    html.includes(`https://github.com/honeyglass/adx/blob/${COMMIT}/brand/icons/LICENSE`),
    'no license of the icon',
  );
});

// The nav renders its text as HTML, so GITHUB_SHA passes only as 40 lowercase hex digits, with
// nothing before them, after them or on another line.
for (const [shape, value] of [
  ['HTML', '<b>x</b>'],
  ['a commit id with HTML after it', `${COMMIT}<b>x</b>`],
  ['a commit id with HTML before it', `<b>x</b>${COMMIT}`],
  ['a commit id with HTML on a second line', `${COMMIT}\n<b>x</b>`],
  ['39 hex digits', '68881c83235183416cd5ec0e7dbd65c5d8d9ca1'],
  ['41 hex digits', `${COMMIT}0`],
  ['40 uppercase hex digits', '68881C83235183416CD5EC0E7DBD65C5D8D9CA13'],
  ['an empty value', ''],
] as const) {
  test(`a GITHUB_SHA of ${shape} is refused before the build`, async t => {
    const home = await site(t);
    const { exitCode, refused } = await build(home, { GITHUB_SHA: value });
    assert.equal(exitCode, 1);
    assert.equal(refused?.kind, 'fix');
    assert.equal(refused?.step, 'site config');
  });
}

test('a page the sidebar lacks is refused with its name', async t => {
  const home = await site(t);
  await writeFile(join(home, 'docs/extra.md'), '# An extra page\n\nIt stands in no group.\n');
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  assert.equal(refused?.step, 'site check');
  assert.match(refused?.reason ?? '', /the sidebar lacks extra\.md/);
});

test('a sidebar entry that opens no page is refused with its path', async t => {
  const home = await site(t);
  await plant(
    home,
    "{ text: 'FAQ', link: '/faq' },",
    "{ text: 'FAQ', link: '/faq' }, { text: 'Gone', link: '/gone' },",
  );
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  assert.match(refused?.reason ?? '', /the sidebar links pages that do not exist: gone\.md/);
});

test('a build without the plugin is refused for both files for agents', async t => {
  const home = await site(t);
  await plant(
    home,
    'llmstxt({ domain: site.origin, excludeIndexPage: false, stripHTML: false }),',
    '',
  );
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  const reason = refused?.reason ?? '';
  assert.match(reason, /llms\.txt is missing from /);
  assert.match(reason, /llms-full\.txt is missing from /);
});

test('a plugin that leaves out the overview is refused in each file for agents', async t => {
  const home = await site(t);
  await plant(home, 'excludeIndexPage: false', 'excludeIndexPage: true');
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  const reason = refused?.reason ?? '';
  assert.match(reason, /llms\.txt has no entry for index\.md/);
  assert.match(reason, /llms-full\.txt has no section for index\.md/);
  assert.match(reason, /the output has no \.md copy for index\.md/);
});

test('entries without the address of the site are refused', async t => {
  const home = await site(t);
  await plant(home, 'domain: site.origin, ', '');
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  const reason = refused?.reason ?? '';
  // every page lacks its entry, and every entry points at no page
  assert.match(reason, /llms\.txt has no entry for [^;]*\bindex\.md/);
  assert.match(reason, /llms\.txt has entries for no page: [^;]*\/index\.md/);
  assert.match(reason, /llms-full\.txt has sections for no page: [^;]*\/index\.md/);
});

test('an llms-full.txt over its limit is refused with its size', async t => {
  const home = await site(t);
  const padding = `# Padding\n\n${'A sentence that only takes room. '.repeat(3500)}\n`;
  await writeFile(join(home, 'docs/padding.md'), padding);
  await plant(
    home,
    "{ text: 'FAQ', link: '/faq' },",
    "{ text: 'FAQ', link: '/faq' }, { text: 'Padding', link: '/padding' },",
  );
  const { exitCode, refused } = await build(home);
  assert.equal(exitCode, 1);
  assert.equal(refused?.kind, 'fix');
  assert.match(refused?.reason ?? '', /llms-full\.txt is \d+ bytes, over its limit of 307200/);
});
