import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { program, scratch } from '../utils/program.ts';

const KIT = new URL('../../dist/kit/index.js', import.meta.url).href;
const CORE = new URL('../../dist/core/', import.meta.url).href;
const NODE = new URL('../../dist/node/', import.meta.url).href;
const HELLO = fileURLToPath(new URL('../fixtures/hello.program.ts', import.meta.url));

const LOADS = `
import { registerHooks } from 'node:module';
const loaded = [];
registerHooks({
  resolve(spec, context, next) {
    const resolved = next(spec, context);
    loaded.push(resolved.url);
    return resolved;
  },
});
await import(${JSON.stringify(KIT)});
console.log(JSON.stringify(loaded));
`;

test('importing the kit loads no module of node/', () => {
  const ran = spawnSync(process.execPath, ['--input-type=module', '-e', LOADS], {
    encoding: 'utf8',
  });
  assert.equal(ran.status, 0, ran.stderr);
  const loaded = z.array(z.string()).parse(JSON.parse(ran.stdout));
  assert.equal(
    loaded.some(url => url.startsWith(CORE)),
    true,
  );
  assert.deepEqual(
    loaded.filter(url => url.startsWith(NODE)),
    [],
  );
});

test("a tool's schema answers the same with the kit loaded as without it", async t => {
  const home = await scratch(t);
  const alone = await program(HELLO, ['schema'], { home });
  const env = { NODE_OPTIONS: `--import=${KIT}` };
  const kitted = await program(HELLO, ['schema'], { home, env });
  assert.equal(alone.exitCode, 0);
  assert.equal(kitted.stdout, alone.stdout);
});
