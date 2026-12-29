import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import adx from './eslint/index.ts';

const CODE = {
  files: ['**/*.ts'],
  ignores: ['tests/**', 'proto/**', 'mocks/**', 'eslint/**', 'eslint.config.ts'],
};

export default defineConfig(
  globalIgnores(['dist/']),
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    linterOptions: { noInlineConfig: true },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
  {
    ...CODE,
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
    },
  },
  {
    ...CODE,
    plugins: { adx },
    rules: { 'adx/sealedfile': 'error' },
  },
  {
    files: ['bin', 'cli', 'kit', 'list', 'node', 'steps', 'stored', 'values'].map(
      directory => `${directory}/**/*.ts`,
    ),
    plugins: { adx },
    rules: {
      'adx/optionalparam': ['error', { public: ['index.ts', 'kit/index.ts', 'node/index.ts'] }],
    },
  },
  {
    files: ['bin', 'cli', 'list', 'schemas', 'steps', 'stored'].map(
      directory => `${directory}/**/*.ts`,
    ),
    plugins: { adx },
    rules: {
      'adx/closedlist': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { allowDefaultCaseForExhaustiveSwitch: false, considerDefaultExhaustiveForUnions: false },
      ],
    },
  },
);
