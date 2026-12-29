import type { ESLint } from 'eslint';
import closedlist from './closedlist.ts';
import optionalparam from './optionalparam.ts';
import sealedfile from './sealedfile.ts';

export default {
  meta: { name: 'adx' },
  rules: { closedlist, optionalparam, sealedfile },
} satisfies ESLint.Plugin;
