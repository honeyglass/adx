// A tool with a root at a fixed path, as a program: the root is the seed directory of the fixtures,
// which the tool only reads.
import { join } from 'node:path';
import { z } from 'zod';
import { read, root, tool } from '@honeyglass/adx';

const assets = root('assets', join(import.meta.dirname, 'seed'), {
  description: 'holds the files the tool ships',
  readOnly: true,
});

const friends = read({
  description: 'lists the friends the tool ships',
  output: z.object({ names: z.array(z.string()) }),
  run: async () => ({
    names: (await assets.list('friends', '.json', { at: assets, label: 'friend' })).map(
      f => f.stem,
    ),
  }),
});

await tool({
  name: 'assets',
  version: '0.1.0',
  description: 'x',
  roots: [assets],
  commands: { friends },
}).main();
