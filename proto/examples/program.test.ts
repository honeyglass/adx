// Guide, "Testing your tool": a tool that runs a program, with a fake in its place.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conformance, exit, fake, run } from '@honeyglass/adx/test';
import { docs, pdf, soffice } from './program.ts';

const PDF = new TextEncoder().encode('%PDF-1.7');
const samples = {
  seed: { here: 'tests/seed' }, // the seed holds cv.docx
  fakes: [fake(soffice, { 'cv.pdf': PDF })],
};

test('docs keeps the agent rules', t => conformance(t, docs, samples));

test('a run that fails says what the program said', async () => {
  const broken = fake(soffice, exit(1, 'Error: source file could not be loaded'));
  const options = { ...samples, fakes: [broken] };
  const answer = await pdf.invoke({ docx: 'cv.docx', out: 'cv.pdf' }, options);
  assert.equal(answer.issues?.[0]?.code, 'CONVERSION_FAILED');
  assert.equal(answer.issues?.[0]?.path, 'docx');
});

test('the real program sets the page', async () => {
  const argv = ['pdf', '--docx', 'cv.docx', '--out', 'cv.pdf'];
  const { exit } = await run(docs, argv, { seed: samples.seed, programs: [soffice] });
  assert.equal(exit, 0);
});
