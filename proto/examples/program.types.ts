// What must not compile in program.ts. The typecheck reads this file, and nothing runs it.
import { cwd, envDir, program, root, runDir } from '@honeyglass/adx';
import type { Mock, Program, Root } from '@honeyglass/adx';
import { exit, mock } from '@honeyglass/adx/test';
import { assets, soffice } from './program.ts';

const bytes = new Uint8Array();
const home = root('home', envDir('DOCS_HOME'), { description: 'holds the documents' });
const files = root('files', envDir('DOCS_FILES', '~'), { description: 'x', readOnly: true });
// a directory of a root that only reads, and one beside the program, are what a run links in
void soffice.run({
  at: 'docx',
  args: [],
  inputs: { fonts: assets.dir('fonts'), more: files.dir('fonts'), own: soffice.dir('../share') },
  target: 'cv.pdf',
  env: {},
});

// ---- what must NOT compile ----
// @ts-expect-error a place inside the directory of a run has no way up
runDir('../profile');
// @ts-expect-error nor in its middle, though it would stay inside
runDir('a/../b');
// @ts-expect-error nor is it absolute
runDir('/tmp/profile');
// @ts-expect-error an empty part is no name
runDir('a//b');
// @ts-expect-error the directory itself is runDir() without an argument
runDir('');
// @ts-expect-error a place holds no NUL
runDir('a\0b');
// @ts-expect-error every part of a program is required
program('soffice', { label: 'LibreOffice', paths: ['/usr/bin/soffice'], timeout: 120_000 });
// @ts-expect-error every part of a run is required: env is missing
void soffice.run({ at: 'docx', args: [], inputs: {}, target: 'cv.pdf' });
void soffice.run({
  at: 'docx',
  args: [],
  inputs: {},
  env: {},
  // @ts-expect-error the file a run leaves is named target
  output: 'cv.pdf',
});
// @ts-expect-error a run stands at a field of the call
void soffice.run({ args: [], inputs: {}, target: 'cv.pdf', env: {} });
// @ts-expect-error a place alone is no argument: an argument is a text or a list of parts
void soffice.run({ at: 'docx', args: [runDir()], inputs: {}, target: 'cv.pdf', env: {} });
// @ts-expect-error the file a run reads back lies inside its directory
void soffice.run({ at: 'docx', args: [], inputs: {}, target: '../cv.pdf', env: {} });
// @ts-expect-error and so does every file it writes
void soffice.run({ at: 'docx', args: [], inputs: { '/etc/x': bytes }, target: 'cv.pdf', env: {} });
// @ts-expect-error a text is no file: a run writes bytes
void soffice.run({ at: 'docx', args: [], inputs: { 'a.txt': 'text' }, target: 'cv.pdf', env: {} });
// @ts-expect-error a directory beside a program is relative to it
soffice.dir('/usr/share/fonts');
// @ts-expect-error a run links in no directory of a root that takes writes
void soffice.run({ at: 'docx', args: [], inputs: { f: home.dir('x') }, target: 'cv.pdf', env: {} });

// `Root` alone, as a tool lists its roots, is either form, and its directory passes for neither.
const either: Root = assets;
void soffice.run({
  at: 'docx',
  args: [],
  // @ts-expect-error a directory of either form may be one of a root that takes writes
  inputs: { f: either.dir('x') },
  target: 'cv.pdf',
  env: {},
});
// @ts-expect-error a root that takes writes does not pass for one that only reads through Root
const reading: Root<true> = home as Root;
// @ts-expect-error nor directly
const direct: Root<true> = home;
void [reading, direct];

// Where the two forms meet, in a union or as a function handed on, the directory stays refused.
declare const flag: boolean;
const mixed = (flag ? assets : home).dir('x');
// @ts-expect-error a ternary of the two forms gives no directory a run links in
void soffice.run({ at: 'docx', args: [], inputs: { f: mixed }, target: 'cv.pdf', env: {} });
const [first] = [assets, home].map(each => each.dir('x'));
// @ts-expect-error nor does an array of them
void soffice.run({ at: 'docx', args: [], inputs: { f: first! }, target: 'cv.pdf', env: {} });
function linked<Value extends Root<true> | Root<false>>(of: Value) {
  return soffice.run({
    at: 'docx',
    args: [],
    // @ts-expect-error a root bound by both forms gives no directory a run links in
    inputs: { f: of.dir('x') },
    target: 'cv.pdf',
    env: {},
  });
}
type ReadOnlyDir = ReturnType<typeof assets.dir>;
// @ts-expect-error dir of a root that takes writes is no function that answers such a directory
const dirOf: (path: string) => ReadOnlyDir = home.dir;
const dirs = [assets.dir, home.dir];
// @ts-expect-error a list of dir of both forms holds one that answers no such directory
const second: (path: string) => ReadOnlyDir = dirs[1]!;
const working = root('here', cwd, { description: 'x' }).dir('x');
// @ts-expect-error a root at the working directory takes writes
void soffice.run({ at: 'docx', args: [], inputs: { f: working }, target: 'cv.pdf', env: {} });
void [linked, dirOf, second];

// The files a mock leaves are places of the directory of the run, as the keys of `inputs` are.
const LEFT = new Uint8Array();
void mock(soffice, { 'cv.pdf': LEFT, 'out/cv.pdf': LEFT });
// @ts-expect-error a mock leaves no file outside the directory of the run
void mock(soffice, { '../cv.pdf': LEFT });
// @ts-expect-error nor at an absolute path
void mock(soffice, { '/tmp/cv.pdf': LEFT });
// @ts-expect-error nor at a place with an empty part
void mock(soffice, { 'out//cv.pdf': LEFT });
// Each mock answers the form of Mock it made, and both forms go into the samples.
const ofProgram: { readonly program: Program } = mock(soffice, exit(1, 'no filter'));
const mocks: Mock[] = [ofProgram, mock(soffice, 'missing'), mock(soffice, 'timeout')];
// @ts-expect-error the mock of a program is no mock of a remote
const ofRemote: { readonly remote: unknown } = mock(soffice, 'missing');
void [mocks, ofRemote];
