import type { ESLint } from 'eslint';
import optionalparam from './optionalparam.ts';
import sealedfile from './sealedfile.ts';

export default {
  meta: { name: 'adx' },
  rules: { optionalparam, sealedfile },
} satisfies ESLint.Plugin;
