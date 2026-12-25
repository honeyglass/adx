import { KIT_ORIGIN, MOCK_ORIGINS_VARIABLE } from './limits.ts';

export const kitOrigins = (env: Readonly<Record<string, string | undefined>>) =>
  (env[MOCK_ORIGINS_VARIABLE] ?? '').split(',').filter(served => KIT_ORIGIN.test(served));

export const noProgramLead = (name: string) => `the program ${name} has no mock in this test`;
