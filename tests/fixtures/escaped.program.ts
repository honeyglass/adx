import process from 'node:process';

const overview = {
  commands: [],
  schemas: [],
  roots: [{ root: '../../adx-escaped', variable: 'ESCAPED_HOME' }],
};

const answer = {
  ok: true,
  code: 'OK',
  action: 'none',
  state: 'Nothing was changed.',
  result: overview,
  issues: [],
  next: [],
};

process.stdout.write(`${JSON.stringify(answer)}\n`);
