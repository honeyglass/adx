import type { ESLint } from 'eslint';
import sealedfile from './sealedfile.ts';

export default {
  meta: { name: 'adx' },
  rules: { sealedfile },
} satisfies ESLint.Plugin;
