// Guide, chapter "Running a program": a program the tool declares, run in a fresh directory.
import { z } from '@honeyglass/adx/zod';
import {
  code,
  cwd,
  effect,
  inFile,
  outFile,
  program,
  root,
  runDir,
  tool,
  Written,
} from '@honeyglass/adx';

const LIMIT = 20_000_000; // no document of ours is larger than 20 MB

const here = root('here', cwd, { description: 'holds the documents' });
export const assets = root('assets', new URL('../assets', import.meta.url), {
  description: 'holds the fonts the tool ships',
  readOnly: true,
});

const notInstalled = code(
  'NOT_INSTALLED',
  'ask',
  'Ask the person to install LibreOffice, then call again',
);
const conversionFailed = code(
  'CONVERSION_FAILED',
  'ask',
  'Tell the person what LibreOffice answered',
);
const tooSlow = code('CONVERSION_TOO_SLOW', 'retry', 'Call again: a first run takes longest');

export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: LIMIT,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});

// fontconfig reads each directory from the directory of the run.
const FONTS = `<?xml version="1.0"?>
<fontconfig>
  <dir prefix="cwd">fonts</dir>
  <dir prefix="cwd">office</dir>
  <cachedir prefix="cwd">cache</cachedir>
</fontconfig>
`;

export const pdf = effect({
  description: 'writes the PDF of a Word file',
  input: z.object({
    docx: inFile(here, { label: 'Word file' }),
    out: outFile(here, { label: 'PDF' }),
  }),
  example: { docx: 'cv.docx', out: 'cv.pdf' },
  plan: {
    output: Written,
    run: async ({ docx, out }, { files }) => {
      const converted = await soffice.run({
        at: 'docx',
        args: [
          '--headless',
          '--convert-to',
          'pdf',
          'cv.docx',
          ['-env:UserInstallation=file://', runDir('profile')],
        ],
        inputs: {
          'cv.docx': await docx.bytes(LIMIT),
          'fonts.conf': new TextEncoder().encode(FONTS),
          fonts: assets.dir('fonts'),
          office: soffice.dir('../Resources/fonts'),
        },
        target: 'cv.pdf',
        env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
      });
      return files.write(out, converted);
    },
  },
});

export const docs = tool({
  name: 'docs',
  version: '0.1.0',
  description: 'converts documents',
  roots: [here, assets],
  programs: [soffice],
  commands: { pdf },
});
