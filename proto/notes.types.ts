// What must not compile in notes.ts. The typecheck reads this file, and nothing runs it.
import { cwd, envDir, inFile, dir, outFile, root } from '@honeyglass/adx';

const here = root('here', cwd, { does: 'holds the files from here', readOnly: true });
const files = root('files', envDir('NOTES_FILES', '~'), { does: 'holds files', readOnly: true });

// ---- what compiles ----
inFile([here, files], { as: 'file' });
dir([here, files], { as: 'folder' });
inFile(files, { as: 'file' });

// ---- what must NOT compile ----
// @ts-expect-error a list of roots holds one root at least
inFile([], { as: 'file' });
// @ts-expect-error nor for a folder
dir([], { as: 'folder' });
// @ts-expect-error a file to write lies in one root
outFile([here, files], { as: 'note' });
// @ts-expect-error a list holds roots only
inFile([here, 'files'], { as: 'file' });
