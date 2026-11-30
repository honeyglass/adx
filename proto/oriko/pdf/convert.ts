// The PDF of a .docx, set by LibreOffice. adx runs the program: it finds it at its paths, runs
// it in a fresh folder with the fonts oriko ships and no variable of the person, and stops it
// after its time.
import { join } from 'node:path';
import { program, root, runDir } from '@honeyglass/adx';
import * as issue from './issues.ts';
import { PDF_LIMITS } from './limits.ts';

/** The fonts oriko ships, the versions Google Docs uses, so the PDF matches the one it makes. */
export const assets = root('assets', join(import.meta.dirname, '../assets'), {
  does: 'holds the fonts oriko ships',
  readOnly: true,
});

/** Where the installer of each system puts LibreOffice; adx looks nowhere else. */
export const soffice = program('soffice', {
  as: 'LibreOffice',
  paths: [
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
    '/usr/bin/soffice',
    '/usr/bin/libreoffice',
    '/snap/bin/libreoffice',
    '/opt/libreoffice/program/soffice',
  ],
  seconds: PDF_LIMITS.pdfSeconds,
  bytes: PDF_LIMITS.pdfBytes,
  missing: issue.notInstalled,
  failed: issue.conversionFailed,
  timeout: issue.tooSlow,
});

// oriko's fonts first, then LibreOffice's own; fontconfig reads each from the folder of the run.
const FONTS = `<?xml version="1.0"?>
<fontconfig>
  <dir prefix="cwd">fonts</dir>
  <dir prefix="cwd">office</dir>
  <cachedir prefix="cwd">fontcache</cachedir>
</fontconfig>
`;

// LibreOffice keeps its fonts beside its program: in the app bundle on macOS, in share elsewhere.
const OFFICE_FONTS = process.platform === 'darwin' ? '../Resources/fonts' : '../share/fonts';

/**
 * NOT_INSTALLED, CONVERSION_FAILED or CONVERSION_TOO_SLOW, each at `out`: the file the call
 * asked for is a PDF. A profile of its own, in the folder of the run, so a LibreOffice the
 * person has open neither blocks the run nor sees it.
 */
export const toPdf = (docx: Uint8Array) =>
  soffice.run({
    at: 'out',
    args: [
      '--headless',
      '--convert-to',
      'pdf',
      'cv.docx',
      ['-env:UserInstallation=file://', runDir('profile')],
    ],
    put: {
      'cv.docx': docx,
      'fonts.conf': new TextEncoder().encode(FONTS),
      fonts: assets.dir('fonts'),
      office: soffice.dir(OFFICE_FONTS),
    },
    take: 'cv.pdf',
    env: { FONTCONFIG_PATH: [runDir()], FONTCONFIG_FILE: [runDir('fonts.conf')] },
  });
