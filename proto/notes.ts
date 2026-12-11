// Guide, "Files the call names", and "Reading the open web" for clip.
import { z } from 'zod';
import {
  cwd,
  effect,
  envDir,
  inFile,
  multiline,
  outFile,
  read,
  remote,
  root,
  tool,
} from '@honeyglass/adx';

const home = root('home', envDir('NOTES_HOME', '~/notes'), { description: 'holds the notes' });

// The files the person names from the working directory, and anywhere below the home directory,
// which notes only reads.
const here = root('here', cwd, {
  description: 'holds the files the person names from the working directory',
  readOnly: true,
});
const named = root('files', envDir('NOTES_FILES', '~'), {
  description: 'holds the files the person names, which notes only reads',
  readOnly: true,
});

type Note = { title: string; text: string };
const render = (note: Note) => `# ${note.title}\n\n${note.text}\n`;

const LIMIT = 1_048_576; // no note of ours is larger than 1 MiB

/**
 * Your own function: the index text with the line of this note changed in place, or added at the
 * end; every other line stays as it is, in the line ending the index already has.
 */
function indexWith(index: string, note: { file: { path: string }; title: string }) {
  const eol = index.includes('\r\n') ? '\r\n' : '\n';
  const link = `](${note.file.path})`;
  const line = `- [${note.title}${link}`;
  const lines = index.split(eol);
  const at = lines.findIndex(each => each.endsWith(link));
  if (at !== -1) return lines.with(at, line).join(eol);
  const kept = lines.at(-1) === '' ? lines.slice(0, -1) : lines;
  return [...kept, line, ''].join(eol);
}

// Two commands read this schema, so it has a name.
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

// One function: the plan stages the file, adx writes it, a dry run does not.
const add = effect({
  description: 'stores one note',
  input: NoteIn,
  example,
  plan: (note, { files }) => files.write(note.file, render(note)),
});

// A command whose purpose is to change a file: update, and no --replace.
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

// Several files in one commit.
const addIndexed = effect({
  description: 'stores one note and updates the index',
  input: NoteIn,
  example,
  plan: async (note, { files }) => {
    const index = home.file('index.md', { at: home, label: 'index' });
    return {
      note: files.write(note.file, render(note)),
      index: index.exists
        ? await files.update(index, LIMIT, old => indexWith(old, note))
        : files.write(index, indexWith('', note)),
    };
  },
  text: result => `${result.note.file} (${result.note.bytes} bytes)`,
});

// The open web: any page the person names, read only, never sent to.
const web = remote('web', {
  label: 'the web',
  public: true,
  redirects: 3,
  timeout: 20_000,
  bytes: LIMIT,
});

// A file the person names anywhere below the home directory, read from a root that only reads,
// or a page at an https URL, read through the web.
const take = effect({
  description: 'stores a Markdown file or a page the person names as a note',
  input: z.object({
    from: inFile([here, named], { label: 'file', remote: web }).describe(
      'the file to take, such as ~/Downloads/q3.md, or a page, such as https://jobs.example.com/1',
    ),
    file: outFile(home, { label: 'note' }).describe('where the note goes'),
  }),
  example: { from: 'Downloads/q3.md', file: 'ideas/q3.md' },
  plan: async ({ from, file }, { files }) => files.write(file, await from.text(LIMIT)),
});

// A page the person names, stored as a note.
const clip = effect({
  description: 'stores a page the person names as a note',
  input: z.object({
    url: z.string().describe('the page, such as https://jobs.example.com/1'),
    file: outFile(home, { label: 'note' }).describe('where the note goes'),
  }),
  example: { url: 'https://jobs.example.com/1', file: 'jobs/1.md' },
  plan: async ({ url, file }, { files }) =>
    files.write(file, await web.get(url, 'text', { at: 'url' })),
});

// Reading a file the call names. A note can be long, so the answer has a schema.
const show = read({
  description: 'shows one note',
  input: z.object({ file: inFile(home, { label: 'note' }).describe('the note to show') }),
  example: { file: 'ideas/q3.md' },
  output: z.object({
    file: z.string().describe('the note, relative to the directory'),
    text: multiline().describe('the note itself, Markdown'),
  }),
  run: async ({ file }) => ({ file: file.path, text: await file.text(LIMIT) }),
});

export const notes = tool({
  name: 'notes',
  version: '0.2.0',
  description: 'keeps Markdown notes in a directory',
  roots: [home, here, named],
  remotes: [web],
  commands: { add, 'add-indexed': addIndexed, append, clip, show, take },
});

if (import.meta.main) await notes.main();
