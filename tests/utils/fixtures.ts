/**
 * What a page of the docs starts from, for the calls of its console blocks: the seed of each root,
 * the server its tool talks to, the directories below /tmp it assumes, and the working directory
 * of its calls. And, for tests/utils/judge.ts, the samples the probes of the page's example need.
 *
 * Fixture, FIXTURES: one page's fixture, and each page's by its path from the root. A page not
 * listed starts from an empty home, with no server. tests/e2e/docs.e2e.spec.ts fails on a key that
 * names no page.
 *
 * @example const { seed = {} } = FIXTURES['docs/guides/checker.md'] ?? {};
 */
import type { Samples } from '@honeyglass/adx/test';
import type { Routes } from '../../mocks/server.mock.ts';

export type Fixture = {
  /**
   * One folder per root, by the root's name, as the kit's Samples has it, each by its path from
   * the root of the repository: copied where the root lies before the page's first call.
   */
  seed?: Readonly<Record<string, string>>;
  /**
   * The server the page's tool talks to: its routes, the routes it answers as a busy server with
   * 503, the routes whose connection it drops once the request came, the variable the test sets
   * to its URL, as the tool's schema names it, and the other variables the tool reads.
   */
  server?: {
    routes: Routes;
    busy: readonly string[];
    dropped: readonly string[];
    variable: string;
    env: Readonly<Record<string, string>>;
  };
  /** The directories /tmp/<name> the page assumes exist, each made below the home as tmp/<name>. */
  tmp?: readonly string[];
  /** The working directory of the page's calls, a directory of proto/ used in place; else the home. */
  cwd?: string;
  /**
   * What the probes of the page's example need, which tests/utils/judge.ts passes to adxcheck: the
   * seed of each root of the example, by the root's name, and the skill file it names, each by its
   * path from the root of the repository. Another fact than `seed`, which is the reader's start, so
   * the judge never reads `seed`, and a page without `samples` gives its example none.
   */
  samples?: Pick<Samples, 'seed' | 'skillFile'>;
};

/** The ticket the remote guide opens with, the one of proto/tracker/tests/tracker.test.ts. */
const opening = {
  id: 'CW-112',
  title: 'Totals round twice',
  state: 'open',
  labels: ['bug'],
  body: '',
};

/** The first ticket of checkout-web's list. */
const coupon = {
  id: 'CW-131',
  title: 'Coupon field accepts expired codes',
  state: 'open',
  labels: [],
  body: '',
};

/**
 * The tracker the remote guide shows: checkout-web, with 73 open tickets, and payments-web, whose
 * server is busy for its list and drops the connection after a new ticket's request.
 */
const tracker: Required<Fixture>['server'] = {
  routes: {
    'GET /user': { login: 'ada', active: true },
    'GET /projects': [{ name: 'checkout-web' }, { name: 'payments-web' }],
    'GET /projects/checkout-web/labels': [
      { name: 'bug' },
      { name: 'checkout' },
      { name: 'design' },
      { name: 'payments' },
    ],
    'GET /projects/checkout-web/tickets': {
      items: [coupon],
      total: 73,
      nextCursor: 'eyJvIjo1MH0',
    },
    'GET /projects/checkout-web/tickets/CW-112': opening,
    'GET /projects/checkout-web/tickets/CW-131': coupon,
    'POST /projects/checkout-web/tickets': { ...opening, id: 'CW-132' },
  },
  busy: ['GET /projects/payments-web/tickets'],
  dropped: ['POST /projects/payments-web/tickets'],
  variable: 'TRACKER_URL',
  env: { TRACKER_TOKEN: 'test-token' },
};

export const FIXTURES: Readonly<Record<string, Fixture>> = {
  'docs/cheatsheet.md': { seed: { home: 'proto/tests/seed' }, tmp: ['h'] },
  'docs/data-directory.md': { tmp: ['h'], samples: { seed: { home: 'proto/tests/seed' } } },
  'docs/reference.md': { seed: { home: 'proto/tests/seed' } },
  'docs/schema.md': { samples: { skillFile: 'proto/SKILL.md' } },
  'docs/testing.md': { cwd: 'proto/tracker' },
  'docs/guides/checker.md': {
    seed: { module: 'tests/fixtures/gomod' },
    samples: { seed: { module: 'tests/fixtures/gomod' } },
  },
  'docs/guides/named-files.md': {
    seed: { files: 'proto/tests/files' },
    samples: { seed: { home: 'proto/tests/notes' } },
  },
  'docs/guides/program.md': { samples: { seed: { here: 'proto/tests/seed' } } },
  'docs/guides/remote-api.md': { server: tracker },
  'docs/guides/stored-formats.md': {
    seed: { home: 'proto/tests/seed' },
    samples: { seed: { home: 'proto/tests/seed' } },
  },
};
