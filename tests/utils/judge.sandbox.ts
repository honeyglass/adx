/**
 * The judge's launcher: starts Node inside macOS's sandbox for one run of a model's answer.
 *
 * probe, NESTED: one start of this launcher that tells whether sandbox-exec can apply the profile
 * here, and what sandbox-exec writes when another sandbox holds it.
 * The command line: node judge.sandbox.ts <the judge's scratch directory> <the arguments of node...>
 *
 * The command line of judge.ts starts it for the typecheck and for a test file, and adxcheck
 * starts it for each call of a tool. The profile denies by default, so only what it names is open
 * to the run: start this Node, read its libraries, the system volume, the repository's parts the run
 * imports and the judge's scratch directory, stat the directories above them, write in its session
 * (the directory above HOME, which must lie in that scratch directory: the kit's scratch of a call,
 * or the typecheck's or the test file's own), and read sysctl values. It opens no socket, starts no
 * second process, signals no process, looks up no Mach service and sends no Apple Event.
 * sandbox-exec ends with 71 when it cannot apply the profile, such as inside another sandbox; the
 * launcher then ends with that code too, and the run never starts.
 *
 * @example node tests/utils/judge.sandbox.ts /tmp/adx-judge-x tsc.js -p /tmp/adx-judge-x/answer
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Starts this launcher once, with an empty script in a fresh scratch directory, so the very profile
 * of a run is applied: exit 0 where it applies, 71 inside another sandbox.
 *
 * @returns the exit code and what sandbox-exec or Node wrote to stderr
 */
export function probe(): { status: number | null; stderr: string } {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'adx-judge-')));
  try {
    mkdirSync(join(scratch, 'home'));
    const env = { PATH: process.env.PATH, HOME: join(scratch, 'home') };
    const args = [fileURLToPath(import.meta.url), scratch, '-e', ''];
    const ran = spawnSync(process.execPath, args, { cwd: scratch, env, encoding: 'utf8' });
    return { status: ran.status, stderr: ran.stderr };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** A definition, measured on macOS 27: what sandbox-exec writes when another sandbox holds it. */
export const NESTED = 'sandbox_apply: Operation not permitted';

/**
 * The profile, an allow-list of operation classes and of paths; only the person adds an entry.
 * Each rule names why Node needs it, measured with Node 24.21 on macOS 27: without the file reads,
 * the code maps or sysctl-read, Node aborts before it runs a line; signals to itself, its own process
 * information, /dev/random and /dev/urandom it ran without, so they stay closed.
 */
const PROFILE = `(version 1)
(deny default)
; sandbox-exec starts this Node; no other program, and no fork, so the run stays one process
(allow process-exec (literal (param "NODE")))
; Node's own libraries, the system's (and the dyld shared cache on the system volume), the root
; directory itself, which Node opens at start, /dev/null, the repository's parts an answer imports,
; and the judge's scratch directory
(allow file-read*
  LIBRARIES
  (subpath "/System")
  (subpath "/usr/lib")
  (literal "/")
  (literal "/dev/null")
  (subpath (param "DIST"))
  (subpath (param "MODULES"))
  (literal (param "PACKAGE"))
  (literal (param "BASE"))
  (subpath (param "SCRATCH")))
; code of those libraries mapped to run
(allow file-map-executable LIBRARIES (subpath "/System") (subpath "/usr/lib"))
; the directories above each path read, which Node's realpath and module resolution stat: their
; metadata only, not what they hold
(allow file-read-metadata ANCESTORS)
; the session of the call
(allow file-write* (subpath (param "SESSION")) (literal "/dev/null"))
; the number of CPUs and the system's version, which Node reads at start
(allow sysctl-read)`;

const ROOT = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));

/** A rule's filter of each path, each by a parameter, so no path is written into the profile. */
function filtered(kind: 'literal' | 'subpath', name: string, paths: readonly string[]) {
  const filters = paths.map((_, index) => `(${kind} (param "${name}_${index}"))`).join(' ');
  const params = paths.flatMap((path, index) => ['-D', `${name}_${index}=${path}`]);
  return { filters, params };
}

function launch([given = '', ...args]: readonly string[]) {
  const scratch = realpathSync(given);
  const session = realpathSync(dirname(process.env.HOME ?? ''));
  const inside = relative(scratch, session);
  if (inside.startsWith('..') || inside.startsWith('/')) {
    process.stderr.write(`judge.sandbox.ts: HOME lies outside the scratch directory ${scratch}\n`);
    process.exit(2);
  }
  const node = realpathSync(process.execPath);
  // the folders of the libraries this Node loaded, as dyld names them and as they really lie: the
  // same binary runs inside, so it loads the same ones; a report without them opens none
  const report: unknown = process.report.getReport();
  const shared =
    typeof report === 'object' && report !== null && 'sharedObjects' in report
      ? report.sharedObjects
      : [];
  const loaded = (Array.isArray(shared) ? shared : [])
    .filter((path): path is string => typeof path === 'string')
    .filter(
      path => path.startsWith('/usr/lib/') === false && path.startsWith('/System/') === false,
    );
  const folders = [
    ...new Set(loaded.flatMap(path => [dirname(path), dirname(realpathSync(path))])),
  ];
  const fixed = {
    DIST: join(ROOT, 'dist'),
    MODULES: join(ROOT, 'node_modules'),
    PACKAGE: join(ROOT, 'package.json'),
    BASE: join(ROOT, 'tsconfig.base.json'),
    SCRATCH: scratch,
    SESSION: session,
    NODE: node,
  };
  const read = [...folders, ...Object.values(fixed)];
  const above = new Set(['/']);
  for (const path of read) {
    for (let at = dirname(path); at !== '/'; at = dirname(at)) above.add(at);
  }
  const libraries = filtered('subpath', 'LIBRARY', folders);
  const ancestors = filtered('literal', 'ANCESTOR', [...above]);
  const profile = PROFILE.replaceAll('LIBRARIES', libraries.filters).replace(
    'ANCESTORS',
    ancestors.filters,
  );
  const defined = Object.entries(fixed).flatMap(([name, value]) => ['-D', `${name}=${value}`]);
  const options = [...defined, ...libraries.params, ...ancestors.params];
  // OpenSSL reads its configuration from where it was built, outside every path above: none here
  const words = ['-p', profile, ...options, node, '--openssl-config=/dev/null', ...args];
  const child = spawn('/usr/bin/sandbox-exec', words, { stdio: 'inherit' });
  child.on('close', (code, signal) => {
    if (signal !== null) process.kill(process.pid, signal);
    process.exit(code ?? 1);
  });
}

if (import.meta.main) launch(process.argv.slice(2));
