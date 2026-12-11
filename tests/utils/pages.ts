/**
 * The pages of the docs site, read with VitePress's renderer made from the site's own config.
 *
 * Page, Token, Pages: a page with its frontmatter and its tokens, and what kept a file from it.
 * pagesOf: every page below docs/, and each entry there that is no page.
 * parsePages: pages from their texts, as a test makes them.
 * configOf: the site's config as VitePress loads it, once docs/ holds nothing but pages.
 * site: the repository's config and the renderer made from it, loaded once per run.
 * placed, keyLine: each token of a page with its line, and the line a frontmatter key stands on.
 * protoFilesOf, namedFilesOf: the files of proto/ a page may name, and those it names, each with
 * the line that names it.
 * shown: a text in a finding, with each invisible character written out.
 *
 * A page is a regular .md file below docs/ but docs/.vitepress/, VitePress's own directory, named
 * in lowercase letters, digits and hyphens. The walk enters every directory, so it sees a
 * node_modules/ or dist/ that VitePress's page glob skips, and it refuses a link that glob follows.
 * VitePress runs every config.ts it finds below docs/, so the config is loaded only once the walk
 * found nothing but pages. A text with a byte order mark, or whose first line names a frontmatter
 * language, is never parsed: gray-matter picks an engine by that name, and the one for js runs it.
 *
 * @example const { pages, issues } = await pagesOf(ROOT);
 */
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RefusalError, trySync$ } from '@honeyglass/utils/ts';
import {
  createMarkdownRenderer,
  mergeMarkdownLocales,
  resolveSiteData,
  resolveUserConfig,
} from 'vitepress';
import type { MarkdownRenderer, UserConfig } from 'vitepress';
import { filesOf } from './files.ts';

export type Token = ReturnType<MarkdownRenderer['parse']>[number];

/**
 * One page. `file` is its path from the root, and `text` the file as written. `frontmatter` holds
 * the text the renderer took as the frontmatter, its two `---` lines included, and the `data`
 * YAML read from it, gray-matter's word. `tokens` are VitePress's tokens of the rest, and `offset`
 * the line breaks of the frontmatter, so a token's line in the file is `map[0] + 1 + offset`.
 */
export type Page = {
  file: string;
  text: string;
  frontmatter: { text: string; data: Record<string, unknown> };
  tokens: Token[];
  offset: number;
};

export type Pages = { pages: Page[]; issues: string[] };

/** The repository whose site the renderer reads pages as. */
const REPOSITORY = fileURLToPath(new URL('../..', import.meta.url));

/** VitePress's own directory below docs/: the config and the theme, no page. */
const OWN = 'docs/.vitepress';

/** A segment of a page's path: lowercase letters, digits and hyphens. */
const SEGMENT = /^[a-z0-9-]+$/;

/**
 * A definition: the directories VitePress's page glob skips at any depth, `**\/node_modules/**`
 * and `**\/dist/**` (vitepress 2.0.0-alpha.21, dist/node/chunk-BjrVv9r8.js line 2176), so a page
 * in one is never built.
 */
const SKIPPED = new Set(['node_modules', 'dist']);

/** The byte order mark gray-matter drops before it looks for a frontmatter, unseen in a diff. */
const BOM = '\uFEFF';

/** The repository's site config, and the renderer made from it. */
export type Site = { config: UserConfig; renderer: MarkdownRenderer };

// One per process, as VitePress keeps one renderer: the config runs once per run.
let made: Promise<Site> | undefined;

/**
 * @param root - a repository with a docs/ of pages
 * @returns the site's config as VitePress loads it for a build, null with the walk's issues when
 * docs/ holds anything but pages
 */
export async function configOf(
  root: string,
): Promise<{ config: UserConfig | null; issues: string[] }> {
  const issues: string[] = [];
  walk(root, 'docs', issues);
  if (issues.length > 0) return { config: null, issues };
  const [config] = await resolveUserConfig(join(root, 'docs'), 'build', 'production');
  return { config, issues };
}

/** @returns the repository's site config and VitePress's renderer made from it, loaded once */
export function site(): Promise<Site> {
  made ??= siteOf(REPOSITORY);
  return made;
}

async function siteOf(root: string): Promise<Site> {
  const docs = join(root, 'docs');
  const { config, issues } = await configOf(root);
  if (config === null) {
    throw new RefusalError({
      kind: 'fix',
      step: 'docs test',
      reason: `docs/ holds what is no page, and the site's config would run it: ${issues.join('; ')}`,
      next: 'move each entry out of docs/, then run the tests again',
    });
  }
  // the markdown options and locales createMarkdownToVueRenderFn makes its renderer from
  const data = await resolveSiteData(docs, config, 'build', 'production');
  const options = mergeMarkdownLocales(config.markdown, data.locales);
  return { config, renderer: await createMarkdownRenderer(docs, options, data.base) };
}

/**
 * @param root - the repository's root
 * @returns each page below docs/, and an issue for each entry there that is no page and for each
 * page that cannot be read
 */
export async function pagesOf(root: string): Promise<Pages> {
  const issues: string[] = [];
  const files = walk(root, 'docs', issues);
  const texts = Object.fromEntries(
    files.map(file => [file, readFileSync(join(root, file), 'utf8')]),
  );
  const read = await parsePages(texts);
  return { pages: read.pages, issues: [...issues, ...read.issues] };
}

/**
 * @param texts - the text of each page by its path from the root
 * @returns the pages, and an issue for a text with a byte order mark, whose frontmatter is no YAML
 * or would not be read as YAML
 */
export async function parsePages(texts: Record<string, string>): Promise<Pages> {
  const md = (await site()).renderer;
  const pages: Page[] = [];
  const issues: string[] = [];
  for (const [file, text] of Object.entries(texts)) {
    if (text.startsWith(BOM)) {
      issues.push(`${file}:1 starts with a byte order mark, unseen in a diff: save it without one`);
      continue;
    }
    const opening = openingOf(text);
    if (opening !== null && opening !== '---') {
      issues.push(`${file}:1 opens its frontmatter with ${shown(opening)}: write --- alone`);
      continue;
    }
    const env: { frontmatter?: Record<string, unknown>; content?: string } = {};
    const { data: tokens, error } = trySync$(() => md.parse(text, env));
    if (error !== null) {
      issues.push(`${file}:1 has a frontmatter that is no YAML: ${reasonOf(error)}`);
      continue;
    }
    const head = text.slice(0, text.length - (env.content ?? text).length);
    const frontmatter = { text: head, data: env.frontmatter ?? {} };
    pages.push({ file, text, frontmatter, tokens, offset: linesIn(head) });
  }
  return { pages, issues };
}

// The first line of js-yaml's message, which names the reason and its place before it quotes the
// text. js-yaml 3's YAMLException takes Error's prototype but is no Error, so trySync$ wraps it and
// keeps it as the cause.
function reasonOf(error: Error) {
  const { cause } = error;
  const named = typeof cause === 'object' && cause !== null && 'message' in cause;
  const message = named && typeof cause.message === 'string' ? cause.message : error.message;
  return (message.split('\n')[0] ?? '').replace(/:$/, '');
}

// The first line of a text that starts with ---, as gray-matter reads it; null for a text
// gray-matter takes no frontmatter from.
function openingOf(text: string) {
  if (text.startsWith('---') === false) return null;
  const end = text.indexOf('\n');
  return end === -1 ? text : text.slice(0, end);
}

// Each .md file below a directory that may hold pages; every other entry is an issue.
function walk(root: string, directory: string, issues: string[]): string[] {
  const entries = readdirSync(join(root, directory), { withFileTypes: true });
  return (
    entries
      // by code unit, so the issues come in one order on every system
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .flatMap(entry => {
        const path = `${directory}/${entry.name}`;
        if (path === OWN) return [];
        const issue = issueOf(path, entry);
        if (issue !== null) {
          issues.push(issue);
          return [];
        }
        return entry.isDirectory() ? walk(root, path, issues) : [path];
      })
  );
}

// Why an entry below docs/ is neither a page nor a directory of pages; null when it is one.
function issueOf(path: string, entry: Dirent) {
  if (entry.name === '.DS_Store')
    return `${path} is the view settings macOS Finder writes: delete it`;
  if (entry.isSymbolicLink()) {
    return `${path} is a link, which the site would follow: put the page itself there`;
  }
  if (entry.isDirectory()) {
    if (SKIPPED.has(entry.name)) return `${path}/ is a name VitePress skips: rename it`;
    if (SEGMENT.test(entry.name)) return null;
    return `${path}/ is no directory of pages: name it in lowercase letters, digits and hyphens`;
  }
  const name = entry.name.endsWith('.md') ? entry.name.slice(0, -'.md'.length) : null;
  if (entry.isFile() && name !== null && SEGMENT.test(name)) return null;
  return `${path} is no page: a page is a .md file named in lowercase letters, digits and hyphens`;
}

// The lines a text takes up to its last line break.
const linesIn = (text: string) => text.split('\n').length - 1;

/**
 * @returns each token of a page with its line in the file: a child of an inline token at its
 * parent's line, and a token without a place, such as a table's cell, at the line of the token
 * before it
 */
export function placed(page: Page): { token: Token; line: number }[] {
  let line = page.offset + 1;
  return page.tokens.flatMap(token => {
    if (token.map !== null) line = token.map[0] + 1 + page.offset;
    const at = line;
    const children = (token.children ?? []).map(child => ({ token: child, line: at }));
    return [{ token, line: at }, ...children];
  });
}

/**
 * The one reading of proto/ for every test of the pages: a link is no file of proto/, wherever it
 * leads.
 *
 * @param root - the repository's root
 * @returns the path from the root of each regular .ts file of proto/, sorted
 */
export function protoFilesOf(root: string): string[] {
  return filesOf(root, 'proto')
    .filter(file => file.endsWith('.ts') && lstatSync(join(root, file)).isFile())
    .sort();
}

/**
 * A name counts only as inline code, never in a fence or the frontmatter but the key `example`, and
 * only as written: a path is compared as text with `files`, so a case, a `..` or a `./` gives no
 * file. A directory is a code span that ends in `/`; a name after it is joined to it, so
 * `proto/tracker/`, then `tickets/show.ts`, names `proto/tracker/tickets/show.ts`.
 *
 * @param page - a page of pagesOf or parsePages
 * @param files - the paths from the root of the files of proto/ a name may give
 * @returns each file of `files` the page names, with the line that names it, in the page's order:
 * the example first, then each code span that is such a path, or a path relative to a directory
 * named before it, once per directory it fits
 */
export function namedFilesOf(
  page: Page,
  files: readonly string[],
): { file: string; line: number }[] {
  const known = new Set(files);
  const example = page.frontmatter.data['example'];
  const named =
    typeof example === 'string' && known.has(example)
      ? [{ file: example, line: keyLine(page, 'example') }]
      : [];
  const directories: string[] = [];
  for (const { token, line } of placed(page)) {
    if (token.type !== 'code_inline') continue;
    const text = token.content;
    if (known.has(text)) named.push({ file: text, line });
    else if (writtenAsDirectory(text)) directories.push(text);
    else {
      const joined = directories.map(directory => `${directory}${text}`);
      named.push(...joined.filter(file => known.has(file)).map(file => ({ file, line })));
    }
  }
  return named;
}

// Whether a code span is written as a directory: it ends in /. It says nothing of what lies there:
// a join gives a file only when the files hold it, so `tests/` or `proto/../x/` gives none.
// `proto/` alone counts as none: a full path serves, and "the examples in `proto/`" is prose, after
// which a reader's `hello.ts` would name proto/hello.ts.
const writtenAsDirectory = (text: string) => text.endsWith('/') && text !== 'proto/';

/** @returns the line a key of a page's frontmatter is written on, 1 where it is not written */
export function keyLine(page: Page, key: string): number {
  const index = page.frontmatter.text.split('\n').findIndex(line => line.startsWith(`${key}:`));
  return index === -1 ? 1 : index + 1;
}

/** @returns a text in quotes, with each character outside printable ASCII as \u and its code */
export function shown(text: string): string {
  return JSON.stringify(text).replace(
    /[^\x20-\x7e]/g,
    char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}
