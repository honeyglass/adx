/**
 * The docs site: VitePress builds the pages of docs/ into node_modules/.vitepress/dist, and
 * vitepress-plugin-llms writes llms.txt, llms-full.txt and a .md copy of each page beside them.
 *
 * The sidebar is the one list of the pages: VitePress shows it, and the plugin takes the groups
 * and the order of llms.txt and llms-full.txt from it. The title, the summary and the address of
 * the site come from package.json. After the build, checks.ts holds the files for agents and the
 * sidebar against the pages.
 *
 * The favicon is brand/'s tile, read at each build. The nav's last item names the commit the site
 * was built from, which GitHub Actions passes in GITHUB_SHA; the theme lies in theme/.
 */
import { readFileSync } from 'node:fs';
import { RefusalError, trySync$ } from '@honeyglass/utils/ts';
import { slug } from 'github-slugger';
import { defineConfig } from 'vitepress';
import llmstxt from 'vitepress-plugin-llms';
import pkg from '../../package.json' with { type: 'json' };
import { checkSite } from './checks.ts';

// npm's homepage field, https://adx.honey.glass/
const site = new URL(pkg.homepage);
const github = 'https://github.com/honeyglass/adx';
const rules = 'https://github.com/honeyglass/skills/blob/main/adx/cli/references/rules.md';

// The tile itself, so docs/ holds no second copy that could drift from brand/.
const { data: icon, error: unread } = trySync$(() =>
  readFileSync(new URL('../../brand/icons/terminal.svg', import.meta.url), 'utf8'),
);
if (unread !== null) {
  throw new RefusalError({
    kind: 'bug',
    step: 'site config',
    reason: 'brand/icons/terminal.svg, the favicon, could not be read',
    next: 'tell the person; the tile moved, or the path in docs/.vitepress/config.ts is wrong',
    cause: unread,
  });
}

// The site takes GITHUB_SHA from a job's environment only as a commit id (SECURITY.md): the nav
// renders its text as HTML, so the build fails when it is set to anything but 40 lowercase hex
// digits. A local build leaves it unset.
const commit = process.env.GITHUB_SHA;
if (commit !== undefined && /^[0-9a-f]{40}$/.test(commit) === false) {
  throw new RefusalError({
    kind: 'fix',
    step: 'site config',
    reason: `GITHUB_SHA is ${JSON.stringify(commit)}, no commit id of 40 lowercase hex digits`,
    next: 'unset GITHUB_SHA for a local build, or set it to the full id of the commit to show',
  });
}

export default defineConfig({
  // the package's name without its scope
  title: pkg.name.slice(pkg.name.indexOf('/') + 1),
  description: pkg.description,
  // relative to docs/; the layout test refuses a .js file outside node_modules/
  outDir: '../node_modules/.vitepress/dist',
  cacheDir: '../node_modules/.vitepress/cache',
  // GitHub's anchors, so a link to a heading works on GitHub and on the site alike; one argument,
  // as a second would keep the heading's case
  markdown: { anchor: { slugify: text => slug(text) } },
  head: [
    [
      'link',
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: `data:image/svg+xml,${encodeURIComponent(icon)}`,
      },
    ],
  ],
  themeConfig: {
    nav: [
      { text: 'Overview', link: '/' },
      { text: 'Quickstart', link: '/quickstart' },
      { text: 'Guides', link: '/guides/remote-api', activeMatch: '^/guides/' },
      { text: 'Cheat sheet', link: '/cheatsheet' },
      { text: 'Rules', link: rules },
      // where VitePress's own docs name their version; the theme shows no footer beside a sidebar
      {
        text: commit === undefined ? 'local build' : commit.slice(0, 7),
        items: [
          ...(commit === undefined
            ? []
            : [{ text: `Commit ${commit.slice(0, 7)}`, link: `${github}/commit/${commit}` }]),
          { text: `License: ${pkg.license}`, link: `${github}/blob/${commit ?? 'main'}/LICENSE` },
          // the favicon's notice: Lucide's ISC, and Feather's MIT, from which terminal derives
          {
            text: 'Icon: Lucide, ISC and MIT',
            link: `${github}/blob/${commit ?? 'main'}/brand/icons/LICENSE`,
          },
        ],
      },
    ],
    sidebar: [
      {
        text: 'Getting started',
        items: [
          { text: 'Overview', link: '/' },
          { text: 'Quickstart', link: '/quickstart' },
        ],
      },
      {
        text: 'Build a tool',
        items: [
          { text: 'A command that reads', link: '/reading' },
          { text: 'Options and their values', link: '/options' },
          { text: 'Refusing bad input with a hint', link: '/refusing' },
          { text: 'A command that returns a long list', link: '/lists' },
          { text: 'A command that changes something', link: '/effects' },
          { text: 'Next steps', link: '/next-steps' },
          { text: 'The tool explains itself', link: '/schema' },
          { text: 'The data directory', link: '/data-directory' },
          { text: 'Testing your tool', link: '/testing' },
          {
            text: 'Guides',
            items: [
              { text: 'Wrapping a remote API', link: '/guides/remote-api' },
              { text: 'A checker over a codebase', link: '/guides/checker' },
              { text: 'Files the call names', link: '/guides/named-files' },
              { text: 'Running a program', link: '/guides/program' },
              { text: 'Input that has parts', link: '/guides/parts' },
              { text: 'Stored data that changes its format', link: '/guides/stored-formats' },
            ],
          },
          { text: 'The adx skill', link: '/skill' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'What every tool gets', link: '/reference' },
          { text: 'Cheat sheet', link: '/cheatsheet' },
          { text: 'Known limits', link: '/limits' },
          { text: 'The 16 Agent DX rules', link: rules },
        ],
      },
      {
        text: 'Resources',
        items: [
          { text: 'FAQ', link: '/faq' },
          { text: 'MCP and code mode', link: '/mcp-and-code-mode' },
          { text: 'Roadmap', link: `${github}#-roadmap` },
          { text: 'Contributing', link: `${github}/blob/main/CONTRIBUTING.md` },
          { text: 'Security', link: `${github}/blob/main/SECURITY.md` },
          { text: 'Examples', link: `${github}/tree/main/proto` },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: github }],
    // the page's .md copy, which the plugin writes; a link to a .md on the site itself would
    // become .html, so the address is absolute
    editLink: { pattern: `${site.href}:path`, text: 'View as Markdown' },
    search: { provider: 'local' },
  },
  vite: {
    plugins: [
      // the overview is index.md and has content; the study's table is HTML
      llmstxt({ domain: site.origin, excludeIndexPage: false, stripHTML: false }),
    ],
  },
  // runs after the plugin wrote its files; a failing check fails the build and names the pages
  buildEnd: siteConfig => checkSite(siteConfig, site.origin),
});
