// A tool with a root at a fixed path that lacks a file it names, as a program: the seed directory of
// the fixtures holds no pin.png, so its install is broken.
import { join } from 'node:path';
import { z } from 'zod';
import { read, root, tool } from '@honeyglass/adx';

const assets = root('assets', join(import.meta.dirname, 'seed'), {
  description: 'holds the icons the tool ships',
  readOnly: true,
});

const icon = read({
  description: 'shows the icon the tool ships',
  output: z.object({ bytes: z.number() }),
  run: async () => ({
    bytes: (await assets.file('pin.png', { at: assets, label: 'icon' }).bytes(1000)).length,
  }),
});

await tool({
  name: 'shipless',
  version: '0.1.0',
  description: 'shows icons',
  roots: [assets],
  commands: { icon },
}).main();
