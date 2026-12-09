// What one import of '@honeyglass/adx/test' does to a process: it loads no module of node/, and
// it adds nothing to what a tool's schema answers.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { program, scratch } from '../utils/program.ts';

// The kit in dist/, where the adx of the fixtures lies too, so both share one registry of codes.
const KIT = new URL('../../dist/kit/index.js', import.meta.url).href;
const CORE = new URL('../../dist/core/', import.meta.url).href;
const NODE = new URL('../../dist/node/', import.meta.url).href;
const HELLO = fileURLToPath(new URL('../fixtures/hello.program.ts', import.meta.url));

// A process that imports the kit and prints every module it resolved on the way.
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
  // the hook saw the imports of the kit, so an empty list means none of them reached node/
  assert.equal(
    loaded.some(url => url.startsWith(CORE)),
    true,
  );
  assert.deepEqual(
    loaded.filter(url => url.startsWith(NODE)),
    [],
  );
});

// One registry of codes per process, so each schema runs in a program of its own.
test("a tool's schema answers the same with the kit loaded as without it", async t => {
  const home = await scratch(t);
  const alone = await program(HELLO, ['schema'], { home });
  const env = { NODE_OPTIONS: `--import=${KIT}` };
  const kitted = await program(HELLO, ['schema'], { home, env });
  assert.equal(alone.exitCode, 0);
  assert.equal(kitted.stdout, alone.stdout);
});
