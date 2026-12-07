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
  put: { fonts: assets.dir('fonts'), more: files.dir('fonts'), own: soffice.dir('../share') },
  take: 'cv.pdf',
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
program('soffice', { as: 'LibreOffice', paths: ['/usr/bin/soffice'], timeout: 120_000 });
// @ts-expect-error every part of a run is required: env is missing
void soffice.run({ at: 'docx', args: [], put: {}, take: 'cv.pdf' });
// @ts-expect-error a run stands at a field of the call
void soffice.run({ args: [], put: {}, take: 'cv.pdf', env: {} });
// @ts-expect-error a place alone is no argument: an argument is a text or a list of parts
void soffice.run({ at: 'docx', args: [runDir()], put: {}, take: 'cv.pdf', env: {} });
// @ts-expect-error the file a run reads back lies inside its directory
void soffice.run({ at: 'docx', args: [], put: {}, take: '../cv.pdf', env: {} });
// @ts-expect-error and so does every file it writes
void soffice.run({ at: 'docx', args: [], put: { '/etc/x': bytes }, take: 'cv.pdf', env: {} });
// @ts-expect-error a text is no file: a run writes bytes
void soffice.run({ at: 'docx', args: [], put: { 'a.txt': 'text' }, take: 'cv.pdf', env: {} });
// @ts-expect-error a directory beside a program is relative to it
soffice.dir('/usr/share/fonts');
// @ts-expect-error a run links in no directory of a root that takes writes
void soffice.run({ at: 'docx', args: [], put: { f: home.dir('x') }, take: 'cv.pdf', env: {} });

// `Root` alone, as a tool lists its roots, is either form, and its directory passes for neither.
const either: Root = assets;
// @ts-expect-error a directory of either form may be one of a root that takes writes
void soffice.run({ at: 'docx', args: [], put: { f: either.dir('x') }, take: 'cv.pdf', env: {} });
// @ts-expect-error a root that takes writes does not pass for one that only reads through Root
const reading: Root<true> = home as Root;
// @ts-expect-error nor directly
const direct: Root<true> = home;
void [reading, direct];

// Where the two forms meet, in a union or as a function handed on, the directory stays refused.
declare const flag: boolean;
const mixed = (flag ? assets : home).dir('x');
// @ts-expect-error a ternary of the two forms gives no directory a run links in
void soffice.run({ at: 'docx', args: [], put: { f: mixed }, take: 'cv.pdf', env: {} });
const [first] = [assets, home].map(each => each.dir('x'));
// @ts-expect-error nor does an array of them
void soffice.run({ at: 'docx', args: [], put: { f: first! }, take: 'cv.pdf', env: {} });
function linked<R extends Root<true> | Root<false>>(of: R) {
  // @ts-expect-error a root bound by both forms gives no directory a run links in
  return soffice.run({ at: 'docx', args: [], put: { f: of.dir('x') }, take: 'cv.pdf', env: {} });
}
type ReadOnlyDir = ReturnType<typeof assets.dir>;
// @ts-expect-error dir of a root that takes writes is no function that answers such a directory
const dirOf: (path: string) => ReadOnlyDir = home.dir;
const dirs = [assets.dir, home.dir];
// @ts-expect-error a list of dir of both forms holds one that answers no such directory
const second: (path: string) => ReadOnlyDir = dirs[1]!;
const working = root('here', cwd, { description: 'x' }).dir('x');
// @ts-expect-error a root at the working directory takes writes
void soffice.run({ at: 'docx', args: [], put: { f: working }, take: 'cv.pdf', env: {} });
void [linked, dirOf, second];

// The files a mock leaves are places of the directory of the run, as the keys of `put` are.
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
