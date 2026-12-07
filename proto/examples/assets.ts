// Guide, chapter "A file the person names anywhere": a directory the tool ships, at a fixed path.
import { join } from 'node:path';
import { read, root, tool } from '@honeyglass/adx';

const LIMIT = 65_536; // no template of ours is larger than 64 KiB

const assets = root('assets', join(import.meta.dirname, '../assets'), {
  description: 'holds the templates the tool ships',
  readOnly: true,
});

const template = read({
  description: 'shows the template of a note',
  run: async () => ({
    text: await assets.file('note.md', { at: assets, label: 'template' }).text(LIMIT),
  }),
});

export const notes = tool({
  name: 'notes',
  version: '0.1.0',
  description: 'keeps notes',
  roots: [assets],
  commands: { template },
});
