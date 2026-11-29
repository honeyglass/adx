// A tool with a root at a fixed path, as a program: the root is the seed folder of the fixtures,
// which the tool only reads.
import { join } from 'node:path';
import { read, root, tool } from '@honeyglass/adx';

const assets = root('assets', join(import.meta.dirname, 'seed'), {
  does: 'holds the files the tool ships',
  readOnly: true,
});

const friends = read({
  does: 'lists the friends the tool ships',
  run: async () => ({
    names: (await assets.list('friends', '.json', { at: assets, as: 'friend' })).map(f => f.stem),
  }),
});

await tool({
  name: 'assets',
  version: '0.1.0',
  does: 'x',
  roots: [assets],
  commands: { friends },
}).main();
