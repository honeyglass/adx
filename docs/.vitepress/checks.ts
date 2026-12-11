/**
 * The checks of the built site, which VitePress's buildEnd hook runs after vitepress-plugin-llms
 * wrote its files: the files for agents and the sidebar, each against the pages VitePress built.
 *
 * checkSite: returns when every check holds, else throws one refusal of kind 'fix' that names
 * each failing check, the pages it lacks or the paths it holds for no page, and what to do.
 *
 * The pages and the output folder come from the SiteConfig VitePress hands the hook, so the checks
 * read a page as VitePress does and look where it wrote. The plugin's files are read in the form
 * vitepress-plugin-llms 1.15.0 writes them (src/generator/toc.ts, llms-full-txt.ts and
 * page-generator.ts): an entry of llms.txt is the line `- [title](address)`, maybe with `: line`
 * after it; a section of llms-full.txt opens with the lines `---` and `url: address`; a page's
 * `.md` copy lies at the page's path, but `<folder>/index.md` at `<folder>.md`. The sidebar is
 * read as one list whose items link a page by its path from the site's root, without `base`.
 *
 * @example buildEnd: siteConfig => checkSite(siteConfig, 'https://adx.honey.glass')
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RefusalError, trySync$ } from '@honeyglass/utils/ts';
import type { DefaultTheme, SiteConfig } from 'vitepress';

/** 300 KiB: llms-full.txt holds every page, and an agent should still read it whole. */
const FULL_LIMIT = 307_200;

/** An entry of llms.txt, its address the first group. */
const ENTRY = /^- \[.*?\]\(([^)]*)\)/gm;

/** The opening of a page's section in llms-full.txt, its address the first group. */
const SECTION = /^---\nurl: (.*)$/gm;

/** A link to another site, in the form by which VitePress tells one apart. */
const EXTERNAL = /^(?:[a-z]+:|\/\/)/i;

/** What to do when a file for agents does not match the pages. */
const PLUGIN_NEXT =
  'check the options of llmstxt() in docs/.vitepress/config.ts, such as domain, excludeIndexPage and ignoreFiles, and what the last step of vitepress-plugin-llms or of VitePress changed';

/** What to do when the sidebar and the pages differ. */
const SIDEBAR_NEXT =
  'give each page its entry in the sidebar in docs/.vitepress/config.ts, and point each entry at a page';

type Finding = { found: string; next: string };

/**
 * @param siteConfig - the resolved config VitePress hands buildEnd
 * @param origin - the site's address without a path, the plugin's `domain`
 * @throws a RefusalError of kind 'fix' for each check that fails, of kind 'bug' when a check breaks
 */
export function checkSite(siteConfig: SiteConfig<DefaultTheme.Config>, origin: string): void {
  const { data: findings, error } = trySync$(() => findingsOf(siteConfig, origin));
  if (error !== null) {
    throw new RefusalError({
      kind: 'bug',
      step: 'site check',
      reason: 'the check of the built site broke',
      next: 'tell the person; docs/.vitepress/checks.ts needs a fix',
      cause: error,
    });
  }
  if (findings.length === 0) return;
  throw new RefusalError({
    kind: 'fix',
    step: 'site check',
    reason: findings.map(finding => finding.found).join('; '),
    next: [...new Set(findings.map(finding => finding.next))].join('; '),
  });
}

function findingsOf(siteConfig: SiteConfig<DefaultTheme.Config>, origin: string): Finding[] {
  const { outDir, rewrites, site } = siteConfig;
  const pages = siteConfig.pages.map(page => rewrites.map[page] ?? page).sort();
  const addresses = new Map(pages.map(page => [`${origin}${site.base}${copyOf(page)}`, page]));
  const copies = new Map(pages.map(page => [copyOf(page), page]));
  const llms = textIn(outDir, 'llms.txt');
  const full = textIn(outDir, 'llms-full.txt');
  return [
    ...sidebarFindings(site.themeConfig.sidebar, pages),
    ...(llms === undefined
      ? [{ found: `llms.txt is missing from ${outDir}`, next: PLUGIN_NEXT }]
      : compared(heldIn(llms, ENTRY), addresses, 'llms.txt has', 'entry', 'entries')),
    ...(full === undefined
      ? [{ found: `llms-full.txt is missing from ${outDir}`, next: PLUGIN_NEXT }]
      : [
          ...compared(heldIn(full, SECTION), addresses, 'llms-full.txt has', 'section', 'sections'),
          ...sizeFindings(statSync(join(outDir, 'llms-full.txt')).size),
        ]),
    ...compared(copiesIn(outDir), copies, 'the output has', '.md copy', '.md files'),
  ];
}

// The plugin's path of a page's copy: <folder>/index.md lies at <folder>.md.
const copyOf = (page: string) => page.replace(/\/index\.md$/, '.md');

const textIn = (outDir: string, name: string) => {
  const path = join(outDir, name);
  return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
};

const heldIn = (text: string, form: RegExp) =>
  [...text.matchAll(form)].map(match => match[1] ?? '');

// Every .md file below the output folder, by its path from it.
const copiesIn = (outDir: string) =>
  readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter(path => path.endsWith('.md'));

/**
 * The pages whose path the output does not hold, and each path it holds that is no page's or that
 * stands twice.
 *
 * @param held - the paths the output holds
 * @param expected - each page's path in the output, to the page
 * @param subject - the output, such as 'llms.txt has'
 * @param one - the word for one path it holds, such as 'entry'
 * @param several - the word for several, such as 'entries'
 */
function compared(
  held: readonly string[],
  expected: ReadonlyMap<string, string>,
  subject: string,
  one: string,
  several: string,
): Finding[] {
  const missing = [...expected].filter(([path]) => !held.includes(path)).map(([, page]) => page);
  const strays = held.filter((path, index) => !expected.has(path) || held.indexOf(path) !== index);
  return [
    ...(missing.length > 0
      ? [{ found: `${subject} no ${one} for ${missing.join(', ')}`, next: PLUGIN_NEXT }]
      : []),
    ...(strays.length > 0
      ? [{ found: `${subject} ${several} for no page: ${strays.join(', ')}`, next: PLUGIN_NEXT }]
      : []),
  ];
}

function sizeFindings(size: number): Finding[] {
  if (size <= FULL_LIMIT) return [];
  return [
    {
      found: `llms-full.txt is ${size} bytes, over its limit of ${FULL_LIMIT}`,
      next: 'shorten or split the longest pages; only the person raises the limit in docs/.vitepress/checks.ts',
    },
  ];
}

/** The pages the sidebar lacks, and its links to no page; the nav and external links are free. */
function sidebarFindings(
  sidebar: DefaultTheme.Sidebar | undefined,
  pages: readonly string[],
): Finding[] {
  if (!Array.isArray(sidebar)) {
    return [{ found: 'the sidebar is no list of items', next: SIDEBAR_NEXT }];
  }
  const linked = sidebar
    .flatMap(linksOf)
    .filter(link => !EXTERNAL.test(link))
    .map(pageOf);
  const missing = pages.filter(page => !linked.includes(page));
  const strays = linked.filter(page => !pages.includes(page));
  return [
    ...(missing.length > 0
      ? [{ found: `the sidebar lacks ${missing.join(', ')}`, next: SIDEBAR_NEXT }]
      : []),
    ...(strays.length > 0
      ? [
          {
            found: `the sidebar links pages that do not exist: ${strays.join(', ')}`,
            next: SIDEBAR_NEXT,
          },
        ]
      : []),
  ];
}

const linksOf = (item: DefaultTheme.SidebarItem): string[] => [
  ...(item.link === undefined ? [] : [item.link]),
  ...(item.items ?? []).flatMap(linksOf),
];

// A link from the site's root as the page it opens: / is index.md, /a is a.md, /a/ is a/index.md.
const pageOf = (link: string) => {
  const path = link
    .replace(/[?#].*$/, '')
    .replace(/^\//, '')
    .replace(/\.(md|html)$/, '');
  return path === '' || path.endsWith('/') ? `${path}index.md` : `${path}.md`;
};
