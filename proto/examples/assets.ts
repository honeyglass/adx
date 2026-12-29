// Guide, chapter "A file the person names anywhere": a directory the tool ships, at a fixed path.
import { z } from '@honeyglass/adx/zod';
import { read, root, tool } from '@honeyglass/adx';

const LIMIT = 65_536; // no template of ours is larger than 64 KiB

const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the templates the tool ships',
  readOnly: true,
});

const template = read({
  description: 'shows the template of a note',
  output: z.object({ text: z.string() }),
  run: async () => ({
    text: await assets.file('note.md', { label: 'template' }).text(LIMIT),
  }),
});

export const notes = tool({
  name: 'notes',
  version: '0.1.0',
  description: 'keeps notes',
  roots: [assets],
  commands: { template },
});
