import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { test } from 'node:test';
import { conformance, mock } from '@honeyglass/adx/test';
import * as tools from './tools.ts';

const here = import.meta.dirname;
const program = (name: string) => ['node', join(here, `${name}.program.ts`)];
const samples = { mocks: [mock(tools.api, tools.routes)], seed: { home: join(here, 'seed') } };
const mocks = { mocks: [mock(tools.api, tools.routes)] };

test('hello', t => conformance(t, tools.hello, samples));
test('hello as a program', t => conformance(t, program('hello'), samples));
test('quoting as a program', t => conformance(t, program('quoting')));
test('noisy', t => conformance(t, tools.noisy));
test('unlisted as a program', t => conformance(t, program('unlisted')));
test('unwritten', t => conformance(t, tools.unwritten));
test('broken', t => conformance(t, tools.broken));
test('leaky', t => conformance(t, tools.leaky));
test('leaky as a program', t => conformance(t, program('leaky')));
test('sending as a program', t => conformance(t, program('sending'), mocks));
test('stray as a program', t => conformance(t, program('stray')));
test('polling', t => {
  mkdirSync('.git');
  t.after(() => rmSync('.git', { recursive: true }));
  return conformance(t, tools.polling);
});
test('loose', t => conformance(t, tools.loose));
test('listless', t => conformance(t, tools.listless));
test('commandless', t => conformance(t, tools.commandless));
test('templated', t => conformance(t, tools.templated));
test('unstarted', t => conformance(t, tools.unstarted));
test('unprintable', t => conformance(t, tools.unprintable));
test('unexampled', t => conformance(t, tools.unexampled));
test('misgiven', t => conformance(t, tools.misgiven));
test('unquoted as a program', t => conformance(t, program('unquoted')));
test('skilled', t => conformance(t, tools.skilled, { skillFile: join(here, 'skill', 'SKILL.md') }));
test('skilled without a skill file', t => conformance(t, tools.skilled));
test('skilled with a bare file', t =>
  conformance(t, tools.skilled, { skillFile: join(here, 'skill', 'bare.md') }));
test('skilled with no file', t =>
  conformance(t, tools.skilled, { skillFile: join(here, 'skill', 'none.md') }));
test('escaped as a program', t => conformance(t, program('escaped'), samples));
test('hello with a seed of a moved root', t =>
  conformance(t, tools.hello, { ...samples, env: { HELLO_HOME: join(here, 'seed') } }));
test('hello as a program beside files named like its words', async t => {
  writeFileSync('node', '#!/bin/sh\nexit 3\n', { mode: 0o755 });
  mkdirSync('strict');
  t.after(() => rmSync('node'));
  t.after(() => rmSync('strict', { recursive: true }));
  const [node = '', ...rest] = program('hello');
  await conformance(t, [node, '--unhandled-rejections', 'strict', ...rest], samples);
});
test('fixed as a program', t =>
  conformance(t, program('hello'), { mocks: [mock(tools.api, {}), mock(tools.fixed, {})] }));
test('hello as a program beside a local server', async t => {
  let requests = 0;
  const server = createServer((_, response) => {
    requests += 1;
    response.end('{}');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  await conformance(t, program('hello'), { env: { HELLO_URL: `http://127.0.0.1:${port}` } });
  assert.equal(requests, 0);
});
test('taking', t => conformance(t, tools.taking, { seed: { here: join(here, 'taken') } }));
test('shipped', t => conformance(t, tools.shipped));
test('leaky, hello and leaky again in one process, each judged as alone', async t => {
  await t.test('leaky', t => conformance(t, tools.leaky, mocks));
  await t.test('hello', t => conformance(t, tools.hello, samples));
  await t.test('leaky again', t => conformance(t, tools.leaky, mocks));
});
