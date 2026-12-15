// A tool with a marker root, as a program: outside the test kit its walk goes up from the
// working directory, which roots.api.spec.ts names.
import { z } from 'zod';
import { dir, marker, read, root, tool } from '@honeyglass/adx';

const module = root('module', marker('go.mod'), { description: 'holds the files of the test' });

const walk = read({
  description: 'lists the Go files of a directory',
  input: z.object({ dir: dir(module, { label: 'directory' }) }),
  example: { dir: '.' },
  output: z.object({ dir: z.string(), found: z.array(z.string()) }),
  run: async ({ dir }) => {
    const found: string[] = [];
    for await (const file of dir.walk('.go')) found.push(file.path);
    return { dir: dir.path, found };
  },
});

await tool({
  name: 'marked',
  version: '0.1.0',
  description: 'x',
  roots: [module],
  commands: { walk },
}).main();
