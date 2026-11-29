// A tool with a data folder in its default place, as a program: roots.api.spec.ts sets HOME, so
// the test can lay a file where the folder `~/.homed` should be.
import { read, envDir, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HOMED_HOME'), { does: 'holds the notes' });

const count = read({
  does: 'counts the notes',
  run: async () => ({ notes: (await home.list('notes', '.md', { at: home, as: 'note' })).length }),
});

await tool({
  name: 'homed',
  version: '0.1.0',
  does: 'x',
  roots: [home],
  commands: { count },
}).main();
