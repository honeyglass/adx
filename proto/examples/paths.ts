// Guide, "Files the call names": add writes the note a path names, and append changes one.
import { z } from 'zod';
import { effect, envDir, inFile, multiline, outFile, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });

type Note = { title: string; text: string };
const render = (note: Note) => `# ${note.title}\n\n${note.text}\n`;

const LIMIT = 1_048_576; // no note of ours is larger than 1 MiB

const NoteIn = z.object({
  file: outFile(home, { label: 'note' }).describe('where the note goes, such as ideas/q3.md'),
  title: z.string().describe("the note's title"),
  text: multiline().describe('the note itself, Markdown'),
});
const example = {
  file: 'ideas/q3.md',
  title: 'Q3 roadmap',
  text: '- ship saved carts',
};

const add = effect({
  description: 'stores one note',
  input: NoteIn,
  example,
  plan: (note, { files }) => files.write(note.file, render(note)),
});

const append = effect({
  description: 'adds text to the end of a note',
  input: z.object({
    file: inFile(home, { label: 'note' }).describe('the note to add to'),
    text: multiline().describe('the text to add, Markdown'),
  }),
  example: { file: 'ideas/q3.md', text: '- ship gift cards' },
  replace: false,
  plan: ({ file, text }, { files }) => files.update(file, LIMIT, old => `${old}${text}\n`),
});

export const notes = tool({
  name: 'notes',
  version: '0.2.0',
  description: 'keeps Markdown notes in a directory',
  roots: [home],
  commands: { add, append },
});

if (import.meta.main) await notes.main();
