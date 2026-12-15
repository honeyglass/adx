// A tool with a data directory in its default location, as a program: roots.api.spec.ts sets HOME, so
// the test can lay a file where the directory `~/.homed` should be.
import { z } from 'zod';
import { envDir, inFile, read, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HOMED_HOME'), { description: 'holds the notes' });

const count = read({
  description: 'counts the notes',
  output: z.object({ notes: z.number() }),
  run: async () => ({
    notes: (await home.list('notes', '.md', { at: home, label: 'note' })).length,
  }),
});

const show = read({
  description: 'shows a note',
  input: z.object({ file: inFile(home, { label: 'note' }) }),
  example: { file: 'notes/a.md' },
  output: z.object({ text: z.string() }),
  run: async ({ file }) => ({ text: await file.text(100) }),
});

await tool({
  name: 'homed',
  version: '0.1.0',
  description: 'x',
  roots: [home],
  commands: { count, show },
}).main();
